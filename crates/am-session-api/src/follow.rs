//! `session/follow`: a session's events as they happen.

use super::row::{QueuedPrompt, SessionRow};
use am_remote::{NoUplink, Stream, Timestamp};
use am_session_proto::{SessionEvent, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// `session/follow`: a session's events as they happen, starting with a snapshot of the session.
pub struct Follow;

/// The arguments of `session/follow`.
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

/// An item of `session/follow`: first the snapshot, then each event and each change of the prompt queue.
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
    const NAME: &'static str = "session/follow";
    type Params = SessionFollowParams;
    type Item = SessionFollowItem;
    type Uplink = NoUplink;
}
