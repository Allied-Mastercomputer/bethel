//! Listing, opening and managing sessions: rename, pin, delete, fork and revert, and their history.

use super::row::SessionRow;
use crate::workspace::WorkspaceId;
use am_remote::{Accepted, Kind, Method, Page, PageRequest, RequestId, Risk, Seq, Timestamp};
use am_session_proto::{SessionEvent, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// `session/list`: the sessions the host holds, pinned first, then the latest changed, a page at a time.
pub struct List;

/// The arguments of `session/list`: a page, narrowed to the sessions whose title or prompts hold `query`, or to one
/// workspace's sessions.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionListParams {
    #[serde(flatten)]
    pub page: PageRequest,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub query: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

impl Method for List {
    const NAME: &'static str = "session/list";
    const KIND: Kind = Kind::Query;
    type Params = SessionListParams;
    type Result = Page<SessionRow>;
}

/// `session/open`: a new idle session, in one workspace or over every workspace of the host.
pub struct Open;

/// The arguments of `session/open`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionOpenParams {
    pub request_id: RequestId,
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

impl Method for Open {
    const NAME: &'static str = "session/open";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionOpenParams;
    type Result = SessionRow;
}

/// `session/history`: a session's events so far, oldest first, a page at a time.
pub struct History;

/// The arguments of `session/history`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionHistoryParams {
    pub session: SessionId,
    #[serde(flatten)]
    pub page: PageRequest,
}

/// One event of a session's history with its place in it and the moment it was recorded.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionEntry {
    pub seq: Seq,
    pub at: Timestamp,
    pub event: SessionEvent,
}

impl Method for History {
    const NAME: &'static str = "session/history";
    const KIND: Kind = Kind::Query;
    type Params = SessionHistoryParams;
    type Result = Page<SessionEntry>;
}

/// `session/rename`: a new title for a session.
pub struct Rename;

/// The arguments of `session/rename`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRenameParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub title: String,
}

impl Method for Rename {
    const NAME: &'static str = "session/rename";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionRenameParams;
    type Result = Accepted;
}

/// `session/pin`: keep a session at the top of the list, or stop keeping it there.
pub struct Pin;

/// The arguments of `session/pin`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionPinParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub pinned: bool,
}

impl Method for Pin {
    const NAME: &'static str = "session/pin";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionPinParams;
    type Result = Accepted;
}

/// `session/mark`: mark a session read or unread. The host keeps the reading state: a turn that ends (done, failed
/// or cancelled) marks its session unread, and a client acknowledges it once the author sees the session.
pub struct Mark;

/// The arguments of `session/mark`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionMarkParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub unread: bool,
}

impl Method for Mark {
    const NAME: &'static str = "session/mark";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionMarkParams;
    type Result = Accepted;
}

/// `session/delete`: remove a session and its history; a running session is cancelled first.
pub struct Delete;

/// The arguments of `session/delete`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionDeleteParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Delete {
    const NAME: &'static str = "session/delete";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    type Params = SessionDeleteParams;
    type Result = Accepted;
}

/// `session/fork`: a new session holding a session's events up to and including `at` (all of them without one); the
/// original stays as it is.
pub struct Fork;

/// The arguments of `session/fork`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionForkParams {
    pub request_id: RequestId,
    pub session: SessionId,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub at: Option<Seq>,
    pub title: String,
}

impl Method for Fork {
    const NAME: &'static str = "session/fork";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionForkParams;
    type Result = SessionRow;
}

/// `session/revert`: drop a session's events after `at` and the file changes its tools made after it; an idle
/// session only (`session/busy` otherwise).
pub struct Revert;

/// The arguments of `session/revert`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRevertParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub at: Seq,
}

impl Method for Revert {
    const NAME: &'static str = "session/revert";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    type Params = SessionRevertParams;
    type Result = Accepted;
}
