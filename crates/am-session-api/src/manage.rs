//! Listing, opening and managing sessions: rename, pin, delete, fork and revert, and their history.

use super::row::{SessionRow, SessionSettings};
use crate::error::{BUSY_OR_ELSEWHERE, DRIVEN_ELSEWHERE, NOT_FOUND};
use crate::workspace::WorkspaceId;
use crate::SESSIONS;
use am_remote::{Accepted, ErrorDoc, Group, Kind, Method, Page, PageRequest, RequestId, Risk, Seq, Timestamp};
use am_session_proto::{SessionEvent, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Lists the sessions the host holds, or the archived ones: the pinned ones first, then the latest changed. The list is
/// paged. An unknown workspace is refused with `request/invalid`.
#[derive(JsonSchema)]
pub struct List;

/// The arguments of `harness/session/list`: a page, narrowed to the sessions whose title or prompts hold `query`, or to one
/// workspace's sessions.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionListParams {
    #[serde(flatten)]
    pub page: PageRequest,
    /// Only sessions whose title or prompts hold this text, in any letter case.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub query: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// True for the archived sessions alone; left out or false, the list has the others.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub archived: Option<bool>,
}

impl Method for List {
    const NAME: &'static str = "harness/session/list";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = SessionListParams;
    type Result = Page<SessionRow>;
}

/// Opens a new idle session, in one workspace or in none. No model is called until the first prompt. An unknown
/// workspace, or a model the workspace does not offer, is refused with `request/invalid`, and no session is made.
#[derive(JsonSchema)]
pub struct Open;

/// The arguments of `harness/session/open`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionOpenParams {
    pub request_id: RequestId,
    /// The title the lists show; it can be changed later.
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// What the first turn runs with, picked from `harness/session/choices`; left out, the host's defaults.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub settings: Option<SessionSettings>,
}

impl Method for Open {
    const NAME: &'static str = "harness/session/open";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = SessionOpenParams;
    type Result = SessionRow;
}

/// Reads the events of a session so far, oldest first, a page at a time. To show a session and keep it current, open
/// `harness/session/follow` instead, which starts with the same events.
#[derive(JsonSchema)]
pub struct History;

/// The arguments of `harness/session/history`.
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
    const NAME: &'static str = "harness/session/history";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionHistoryParams;
    type Result = Page<SessionEntry>;
}

/// Gives a session a new title.
#[derive(JsonSchema)]
pub struct Rename;

/// The arguments of `harness/session/rename`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRenameParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// The new title.
    pub title: String,
}

impl Method for Rename {
    const NAME: &'static str = "harness/session/rename";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionRenameParams;
    type Result = Accepted;
}

/// Keeps a session at the top of the list, or stops keeping it there.
#[derive(JsonSchema)]
pub struct Pin;

/// The arguments of `harness/session/pin`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionPinParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// True to keep it at the top, false to stop.
    pub pinned: bool,
}

impl Method for Pin {
    const NAME: &'static str = "harness/session/pin";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionPinParams;
    type Result = Accepted;
}

/// Puts a session away, or takes it back into the list. An archived session keeps its history and opens as before; the
/// next prompt takes it back by itself. Refused with `session/busy` while a turn runs or waits for the person.
#[derive(JsonSchema)]
pub struct Archive;

/// The arguments of `harness/session/archive`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionArchiveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// True to put it away, false to take it back.
    pub archived: bool,
}

impl Method for Archive {
    const NAME: &'static str = "harness/session/archive";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, BUSY_OR_ELSEWHERE];
    type Params = SessionArchiveParams;
    type Result = Accepted;
}

/// Marks a session read or unread. The host marks a session unread when a turn ends, however it ends; a client marks it
/// read once the person has seen it.
#[derive(JsonSchema)]
pub struct Mark;

/// The arguments of `harness/session/mark`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionMarkParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// True for unread, false once the person has seen it.
    pub unread: bool,
}

impl Method for Mark {
    const NAME: &'static str = "harness/session/mark";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionMarkParams;
    type Result = Accepted;
}

/// Removes a session and its history. A turn in flight is cancelled first. The files its tools changed stay as they
/// are.
#[derive(JsonSchema)]
pub struct Delete;

/// The arguments of `harness/session/delete`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionDeleteParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Delete {
    const NAME: &'static str = "harness/session/delete";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionDeleteParams;
    type Result = Accepted;
}

/// Opens a new session that holds the events of another one up to `at`, or all of them. The agent remembers the
/// conversation up to there; the original stays as it is. Refused with `request/invalid` when the session has no event
/// `at`.
#[derive(JsonSchema)]
pub struct Fork;

/// The arguments of `harness/session/fork`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionForkParams {
    pub request_id: RequestId,
    pub session: SessionId,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub at: Option<Seq>,
    /// The title of the new session.
    pub title: String,
}

impl Method for Fork {
    const NAME: &'static str = "harness/session/fork";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionForkParams;
    type Result = SessionRow;
}

/// Takes a session back to an event: the later events are dropped, and the files its tools changed after it are put
/// back. The queue is emptied. Refused with `request/invalid` when the session has no event `at`.
#[derive(JsonSchema)]
pub struct Revert;

/// The arguments of `harness/session/revert`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRevertParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub at: Seq,
}

impl Method for Revert {
    const NAME: &'static str = "harness/session/revert";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, BUSY_OR_ELSEWHERE];
    type Params = SessionRevertParams;
    type Result = Accepted;
}
