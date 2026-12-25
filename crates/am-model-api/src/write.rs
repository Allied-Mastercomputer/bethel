//! The changes: one runner, one route or the profile in use, written into one layer. The host makes the change on the
//! file's text, keeps the rest of the file with its comments, and checks the settings as a whole before it saves.

use crate::error::{REFUSED, STALE};
use crate::profile::ModelRoute;
use crate::runner::RunnerId;
use crate::setting::RunnerSettingContent;
use crate::MODELS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk};
use am_session_api::WorkspaceId;
use am_settings_api::SettingRevision;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// A change that was written.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelChanged {
    /// The layer that was written.
    pub layer: String,
    /// Its revision now, for the next change.
    pub revision: SettingRevision,
    /// What is worth knowing about the settings as they are now, such as a key that is not set.
    pub warnings: Vec<String>,
}

/// Changes a runner in one layer, adding it when the layer does not have it. Only what the change names is written; the
/// runner's other values in the file stay. New runs use the change; a run that is going keeps what it started with.
#[derive(JsonSchema)]
pub struct SetRunner;

/// A model a runner uses for an alias.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerModelPick {
    /// The alias.
    pub alias: String,
    /// The model, as the runner names it.
    pub model: String,
}

/// A setting to give a runner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerSettingPick {
    /// The key, one the runner's kind lists as writable.
    pub key: String,
    /// The value, of the shape the kind gives for the key.
    pub value: RunnerSettingContent,
}

/// What to change of a runner.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerChange {
    /// Its kind, needed when no layer has given it one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub kind: Option<String>,
    /// Every model a route may name on it. Without a list in any layer, the models of its aliases are the ones offered.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub offers: Option<Vec<String>>,
    /// The most runs at once, at least 1.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub max_concurrent: Option<u32>,
    /// The model of each alias to set; the others stay.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(optional, as = "Option<Vec<RunnerModelPick>>")]
    pub models: Vec<RunnerModelPick>,
    /// The settings of its kind to set; the others stay.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(optional, as = "Option<Vec<RunnerSettingPick>>")]
    pub settings: Vec<RunnerSettingPick>,
    /// The keys to take out of the layer, so that the value of the layer below holds again: `offers`,
    /// `max_concurrent`, `models.<alias>` or the key of a setting.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(optional, as = "Option<Vec<String>>")]
    pub reset: Vec<String>,
}

/// The arguments of `harness/model/set-runner`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelSetRunnerParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The runner to change or add.
    pub runner: RunnerId,
    /// What to change.
    pub change: RunnerChange,
}

impl Method for SetRunner {
    const NAME: &'static str = "harness/model/set-runner";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelSetRunnerParams;
    type Result = ModelChanged;
}

/// Takes everything a layer says about a runner out of that layer. What lower layers say about it holds again; a runner
/// that is routed and that no other layer defines cannot be removed.
#[derive(JsonSchema)]
pub struct RemoveRunner;

/// The arguments of `harness/model/remove-runner`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRemoveRunnerParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The runner to take out.
    pub runner: RunnerId,
}

impl Method for RemoveRunner {
    const NAME: &'static str = "harness/model/remove-runner";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelRemoveRunnerParams;
    type Result = ModelChanged;
}

/// Sets where an alias goes in a profile: runner, model, effort and fallbacks, as a whole. A profile that no layer has
/// is added.
#[derive(JsonSchema)]
pub struct SetRoute;

/// The arguments of `harness/model/set-route`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelSetRouteParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The profile.
    pub profile: String,
    /// The alias.
    pub alias: String,
    /// Where it goes. It replaces the route the layer had.
    pub route: ModelRoute,
}

impl Method for SetRoute {
    const NAME: &'static str = "harness/model/set-route";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelSetRouteParams;
    type Result = ModelChanged;
}

/// Takes the route of an alias out of a layer, so that the route of the layer below holds again.
#[derive(JsonSchema)]
pub struct RemoveRoute;

/// The arguments of `harness/model/remove-route`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRemoveRouteParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The profile.
    pub profile: String,
    /// The alias.
    pub alias: String,
}

impl Method for RemoveRoute {
    const NAME: &'static str = "harness/model/remove-route";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelRemoveRouteParams;
    type Result = ModelChanged;
}

/// Sets the profile that runs use when nothing closer picks one, as a flag, a variable or the calling harness would.
#[derive(JsonSchema)]
pub struct UseProfile;

/// The arguments of `harness/model/use-profile`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelUseProfileParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The profile; without one, the layer's choice is taken out and the layer below decides again.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub profile: Option<String>,
}

impl Method for UseProfile {
    const NAME: &'static str = "harness/model/use-profile";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelUseProfileParams;
    type Result = ModelChanged;
}

/// Takes a profile out of a layer with every route the layer gives it. The profile in use can only go when another layer
/// has it too.
#[derive(JsonSchema)]
pub struct RemoveProfile;

/// The arguments of `harness/model/remove-profile`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRemoveProfileParams {
    pub request_id: RequestId,
    /// Whose layer it is, for a workspace's own; without one, a layer of the harness.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The layer to write, one `harness/model/layers` lists as writable.
    pub layer: String,
    /// The revision of that layer the client read.
    pub revision: SettingRevision,
    /// The profile to take out.
    pub profile: String,
}

impl Method for RemoveProfile {
    const NAME: &'static str = "harness/model/remove-profile";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[STALE, REFUSED];
    type Params = ModelRemoveProfileParams;
    type Result = ModelChanged;
}
