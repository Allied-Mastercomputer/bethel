//! The layers settings are read from, the profiles that route each alias, and what holds in the end and why.

use crate::error::{NO_PROFILE, UNREADABLE};
use crate::runner::{RunnerId, RunnerUse};
use crate::MODELS;
use am_remote::{ErrorDoc, Group, Kind, Method};
use am_session_api::{Effort, WorkspaceId};
use am_settings_api::SettingRevision;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Lists the layers the settings are read from, lowest first: a later layer wins over an earlier one, value by value.
/// A client reads it for the names it shows beside each value and for the `revision` a write sends back.
#[derive(JsonSchema)]
pub struct ListLayers;

/// The arguments of `harness/model/layers`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelLayersParams {
    /// Whose layers to list: a workspace's own come on top; without one, only the harness's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

/// One place settings are read from.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelLayer {
    /// Its name, which every value that comes from it carries.
    pub id: String,
    /// Its name for people.
    pub title: String,
    /// The file it is kept in; none for the defaults built into the harness and for the environment.
    pub path: Option<String>,
    /// Whether the methods here can write it.
    pub writable: bool,
    /// Something to know about it: why it cannot be written, or that some of its settings are skipped until the person
    /// trusts the project.
    pub note: Option<String>,
    /// Which text of the file this answer read. A layer whose file does not exist yet has one too.
    pub revision: SettingRevision,
}

impl Method for ListLayers {
    const NAME: &'static str = "harness/model/layers";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ModelLayersParams;
    type Result = Vec<ModelLayer>;
}

/// Lists the profiles with the route of each alias, which profile runs use, and what each alias is for.
#[derive(JsonSchema)]
pub struct ListProfiles;

/// The arguments of `harness/model/profiles`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelProfilesParams {
    /// Whose settings to read; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

/// A runner a route tries, with what it asks of it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelTarget {
    /// The runner.
    pub runner: RunnerId,
    /// The model there, one the runner offers; without one, the runner's model for the alias.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub model: Option<String>,
    /// How hard the model thinks before it answers; without one, the model's own default.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub effort: Option<Effort>,
}

/// Where an alias goes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRoute {
    /// The runner tried first.
    pub first: ModelTarget,
    /// The runners tried in order when the one before is down or cannot hold a step to its rules.
    pub fallback: Vec<ModelTarget>,
}

/// The route of one alias in a profile.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRouteRow {
    /// The alias.
    pub alias: String,
    /// Where it goes.
    pub route: ModelRoute,
    /// The layer that set the route. A route comes whole from one layer.
    pub layer: String,
}

/// A profile: one route for each alias it names.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelProfile {
    /// Its name.
    pub name: String,
    /// Its routes.
    pub routes: Vec<ModelRouteRow>,
}

/// The profile used when another harness calls this one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelCaller {
    /// The calling harness, as it names itself.
    pub caller: String,
    /// The profile its calls use.
    pub profile: String,
    /// The layer that says so.
    pub layer: String,
}

/// A kind of work the harness routes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelAlias {
    /// The word routes use.
    pub alias: String,
    /// Its name for people.
    pub title: String,
    /// What work goes to it, in a sentence.
    pub about: String,
    /// Whether it carries the steps the harness runs or the conversations with the agent.
    pub uses: RunnerUse,
    /// The harness works without it: with no route, only this kind of work is off.
    pub optional: bool,
}

/// The profiles and which one is in use.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelProfiles {
    /// The profiles, by name.
    pub profiles: Vec<ModelProfile>,
    /// The profile runs use now.
    pub in_use: String,
    /// Why it is that one, such as `routing.profile (user)`.
    pub because: String,
    /// The profile of each calling harness that has its own.
    pub callers: Vec<ModelCaller>,
    /// Every alias of this harness.
    pub aliases: Vec<ModelAlias>,
}

impl Method for ListProfiles {
    const NAME: &'static str = "harness/model/profiles";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[UNREADABLE];
    type Params = ModelProfilesParams;
    type Result = ModelProfiles;
}

/// Tells where each alias runs in the end, on which model and effort, and which setting decided it. It answers for
/// settings that cannot run too, with every problem listed.
#[derive(JsonSchema)]
pub struct ExplainRoutes;

/// The arguments of `harness/model/explain`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelExplainParams {
    /// Whose settings to read; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The profile to explain; without one, the profile in use.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub profile: Option<String>,
}

/// One runner an alias tries.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelExplainRow {
    /// The alias.
    pub alias: String,
    /// 0 for the runner tried first, 1 for the first fallback, and so on.
    pub fallback: u32,
    /// The runner.
    pub runner: RunnerId,
    /// Where it runs: the kind of the runner, or the calling session and how.
    pub runs_on: String,
    /// The model it runs.
    pub model: String,
    /// The effort that is really used; none for the model's default, and on a runner that takes none.
    pub effort: Option<Effort>,
    /// The setting the route came from, with its layer.
    pub route_from: String,
    /// The setting the model came from, with its layer.
    pub model_from: String,
}

/// Where everything runs and why.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelExplain {
    /// The profile explained.
    pub profile: String,
    /// Why it was picked.
    pub because: String,
    /// The runners of each alias, in the order tried.
    pub rows: Vec<ModelExplainRow>,
    /// What keeps the profile from running at all; empty when it runs.
    pub problems: Vec<String>,
    /// What is worth knowing and stops nothing, such as a key that is not set.
    pub warnings: Vec<String>,
}

impl Method for ExplainRoutes {
    const NAME: &'static str = "harness/model/explain";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[NO_PROFILE, UNREADABLE];
    type Params = ModelExplainParams;
    type Result = ModelExplain;
}
