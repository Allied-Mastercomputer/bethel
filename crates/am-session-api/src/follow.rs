//! `harness/session/follow`: a session's events as they happen.

use super::row::{QueuedPrompt, SessionRow};
use crate::error::NOT_FOUND;
use crate::SESSIONS;
use am_remote::{ErrorDoc, Group, NoUplink, Stream, Timestamp};
use am_session_proto::{SessionEvent, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Follows a session as it goes. The first item is a snapshot of the session with every event so far; then each new
/// event and each change of the prompt queue follows as it happens.
#[derive(JsonSchema)]
pub struct Follow;

/// The arguments of `harness/session/follow`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionFollowParams {
    pub session: SessionId,
}

/// A session event with the moment the host recorded it; clients measure turn and step durations from these.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct Stamped {
    pub at: Timestamp,
    pub event: SessionEvent,
}

/// An item of `harness/session/follow`: first the snapshot, then each event and each change of the prompt queue.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum SessionFollowItem {
    /// The session, its events so far and its queue.
    Snapshot { row: SessionRow, events: Vec<Stamped>, queue: Vec<QueuedPrompt> },
    /// The session's next event, with the moment it was recorded (the fields of [`Stamped`]).
    Event { at: Timestamp, event: SessionEvent },
    /// The whole prompt queue, after it changed.
    Queue { items: Vec<QueuedPrompt> },
}

impl Stream for Follow {
    const NAME: &'static str = "harness/session/follow";
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionFollowParams;
    type Item = SessionFollowItem;
    type Uplink = NoUplink;
}
