//! A scripted session host for tests. Each session plays its script one turn per prompt, pauses where the script
//! asks for an approval or an answer, and broadcasts to every attached client like a real host: one thread owns the
//! session and takes input from a mailbox, a late client gets the events so far.

use crate::{
    Attachment, CallId, ClientError, Level, QuestionId, SessionClient, SessionEvent, SessionId, SessionInfo,
    SessionInput, SessionState, ToolOutcome, TurnOutcome, PROTOCOL,
};
use std::collections::{BTreeMap, VecDeque};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::Duration;

/// What a scripted session says, one list of events per prompt. An `Approval` or a `Question` in a turn pauses
/// it until a client answers; a denied call's later events are dropped and its card ends `Denied`. A turn that does
/// not end itself ends `Done`.
#[derive(Debug, Clone, Default)]
pub struct Script {
    turns: VecDeque<Vec<SessionEvent>>,
}

impl Script {
    #[must_use]
    pub fn new() -> Script {
        Script::default()
    }

    /// The events of the next prompt's turn.
    #[must_use]
    pub fn turn(mut self, events: Vec<SessionEvent>) -> Script {
        self.turns.push_back(events);
        self
    }
}

#[derive(Debug)]
struct Hub {
    info: SessionInfo,
    log: Vec<SessionEvent>,
    subs: Vec<Sender<SessionEvent>>,
}

impl Hub {
    fn emit(&mut self, e: SessionEvent) {
        if let SessionEvent::State { state } = &e {
            self.info.state = *state;
        }
        self.subs.retain(|s| s.send(e.clone()).is_ok());
        self.log.push(e);
    }
}

fn lock(hub: &Mutex<Hub>) -> MutexGuard<'_, Hub> {
    hub.lock().unwrap_or_else(PoisonError::into_inner)
}

#[derive(Debug)]
struct Session {
    hub: Arc<Mutex<Hub>>,
    input: Sender<SessionInput>,
}

/// The scripted host as one client sees it. Sessions take the scripts given with [`Scripted::with`] in the order
/// they are opened; a session with no script left answers every prompt with an empty turn.
#[derive(Debug, Default)]
pub struct Scripted {
    sessions: BTreeMap<SessionId, Session>,
    scripts: VecDeque<Script>,
    model: Option<String>,
    protocol: Option<u32>,
}

impl Scripted {
    #[must_use]
    pub fn new() -> Scripted {
        Scripted::default()
    }

    /// The next opened session plays `script`.
    #[must_use]
    pub fn with(mut self, script: Script) -> Scripted {
        self.scripts.push_back(script);
        self
    }

    /// Sessions report talking to `model`.
    #[must_use]
    pub fn model(mut self, model: &str) -> Scripted {
        self.model = Some(model.to_string());
        self
    }

    /// The host claims protocol `version` (a handshake test).
    #[must_use]
    pub fn speaking(mut self, version: u32) -> Scripted {
        self.protocol = Some(version);
        self
    }
}

impl SessionClient for Scripted {
    fn list(&self) -> Result<Vec<SessionInfo>, ClientError> {
        Ok(self.sessions.values().map(|s| lock(&s.hub).info.clone()).collect())
    }

    fn open(&mut self, title: &str) -> Result<SessionId, ClientError> {
        let id = SessionId(format!("s{}", self.sessions.len() + 1));
        let mut info = SessionInfo::new(id.clone(), title);
        info.model.clone_from(&self.model);
        let hub = Arc::new(Mutex::new(Hub { info, log: Vec::new(), subs: Vec::new() }));
        let (tx, rx) = mpsc::channel();
        let script = self.scripts.pop_front().unwrap_or_default();
        let owned = Arc::clone(&hub);
        std::thread::spawn(move || play(&owned, &rx, script.turns));
        self.sessions.insert(id.clone(), Session { hub, input: tx });
        Ok(id)
    }

    fn attach(&mut self, id: &SessionId) -> Result<Attachment, ClientError> {
        let theirs = self.protocol.unwrap_or(PROTOCOL);
        if theirs != PROTOCOL {
            return Err(ClientError::Protocol { ours: PROTOCOL, theirs });
        }
        let session = self.sessions.get(id).ok_or_else(|| ClientError::Unknown(id.clone()))?;
        let (tx, rx) = mpsc::channel();
        let mut hub = lock(&session.hub);
        let hello = SessionEvent::Attached { protocol: theirs, info: hub.info.clone() };
        for e in std::iter::once(hello).chain(hub.log.iter().cloned()) {
            tx.send(e).map_err(|_| ClientError::Gone)?;
        }
        hub.subs.push(tx);
        Ok(Attachment { info: hub.info.clone(), events: rx, input: session.input.clone() })
    }

