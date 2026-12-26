//! The session port (`am_session_proto::SessionClient`) over the session contract (`am-session-api`): the
//! sessions of one workspace listed and opened by `harness/session/list` and `harness/session/open`, an attachment fed by
//! `harness/session/follow`, and its input sent as `harness/session/prompt`, `answer`, `approve` and `cancel`. An agent screen
//! written against the port drives a host in another process with no change.

use crate::{request_id, Client, Next};
use am_remote::{PageRequest, WireError};
use am_session_api::{
    Answer, ApprovalScope, Approve, Cancel, Delivery, Follow, List, Open, Prompt, SessionAnswerParams,
    SessionApproveParams, SessionCancelParams, SessionErrorCode, SessionFollowItem, SessionFollowParams,
    SessionListParams, SessionOpenParams, SessionPromptParams, WorkspaceId,
};
use am_session_proto::{
    Attachment, ClientError, Level, SessionClient, SessionEvent, SessionId, SessionInfo, SessionInput, PROTOCOL,
};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Sender};
use std::sync::Arc;
use std::time::Duration;

/// How long attaching waits for the session's snapshot.
const SNAPSHOT_WAIT: Duration = Duration::from_secs(30);
/// How often an attachment's thread looks whether it was detached.
const TICK: Duration = Duration::from_millis(200);

/// The sessions of one workspace (or of every workspace, without one) on a host.
#[derive(Debug)]
pub struct ContractSessions {
    client: Client,
    workspace: Option<WorkspaceId>,
    attached: HashMap<SessionId, Arc<AtomicBool>>,
}

impl ContractSessions {
    /// The sessions `client`'s host holds in `workspace`.
    #[must_use]
    pub fn new(client: Client, workspace: Option<WorkspaceId>) -> ContractSessions {
        ContractSessions { client, workspace, attached: HashMap::new() }
    }
}

impl SessionClient for ContractSessions {
    fn list(&self) -> Result<Vec<SessionInfo>, ClientError> {
        let mut out = Vec::new();
        let mut page = PageRequest::default();
        loop {
            let params = SessionListParams {
                page: page.clone(),
                workspace: self.workspace.clone(),
                ..SessionListParams::default()
            };
            let got = self.client.call::<List>(&params).map_err(|e| client_error(&e, None))?;
            out.extend(got.items.into_iter().map(|row| row.info));
            match got.next {
                Some(cursor) => page.cursor = Some(cursor),
                None => return Ok(out),
            }
        }
    }

    fn open(&mut self, title: &str) -> Result<SessionId, ClientError> {
        let params = SessionOpenParams {
            request_id: request_id(),
            title: title.to_owned(),
            workspace: self.workspace.clone(),
            settings: None,
        };
        self.client.call::<Open>(&params).map(|row| row.info.id).map_err(|e| client_error(&e, None))
    }

    fn attach(&mut self, id: &SessionId) -> Result<Attachment, ClientError> {
        let follow = self
            .client
            .follow::<Follow>(&SessionFollowParams { session: id.clone() })
            .map_err(|e| client_error(&e, Some(id)))?;
        let (row, events) = match follow.next(SNAPSHOT_WAIT) {
            Next::Item(SessionFollowItem::Snapshot { row, events, .. }) => (row, events),
            Next::Error(e) => return Err(client_error(&e, Some(id))),
            _ => return Err(ClientError::Gone),
        };
        let (tx, rx) = mpsc::channel();
        let _ = tx.send(SessionEvent::Attached { protocol: PROTOCOL, info: row.info.clone() });
        for stamped in events {
            let _ = tx.send(stamped.event);
        }
        let stop = Arc::new(AtomicBool::new(false));
        if let Some(old) = self.attached.insert(id.clone(), Arc::clone(&stop)) {
            old.store(true, Ordering::SeqCst);
        }
        let events_tx = tx.clone();
        std::thread::Builder::new()
            .name("session-follow".into())
            .spawn(move || pump(&follow, &events_tx, &stop))
            .map_err(|_| ClientError::Gone)?;
        let (input, inputs) = mpsc::channel::<SessionInput>();
        let (client, session) = (self.client.clone(), id.clone());
        std::thread::Builder::new()
            .name("session-input".into())
            .spawn(move || {
                for item in inputs {
                    if let Err(e) = send(&client, &session, item) {
                        let _ = tx.send(SessionEvent::Notice { level: Level::Fail, text: e.to_string() });
                    }
                }
            })
            .map_err(|_| ClientError::Gone)?;
        Ok(Attachment { info: row.info, events: rx, input })
    }

    fn detach(&mut self, id: &SessionId) {
        if let Some(stop) = self.attached.remove(id) {
            stop.store(true, Ordering::SeqCst);
        }
    }
}

/// Moves the stream's events to the attachment until it ends, is detached or nobody reads the events.
fn pump(follow: &crate::Follow<Follow>, tx: &Sender<SessionEvent>, stop: &AtomicBool) {
    while !stop.load(Ordering::SeqCst) {
        match follow.next(TICK) {
            Next::Item(SessionFollowItem::Event { event, .. }) => {
                if tx.send(event).is_err() {
                    return;
                }
            }
            Next::Item(_) | Next::Idle => {}
            Next::End => return,
            Next::Error(e) => {
                let _ = tx.send(SessionEvent::Notice { level: Level::Fail, text: e.to_string() });
                return;
            }
        }
    }
}

/// One input of the attachment as its contract call; a prompt steers the turn in flight, as in process.
fn send(client: &Client, session: &SessionId, input: SessionInput) -> Result<(), WireError> {
    let session = session.clone();
    match input {
        SessionInput::Prompt { text } => client
            .call::<Prompt>(&SessionPromptParams {
                request_id: request_id(),
                session,
                text,
                when: Delivery::Steer,
                attachments: Vec::new(),
            })
            .map(drop),
        SessionInput::Answer { question, text } => {
            client.call::<Answer>(&SessionAnswerParams { request_id: request_id(), session, question, text }).map(drop)
        }
        SessionInput::Approve { call, allow } => client
            .call::<Approve>(&SessionApproveParams {
                request_id: request_id(),
                session,
                call,
                allow,
                scope: ApprovalScope::Once,
            })
            .map(drop),
        SessionInput::Cancel => {
            client.call::<Cancel>(&SessionCancelParams { request_id: request_id(), session }).map(drop)
        }
        _ => Ok(()),
    }
}

fn client_error(e: &WireError, id: Option<&SessionId>) -> ClientError {
    match id {
        Some(id) if e.code == SessionErrorCode::SessionNotFound.code() => ClientError::Unknown(id.clone()),
        _ => ClientError::Gone,
    }
}
