//! A run in a list, and a run whole.

use crate::head::{RunHead, RunStep, StepStatus};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// A run as a list shows it; `own` is the harness's part.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "RunEntry_for_{R}")]
pub struct RunEntry<R> {
    /// Where it runs.
    pub workspace: WorkspaceId,
    pub head: RunHead,
    /// What this harness tells beside it.
    pub own: R,
}

/// A part of what a run works on, such as one chapter or one page of several.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunUnit {
    /// The unit, unique within its run.
    pub id: String,
    /// Its name for people.
    pub title: String,
    /// Where it is; one the run has not come to is `pending`.
    pub status: StepStatus,
}

/// A step with the harness's part.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "RunStepView_for_{S}")]
pub struct RunStepView<S> {
    pub step: RunStep,
    /// What this harness tells beside it.
    pub own: S,
}

/// What a limit counts.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum RunCount {
    /// Money, in millionths of the account's currency.
    MoneyMicros,
    /// Tokens of every kind.
    Tokens,
    /// Steps.
    Steps,
}

/// The setting that holds a limit, for `harness/settings`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunLimitSetting {
    /// Its key.
    pub key: String,
    /// The layer that sets it now; none when no layer does.
    pub layer: Option<String>,
}

/// A limit a run stops at before its next step.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunLimit {
    /// The limit, unique within its run.
    pub id: String,
    /// What it holds for, in a few words (`This run`, `Chapter 44`).
    pub title: String,
    /// What it counts.
    pub counts: RunCount,
    /// Where the run stops; none when there is no limit now.
    pub cap: Option<u64>,
    /// How much is used; none when the host cannot tell, as with a runner that reports no price.
    pub used: Option<u64>,
    /// The setting that holds it; none for one that was given to this run only.
    pub setting: Option<RunLimitSetting>,
    /// Whether `harness/run/resume` can give this run a higher one, which leaves the setting as it is.
    pub raisable: bool,
}

/// A way for a run to go on.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunWay {
    /// The way, as `harness/run/resume` takes it.
    pub id: String,
    /// Its name for a button.
    pub title: String,
    /// What it does, and what it does again.
    pub about: String,
}

/// A run whole: what every harness tells, and in each `own` this one's part.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "RunView_for_{R}_and_{S}_and_{D}")]
pub struct RunView<R, S, D> {
    /// The run as a list shows it.
    pub entry: RunEntry<R>,
    /// What it works on, in order, those it has not come to included; empty when it works on one thing.
    pub units: Vec<RunUnit>,
    /// Its steps in order; the ones it is known to come to are `pending`.
    pub steps: Vec<RunStepView<S>>,
    /// The limits in force.
    pub limits: Vec<RunLimit>,
    /// The ways it can go on, the plain one first; empty while it cannot.
    pub ways: Vec<RunWay>,
    /// What this harness tells of the whole run.
    pub own: D,
}
