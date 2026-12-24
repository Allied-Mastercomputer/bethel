//! Where a session works: a workspace, and a unit of one that a prompt can point at.

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// A workspace of the host: the folder, project or collection a session works in, named as the host names it.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct WorkspaceId(pub String);

/// A unit of a workspace a prompt can point at: its kind and its key within the workspace, both as the host names them,
/// and the label the user reads. The host reads the unit when the prompt reaches the agent, and refuses a kind or key
/// it does not know with `request/invalid`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct WorkRef {
    /// The kind of unit, a word of the host's own (`document`, `note`).
    pub kind: String,
    pub workspace: WorkspaceId,
    /// Which unit of that kind, within the workspace.
    pub key: String,
    /// What the person reads for it.
    pub label: String,
}
