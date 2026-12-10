//! The fixtures of `session/follow`.

use super::{
    drafting, drafting_row, drafting_stamped, not_found, planned_stamped, planning, planning_row, queued,
    reviewed_stamped, reviewing, reviewing_row, unknown_session,
};
use crate::{Follow, SessionFollowItem, SessionFollowParams, Stamped};
use am_remote::{Ending, Script, Scripts};

impl Scripts for Follow {
    fn scripts() -> Vec<Script<SessionFollowParams, SessionFollowItem>> {
        let mut events = drafting_stamped();
        let tail = events.split_off(2);
        let snapshot = SessionFollowItem::Snapshot { row: drafting_row(), events, queue: Vec::new() };
        let mut live: Vec<SessionFollowItem> = std::iter::once(snapshot)
            .chain(tail.into_iter().map(|Stamped { at, event }| SessionFollowItem::Event { at, event }))
            .collect();
        live.insert(3, SessionFollowItem::Queue { items: vec![queued()] });
        let idle = SessionFollowItem::Snapshot { row: planning_row(), events: planned_stamped(), queue: Vec::new() };
        let failed =
            SessionFollowItem::Snapshot { row: reviewing_row(), events: reviewed_stamped(), queue: Vec::new() };
        vec![
            Script::new("live", SessionFollowParams { session: drafting().id }, live),
            Script::new("idle", SessionFollowParams { session: planning().id }, [idle]),
            Script::new("failed", SessionFollowParams { session: reviewing().id }, [failed]),
            Script::new("unknown-session", SessionFollowParams { session: unknown_session() }, [])
                .ending(Ending::Error { error: not_found() }),
        ]
    }
}
