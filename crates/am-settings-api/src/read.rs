//! The settings as they are now: the layers, and each declared setting with the value every layer gives it.

use crate::error::UNREADABLE;
use crate::shape::{SettingShape, SettingValue};
use crate::SETTINGS;
use am_remote::{ErrorDoc, Group, Kind, Method};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Which text of a layer's file a client read. A write sends it back, so a change made in between is never lost. The
/// methods that write the same file, `harness/model` among them, share it.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct SettingRevision(pub String);

/// Reads the settings the harness lets a person change, in the groups a settings screen shows, with the value each layer
/// gives them. What the files hold beside them is left out.
#[derive(JsonSchema)]
pub struct ReadSettings;

/// The arguments of `harness/settings/get`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingsReadParams {
    /// Whose settings to read: a workspace's, with its own layers on top; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

/// One place settings are read from.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingLayer {
    /// Its name, which every value that comes from it carries.
    pub id: String,
    /// Its name for people.
    pub title: String,
    /// The file it is kept in; none for the defaults built into the harness.
    pub path: Option<String>,
    /// Whether `harness/settings/set` can write it.
    pub writable: bool,
    /// Whether the settings that need trust are read from it.
    pub trusted: bool,
    /// Something to know about it, such as why it cannot be written.
    pub note: Option<String>,
    /// Which text of the file this answer read. A layer whose file does not exist yet has one too.
    pub revision: SettingRevision,
}

/// When a change of a setting counts.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum SettingCounts {
    /// At once.
    Now,
    /// From the next run on; a run that already started keeps what it had.
    NextRun,
    /// After the harness is started again.
    Restart,
}

/// What one layer says of a setting.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingSource {
    /// The layer.
    pub layer: String,
    /// The value; none when what the file holds is not of the setting's shape.
    pub value: Option<SettingValue>,
    /// The value written as in the file.
    pub written: String,
    /// The layer says it, and the harness does not read it there until the person trusts the project.
    pub skipped: bool,
}

/// One setting. Its value is that of the last of its `sources` that is not skipped, else `default`. Resetting it in a
/// layer takes that source away.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingRow {
    /// Its key, a dotted path (`runs.max_cost_usd`).
    pub key: String,
    /// Its name for people.
    pub title: String,
    /// What it does, to show beside the field.
    pub about: String,
    /// What it takes.
    pub shape: SettingShape,
    /// What holds while nothing sets it, in words (`no limit`); none when the default value says it.
    pub without: Option<String>,
    /// The layers that may set it.
    pub layers: Vec<String>,
    /// Whether `harness/settings/set` may change it. A setting that makes the host start a program is changed in the
    /// file only, so that nobody who reaches the API can run a program of their choice.
    pub writable: bool,
    /// Something to know about it, such as why it cannot be changed here or what a change leaves to do.
    pub note: Option<String>,
    /// The harness reads it from a project's own files only when the person trusts that project.
    pub needs_trust: bool,
    /// When a change counts.
    pub counts: SettingCounts,
    /// The settings with the same word here only make sense together: show them as one, and send them in one change.
    pub block: Option<String>,
    /// The value built into the harness; none when it has none.
    pub default: Option<SettingValue>,
    /// The value it has now; none when nothing sets it, or when `problem` says what is wrong with it.
    pub value: Option<SettingValue>,
    /// The layer the value comes from; none for the default.
    pub layer: Option<String>,
    /// What is wrong with what the files hold for it: it is not of the setting's shape. It is put right in the file, or by
    /// setting it anew.
    pub problem: Option<String>,
    /// What each layer says of it, lowest first; a layer that says nothing is left out.
    pub sources: Vec<SettingSource>,
}

/// Settings shown together.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingGroup {
    /// Its name, which stays the same between versions of the harness.
    pub id: String,
    /// Its name for people.
    pub title: String,
    /// What its settings are about.
    pub about: String,
    /// The settings, in the order to show them.
    pub settings: Vec<SettingRow>,
}

/// The settings of a harness, or of one workspace.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingsView {
    /// The layers, lowest first: a later one wins over an earlier one, value by value.
    pub layers: Vec<SettingLayer>,
    /// The groups, in the order to show them.
    pub groups: Vec<SettingGroup>,
    /// What the harness finds wrong with its settings as they are now, a line each; empty when it can use them.
    pub problems: Vec<String>,
}

impl Method for ReadSettings {
    const NAME: &'static str = "harness/settings/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SETTINGS;
    const ERRORS: &'static [ErrorDoc] = &[UNREADABLE];
    type Params = SettingsReadParams;
    type Result = SettingsView;
}
