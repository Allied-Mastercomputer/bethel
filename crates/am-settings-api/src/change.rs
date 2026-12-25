//! The change: one or more settings of one layer, written together.

use crate::error::{REFUSED, STALE};
use crate::read::SettingRevision;
use crate::shape::SettingValue;
use crate::SETTINGS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Changes settings in one layer: sets them, or resets them so that the layer below holds again. All of the changes are
/// written or none. The harness checks its whole configuration with them before anything is written; what was already wrong
/// before does not stop a change.
#[derive(JsonSchema)]
pub struct ChangeSettings;

/// A change to one setting.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingChange {
    /// The key, one `harness/settings/get` lists as writable.
    pub key: String,
    /// The value to set, of the setting's shape; none takes the key out of the layer.
    pub value: Option<SettingValue>,
}

/// The arguments of `harness/settings/set`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingsChangeParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/settings/get` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// What to change, each key once.
    pub changes: Vec<SettingChange>,
}

/// A change that was written.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingsChanged {
    /// The layer that was written.
    pub layer: String,
    /// Its revision now, for the next change.
    pub revision: SettingRevision,
    /// What is still wrong with the settings, a line each: it was so before the change.
    pub problems: Vec<String>,
}

impl Method for ChangeSettings {
    const NAME: &'static str = "harness/settings/set";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SETTINGS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = SettingsChangeParams;
    type Result = SettingsChanged;
}
