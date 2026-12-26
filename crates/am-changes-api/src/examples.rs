//! The fixtures of the stream: a run that comes to wait while other things change, and a return that missed nothing; and
//! the news of the same host.

use crate::{
    ChangeItem, ChangeMark, ChangeParts, ChangesFollowParams, FollowChanges, HostChange, Item, News, NewsItem,
    NewsParams, NewsWhat, ReadNews,
};
use am_project_api::ProjectId;
use am_remote::{Example, Examples, Script, Scripts, Timestamp};
use am_run_api::{RunHead, RunId, RunStatus, RunWait, RunWaitKind};
use am_session_api::{Waiting, WorkspaceId};
use am_session_proto::{SessionId, SessionState, Tokens, TurnOutcome};

fn garden() -> WorkspaceId {
    WorkspaceId("garden".into())
}

fn waiting() -> RunHead {
    RunHead {
        id: RunId("run-7".into()),
        title: "Write notes 1 to 3".into(),
        status: RunStatus::Waiting,
        started: Timestamp("2026-12-24T08:51:00Z".into()),
        since: Some(Timestamp("2026-12-24T09:02:05Z".into())),
        ended: None,
        tokens: Tokens { input: 21_400, output: 5_200, cache_read: 88_000, cache_write: 9_100 },
        cost_micros: Some(710_000),
        step: Some("2-check".into()),
        waits_for: Some(RunWait {
            kind: RunWaitKind::Answer,
            text: "Which of the two dates is right?".into(),
            question: Some("q-12".into()),
            limit: None,
        }),
        note: None,
        can_cancel: false,
        can_resume: false,
        continued_by: None,
    }
}

/// A run that is over.
fn done() -> RunHead {
    let ended = Some(Timestamp("2026-12-24T08:40:00Z".into()));
    RunHead {
        id: RunId("run-6".into()),
        title: "Write notes 4 to 9".into(),
        status: RunStatus::Done,
        started: Timestamp("2026-12-24T07:55:00Z".into()),
        since: ended.clone(),
        ended,
        step: None,
        waits_for: None,
        note: Some("6 notes written".into()),
        ..waiting()
    }
}

fn session<N>(at: &str, settled: bool, id: &str, title: &str, how: Result<TurnOutcome, Waiting>) -> NewsItem<N> {
    NewsItem {
        at: Some(Timestamp(format!("2026-12-24T{at}Z"))),
        workspace: Some(garden()),
        settled,
        what: NewsWhat::Session {
            session: SessionId(id.into()),
            title: title.into(),
            waiting: how.as_ref().err().copied(),
            ended: how.ok(),
        },
    }
}

fn run<N>(head: RunHead) -> NewsItem<N> {
    let (at, workspace) = (head.since.clone(), Some(garden()));
    NewsItem { at, workspace, settled: false, what: NewsWhat::Run { head: Box::new(head) } }
}

impl<P: ChangeParts> Examples for ReadNews<P> {
    fn examples() -> Vec<Example<NewsParams, News<P::News>>> {
        let at = Timestamp("2026-12-24T09:10:00Z".into());
        let waits =
            || vec![run(waiting()), session("09:04:30", false, "s2", "Prune the roses", Err(Waiting::Approval))];
        let failed = TurnOutcome::Failed { reason: "the model did not answer".into() };
        let mut happened = vec![
            session("08:58:00", false, "s5", "Plan the beds", Ok(failed)),
            session("08:47:10", true, "s4", "Name the tulips", Ok(TurnOutcome::Done)),
            run(done()),
        ];
        happened.extend(P::news().map(|own| NewsItem {
            at: Some(Timestamp("2026-12-24T08:31:00Z".into())),
            workspace: Some(garden()),
            settled: false,
            what: NewsWhat::Own { own },
        }));
        let since = |time: &str| NewsParams { since: Some(Timestamp(time.into())), ..NewsParams::default() };
        vec![
            Example::ok(
                "away",
                since("2026-12-24T08:30:00Z"),
                News { at: at.clone(), waiting: waits(), happened, more: false },
            ),
            Example::ok(
                "first-time",
                NewsParams::default(),
                News { at: at.clone(), waiting: waits(), happened: Vec::new(), more: false },
            ),
            Example::ok(
                "cut",
                NewsParams { workspace: Some(garden()), limit: Some(1), ..since("2026-12-24T08:00:00Z") },
                News { at, waiting: Vec::new(), happened: vec![run(done())], more: true },
            ),
        ]
    }
}

/// The changes one after the other, each with the next mark after `from`; `ready` carries `from` itself.
fn told<O>(from: u32, changes: impl IntoIterator<Item = HostChange<O>>) -> Vec<ChangeItem<O>> {
    let marks = (from..).map(|n| ChangeMark(format!("5f2c-{n}")));
    marks.zip(changes).map(|(mark, change)| ChangeItem { mark, change }).collect()
}

impl<P: ChangeParts> Scripts for FollowChanges<P> {
    fn scripts() -> Vec<Script<ChangesFollowParams, Item<P>>> {
        let mut changes = vec![
            HostChange::Ready,
            HostChange::Run { workspace: garden(), head: Box::new(waiting()) },
            HostChange::Session {
                session: SessionId("s2".into()),
                workspace: Some(garden()),
                state: SessionState::Waiting,
                waiting: Some(Waiting::Approval),
                unread: false,
            },
            HostChange::Projects { project: Some(ProjectId("p-garden".into())) },
            HostChange::Settings { workspace: None },
            HostChange::SessionGone { session: SessionId("s1".into()), workspace: None },
        ];
        changes.extend(P::own().map(|own| HostChange::Own { workspace: Some(garden()), own }));
        let one = ChangesFollowParams { workspace: Some(garden()) };
        vec![
            Script::new("every-workspace", ChangesFollowParams::default(), told(41, changes)),
            Script::new(
                "one-workspace",
                one,
                told(46, [HostChange::Ready, HostChange::Settings { workspace: Some(garden()) }]),
            ),
        ]
    }
}
