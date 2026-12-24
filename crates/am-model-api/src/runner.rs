//! The runners: the kinds there are, the ones the harness has, the models each offers, and a test call.

use crate::error::{NO_RUNNER, UNREADABLE};
use crate::setting::{RunnerSetting, RunnerSettingInfo};
use crate::MODELS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The name of a runner, unique in the harness: a letter or a digit, then letters, digits, `.`, `_` and `-`.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct RunnerId(pub String);

/// What a runner can be used for.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum RunnerUse {
    /// The steps the harness runs on its own.
    Steps,
    /// The conversations with the agent.
    Chat,
}

/// Lists the kinds of runner this harness can make, with the settings each takes. A client builds its "add a runner"
/// form from it.
#[derive(JsonSchema)]
pub struct ListKinds;

/// The arguments of `harness/model/kinds`: none.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelKindsParams {}

/// A kind of runner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerKind {
    /// The word a runner's `kind` holds.
    pub kind: String,
    /// Its name for people.
    pub title: String,
    /// What it runs, in a sentence.
    pub about: String,
    /// Whether its runs take a thinking effort. On a kind without one, a route's effort is ignored and
    /// `harness/model/explain` warns.
    pub effort: bool,
    /// What a runner of this kind can be used for in this harness.
    pub uses: Vec<RunnerUse>,
    /// The settings it takes.
    pub settings: Vec<RunnerSettingInfo>,
}

impl Method for ListKinds {
    const NAME: &'static str = "harness/model/kinds";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ModelKindsParams;
    type Result = Vec<RunnerKind>;
}

/// Lists every runner the settings define, with its models, settings and whether it can run now. The host looks at each
/// runner's program or key now, without running a model.
#[derive(JsonSchema)]
pub struct ListRunners;

/// The arguments of `harness/model/runners`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelRunnersParams {
    /// Whose settings to read: a workspace's, with its own layers on top; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

/// The model a runner uses for an alias when the route names none.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerModel {
    /// The alias.
    pub alias: String,
    /// The model there, as the runner names it.
    pub model: String,
    /// The layer that set it, or `built-in` for a default of the kind.
    pub layer: String,
}

/// Whether a runner can run.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum RunnerState {
    /// Its program is there, or its key is set.
    Ready,
    /// It cannot run; `detail` says what is missing.
    Unusable,
    /// It runs only inside a harness that calls this one, so nothing can be looked at.
    OnCall,
}

/// Whether a runner can run, and what the host found.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerHealth {
    /// Whether it can run.
    pub state: RunnerState,
    /// What the host found: the program's version, or what is missing and how to put it right.
    pub detail: Option<String>,
}

/// Where a runner takes its key from. The key itself is never sent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerKey {
    /// The environment variable that holds it.
    pub variable: String,
    /// Whether the host has the variable.
    pub set: bool,
}

/// A runner, as every layer together defines it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerRow {
    /// Its name.
    pub id: RunnerId,
    /// Its kind, one of `harness/model/kinds` or `host` for the harness that called this one; none when no layer sets
    /// one, which makes the runner unusable.
    pub kind: Option<String>,
    /// The layers that say something about it, lowest first.
    pub layers: Vec<String>,
    /// The model of each alias.
    pub models: Vec<RunnerModel>,
    /// Every model a route may name on it.
    pub offers: Vec<String>,
    /// The most runs at once; none when there is no limit.
    pub max_concurrent: Option<u32>,
    /// The settings of its kind that a layer sets.
    pub settings: Vec<RunnerSetting>,
    /// Where its key comes from; none when it needs no key of the host's.
    pub key: Option<RunnerKey>,
    /// What it can be used for in this harness.
    pub uses: Vec<RunnerUse>,
    /// Whether it can run now.
    pub health: RunnerHealth,
    /// The aliases the profile in use sends to it, as a first choice or a fallback.
    pub routed: Vec<String>,
}

impl Method for ListRunners {
    const NAME: &'static str = "harness/model/runners";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[UNREADABLE];
    type Params = ModelRunnersParams;
    type Result = Vec<RunnerRow>;
}

/// Lists the models of one runner, for the picker of a route.
#[derive(JsonSchema)]
pub struct RunnerModelsOf;

/// The arguments of `harness/model/models`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelModelsParams {
    /// Whose settings to read; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The runner.
    pub runner: RunnerId,
}

/// A model of a runner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerOffer {
    /// The name a route uses.
    pub model: String,
    /// A name for people, when the runner gives one.
    pub label: Option<String>,
    /// Whether a route may name it now. A model the runner has and its settings do not list is false until it is added
    /// to the runner's `offers`.
    pub routable: bool,
}

/// The models of a runner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerModels {
    /// The models.
    pub models: Vec<RunnerOffer>,
    /// The runner told its models itself. When false, only the ones the settings name are listed, and it may have more.
    pub complete: bool,
}

impl Method for RunnerModelsOf {
    const NAME: &'static str = "harness/model/models";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[NO_RUNNER, UNREADABLE];
    type Params = ModelModelsParams;
    type Result = RunnerModels;
}

/// Sends one short prompt through a runner, to see that it answers. It spends a few tokens. A call that ran and failed
/// is a result with `ok` false, not an error.
#[derive(JsonSchema)]
pub struct TestRunner;

/// The arguments of `harness/model/test`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelTestParams {
    pub request_id: RequestId,
    /// Whose settings to use; without one, the harness's own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// The runner.
    pub runner: RunnerId,
    /// The model to ask, one the runner offers; without one, the model of its first alias.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub model: Option<String>,
}

/// How a test call went.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerTest {
    /// The model answered.
    pub ok: bool,
    /// The model asked.
    pub model: String,
    /// How long the call took, in milliseconds.
    pub latency_ms: u64,
    /// What the model said; none when it said nothing.
    pub reply: Option<String>,
    /// Why the call failed, when it did.
    pub error: Option<String>,
}

impl Method for TestRunner {
    const NAME: &'static str = "harness/model/test";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    const GROUP: &'static Group = &MODELS;
    const ERRORS: &'static [ErrorDoc] = &[NO_RUNNER, UNREADABLE];
    type Params = ModelTestParams;
    type Result = RunnerTest;
}
