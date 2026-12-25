//! The items of the changes stream.

use crate::parts::ChangeParts;
use am_project_api::ProjectId;
use am_run_api::RunHead;
use am_session_api::{Waiting, WorkspaceId};
use am_session_proto::{SessionId, SessionState};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Where the host stood when it told a change: another after every change, and another after the host started again. It is
/// only compared for being the same.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct ChangeMark(pub String);

/// An item of `harness/changes/follow`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "ChangeItem_for_{O}")]
pub struct ChangeItem<O> {
    /// Where the host stands with this item.
    pub mark: ChangeMark,
    pub change: HostChange<O>,
}

/// What changed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "HostChange_for_{O}")]
pub enum HostChange<O> {
    /// Nothing did: the stream is live, and what changes from now on is told. Always the first item, and only that.
    Ready,
    /// A run is new, or its head moved: its status, what it waits for, its step, what it spent.
    Run {
        /// Where it runs.
        workspace: WorkspaceId,
        /// Its head as it is now.
        head: Box<RunHead>,
    },
    /// A session is new, or its row in the list moved. It is told for the sessions this host runs; what another program does
    /// to one shows when the list is read next.
    Session {
        session: SessionId,
        /// The workspace it works in; none for a session over every workspace.
        workspace: Option<WorkspaceId>,
        state: SessionState,
        /// What it waits for from the person, if anything.
        waiting: Option<Waiting>,
        /// A turn ended since the person last saw it.
        unread: bool,
    },
    /// A session was deleted.
    SessionGone {
        session: SessionId,
        /// The workspace it worked in.
        workspace: Option<WorkspaceId>,
    },
    /// Settings may read differently: a file of theirs changed, or the project is trusted or no longer is. Models and routes
    /// are settings too.
    Settings {
        /// Whose; none when it may be those of every workspace.
        workspace: Option<WorkspaceId>,
    },
    /// The list of projects changed, or one of its entries.
    Projects {
        /// The project; none when it may be any.
        project: Option<ProjectId>,
    },
    /// Something only this harness has changed.
    Own {
        /// Where; none when it belongs to no workspace.
        workspace: Option<WorkspaceId>,
        /// What it was.
        own: O,
    },
}

impl<O> HostChange<O> {
    /// The workspace it belongs to, if it belongs to one.
    #[must_use]
    pub const fn workspace(&self) -> Option<&WorkspaceId> {
        match self {
            HostChange::Run { workspace, .. } => Some(workspace),
            HostChange::Session { workspace, .. }
            | HostChange::SessionGone { workspace, .. }
            | HostChange::Settings { workspace }
            | HostChange::Own { workspace, .. } => workspace.as_ref(),
            HostChange::Ready | HostChange::Projects { .. } => None,
        }
    }
}

/// The items of a harness's stream.
pub type Item<P> = ChangeItem<<P as ChangeParts>::Own>;
