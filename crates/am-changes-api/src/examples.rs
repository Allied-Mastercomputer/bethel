//! The fixtures of the stream: a run that comes to wait while other things change, and a return that missed nothing.

use crate::{ChangeItem, ChangeMark, ChangeParts, ChangesFollowParams, FollowChanges, HostChange, Item};
use am_project_api::ProjectId;
use am_remote::{Script, Scripts, Timestamp};
use am_run_api::{RunHead, RunId, RunStatus, RunWait, RunWaitKind};
use am_session_api::{Waiting, WorkspaceId};
use am_session_proto::{SessionId, SessionState, Tokens};

fn garden() -> WorkspaceId {
    WorkspaceId("garden".into())
}

fn waiting() -> RunHead {
    RunHead {
        id: RunId("run-7".into()),
        title: "Write notes 1 to 3".into(),
        status: RunStatus::Waiting,
        started: Timestamp("2026-12-24T08:51:00Z".into()),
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