    fn detach(&mut self, id: &SessionId) {
        if let Some(s) = self.sessions.get(id) {
            lock(&s.hub).subs.clear();
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Wait {
    Call(CallId),
    Question(QuestionId),
}

/// Whether `e` belongs to tool call `call`.
fn about(e: &SessionEvent, call: CallId) -> bool {
    match e {
        SessionEvent::ToolOutput { call: c, .. } | SessionEvent::ToolDone { call: c, .. } => *c == call,
        SessionEvent::Diff { call: c, .. } => *c == Some(call),
        _ => false,
    }
}

/// The session's own thread: input in, events out, until every sender is gone.
fn play(hub: &Mutex<Hub>, rx: &Receiver<SessionInput>, mut turns: VecDeque<Vec<SessionEvent>>) {
    let mut now: VecDeque<SessionEvent> = VecDeque::new();
    let mut wait: Option<Wait> = None;
    let mut running = false;
    let state = |state| SessionEvent::State { state };
    for input in rx {
        let mut hub = lock(hub);
        match input {
            SessionInput::Prompt { text } if !running => {
                hub.emit(SessionEvent::Prompt { text });
                hub.emit(state(SessionState::Running));
                now = turns.pop_front().unwrap_or_default().into();
                running = true;
            }
            SessionInput::Prompt { .. } => {
                hub.emit(SessionEvent::Notice { level: Level::Warn, text: "a turn is running".into() });
                continue;
            }
            SessionInput::Approve { call, allow } if wait == Some(Wait::Call(call)) => {
                wait = None;
                hub.emit(SessionEvent::Approved { call, allow });
                hub.emit(state(SessionState::Running));
                if !allow {
                    now.retain(|e| !about(e, call));
                    hub.emit(SessionEvent::ToolDone { call, outcome: ToolOutcome::Denied, text: String::new() });
                }
            }
            SessionInput::Answer { question, text } if wait == Some(Wait::Question(question)) => {
                wait = None;
                hub.emit(SessionEvent::Answered { id: question, text });
                hub.emit(state(SessionState::Running));
            }
            SessionInput::Cancel if running => {
                now.clear();
                wait = None;
                running = false;
                hub.emit(SessionEvent::TurnEnd { outcome: TurnOutcome::Cancelled });
                hub.emit(state(SessionState::Idle));
                continue;
            }
            _ => continue,
        }
        while let Some(e) = now.pop_front() {
            let pause = match &e {
                SessionEvent::Approval { call, .. } => Some(Wait::Call(*call)),
                SessionEvent::Question { id, .. } => Some(Wait::Question(*id)),
                _ => None,
            };
            hub.emit(e);
            if pause.is_some() {
                wait = pause;
                hub.emit(state(SessionState::Waiting));
                break;
            }
        }
        if wait.is_none() && now.is_empty() {
            if !matches!(hub.log.last(), Some(SessionEvent::TurnEnd { .. })) {
                hub.emit(SessionEvent::TurnEnd { outcome: TurnOutcome::Done });
            }
            hub.emit(state(SessionState::Idle));
            running = false;
        }
    }
}

/// Events from `rx` up to and including the first that `last` accepts; it stops early when none comes for a second.
pub fn until(rx: &Receiver<SessionEvent>, last: impl Fn(&SessionEvent) -> bool) -> Vec<SessionEvent> {
    let mut out = Vec::new();
    loop {
        match rx.recv_timeout(Duration::from_secs(1)) {
            Ok(e) => {
                let stop = last(&e);
                out.push(e);
                if stop {
                    return out;
                }
            }
            Err(RecvTimeoutError::Timeout | RecvTimeoutError::Disconnected) => return out,
        }
    }
}

/// Whether `e` leaves the session idle or waiting: the end of what one input sets off.
#[must_use]
pub fn settled(e: &SessionEvent) -> bool {
    matches!(e, SessionEvent::State { state: SessionState::Idle | SessionState::Waiting })
}

#[cfg(test)]
mod tests {
    #![allow(clippy::unwrap_used, reason = "tests")]

    use super::*;
    use crate::Tokens;

    fn tool(call: u64) -> SessionEvent {
        SessionEvent::ToolCall { call: CallId(call), name: "Bash".into(), detail: "ls".into() }
    }

    fn script() -> Script {
        Script::new()
            .turn(vec![
                SessionEvent::Text { text: "Looking.".into() },
                tool(1),
                SessionEvent::Approval {
                    call: CallId(1),
                    name: "Bash".into(),
                    detail: "ls".into(),
                    reason: None,
                    always: true,
                },
                SessionEvent::ToolOutput { call: CallId(1), text: "a.md".into() },
                SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: String::new() },
                SessionEvent::Usage {
                    model: None,
                    tokens: Tokens { input: 5, ..Tokens::default() },
                    cost_micros: None,
                },
            ])
            .turn(vec![SessionEvent::Question { id: QuestionId(7), text: "Which?".into(), options: vec![] }])
    }

    fn kinds(events: &[SessionEvent]) -> Vec<String> {
        events
            .iter()
            .map(|e| match e {
                SessionEvent::State { state } => format!("{state:?}"),
                SessionEvent::ToolDone { outcome, .. } => format!("done {outcome:?}"),
                SessionEvent::TurnEnd { outcome } => format!("end {outcome:?}"),
                other => format!("{other:?}").split([' ', '{']).next().unwrap().to_string(),
            })
            .collect()
    }

    #[test]
    fn a_turn_pauses_for_approval_and_every_client_sees_it() {
        let mut host = Scripted::new().with(script()).model("m1");
        let id = host.open("chat").unwrap();
        let a = host.attach(&id).unwrap();
        let b = host.attach(&id).unwrap();
        assert_eq!(a.info.model.as_deref(), Some("m1"));
        a.input.send(SessionInput::Prompt { text: "ls".into() }).unwrap();
        let seen = until(&a.events, settled);
        assert_eq!(kinds(&seen), ["Attached", "Prompt", "Running", "Text", "ToolCall", "Approval", "Waiting"]);
        assert_eq!(until(&b.events, settled), seen);
        assert_eq!(host.list().unwrap()[0].state, SessionState::Waiting);

        b.input.send(SessionInput::Approve { call: CallId(1), allow: true }).unwrap();
        let rest = until(&a.events, settled);
        assert_eq!(kinds(&rest), ["Approved", "Running", "ToolOutput", "done Ok", "Usage", "end Done", "Idle"]);

        let late = host.attach(&id).unwrap();
        let replay = until(&late.events, |e| matches!(e, SessionEvent::TurnEnd { .. }));
        assert_eq!(replay.len(), 1 + seen.len() - 1 + rest.len() - 1, "the handshake, then the log");
    }

    #[test]
    fn a_denied_call_drops_its_events_and_cancel_ends_a_waiting_turn() {
        let mut host = Scripted::new().with(script());
        let id = host.open("chat").unwrap();
        let a = host.attach(&id).unwrap();
        a.input.send(SessionInput::Prompt { text: "ls".into() }).unwrap();
        until(&a.events, settled);
        a.input.send(SessionInput::Approve { call: CallId(9), allow: true }).unwrap();
        a.input.send(SessionInput::Approve { call: CallId(1), allow: false }).unwrap();
        let rest = until(&a.events, settled);
        assert_eq!(kinds(&rest), ["Approved", "Running", "done Denied", "Usage", "end Done", "Idle"]);

        a.input.send(SessionInput::Prompt { text: "next".into() }).unwrap();
        assert_eq!(kinds(&until(&a.events, settled)).last().unwrap(), "Waiting");
        a.input.send(SessionInput::Cancel).unwrap();
        assert_eq!(kinds(&until(&a.events, settled)), ["end Cancelled", "Idle"]);
    }

    #[test]
    fn an_answer_resumes_a_question_and_a_busy_prompt_is_refused() {
        let mut host = Scripted::new().with(Script::new().turn(vec![]).turn(vec![
            SessionEvent::Question { id: QuestionId(7), text: "Which?".into(), options: vec!["a".into()] },
            SessionEvent::Text { text: "ok".into() },
        ]));
        let id = host.open("chat").unwrap();
        let a = host.attach(&id).unwrap();
        a.input.send(SessionInput::Prompt { text: "one".into() }).unwrap();
        assert_eq!(kinds(&until(&a.events, settled))[1..], ["Prompt", "Running", "end Done", "Idle"]);
        a.input.send(SessionInput::Prompt { text: "two".into() }).unwrap();
        until(&a.events, settled);
        a.input.send(SessionInput::Prompt { text: "three".into() }).unwrap();
        a.input.send(SessionInput::Answer { question: QuestionId(7), text: "a".into() }).unwrap();
        let rest = until(&a.events, settled);
        assert_eq!(kinds(&rest), ["Notice", "Answered", "Running", "Text", "end Done", "Idle"]);
    }

    #[test]
    fn attach_checks_the_protocol_and_the_name() {
        let mut host = Scripted::new().speaking(PROTOCOL + 1);
        let id = host.open("x").unwrap();
        assert_eq!(host.attach(&id).unwrap_err(), ClientError::Protocol { ours: PROTOCOL, theirs: PROTOCOL + 1 });
        let mut host = Scripted::new();
        let err = host.attach(&SessionId("nope".into())).unwrap_err();
        assert_eq!(err.to_string(), "no session named nope");
    }

    #[test]
    fn detach_stops_the_events() {
        let mut host = Scripted::new();
        let id = host.open("x").unwrap();
        let a = host.attach(&id).unwrap();
        until(&a.events, |e| matches!(e, SessionEvent::Attached { .. }));
        host.detach(&id);
        a.input.send(SessionInput::Prompt { text: "hi".into() }).unwrap();
        assert!(a.events.recv_timeout(Duration::from_millis(200)).is_err());
    }
}
