//! What every run tells, whatever it works on: its head and its steps.

use am_remote::Timestamp;
use am_session_proto::Tokens;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// A run, unique within its project.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct RunId(pub String);

/// Where a run is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum RunStatus {
    /// It starts, or goes on, when its turn comes.
    Queued,
    /// A step is under way.
    Running,
    /// It goes on once what `waits_for` names is settled.
    Waiting,
    /// It did what it was started for.
    Done,
    /// It ended without it.
    Failed,
    /// A person stopped it.
    Stopped,
    /// Its process went away without a word; what it had written stays.
    Lost,
}

impl RunStatus {
    /// Whether the run is over.
    #[must_use]
    pub const fn ended(self) -> bool {
        !matches!(self, RunStatus::Queued | RunStatus::Running | RunStatus::Waiting)
    }
}

/// What kind of thing a run waits for.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum RunWaitKind {
    /// A person's answer or decision.
    Answer,
    /// A higher limit: the run reached its cap on cost or tokens.
    Budget,
    /// Something to be put right: a check does not let the run go on.
    Check,
    /// The model or the program a step needs, which cannot be used now.
    Runner,
    /// The session the step was handed to, which writes it and hands it back; the host has nothing to do meanwhile.
    Session,
}

/// What a run waits for.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunWait {
    pub kind: RunWaitKind,
    /// The same in a line for the person to read.
    pub text: String,
    /// The question it waits with, by the id it is answered under.
    pub question: Option<String>,
    /// The limit it reached, by its id among the limits of the run.
    pub limit: Option<String>,
}

/// What every run tells, whatever it works on.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunHead {
    /// The run.
    pub id: RunId,
    /// What the run does and on what, in a few words.
    pub title: String,
    pub status: RunStatus,
    /// When it started.
    pub started: Timestamp,
    /// When it came to where it is: since when it waits, or when it ended. None when that was not recorded.
    pub since: Option<Timestamp>,
    /// When it ended; none while it is not over, and for a lost run.
    pub ended: Option<Timestamp>,
    pub tokens: Tokens,
    /// The cost so far in millionths of the account's currency: the sum of the steps that have a price, none when none
    /// has.
    pub cost_micros: Option<u64>,
    /// The step under way, or the one the run waits at, by its id; none between steps and after the end.
    pub step: Option<String>,
    /// What it waits for, while its status is `waiting`.
    pub waits_for: Option<RunWait>,
    /// What the run came to, or why it failed, in a line; none while there is nothing to say.
    pub note: Option<String>,
    /// Whether `harness/run/cancel` can stop it now.
    pub can_cancel: bool,
    /// Whether `harness/run/resume` can make it go on now.
    pub can_resume: bool,
    /// The run that took this one on, when it went on under a new id.
    pub continued_by: Option<RunId>,
}

/// Where a step is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum StepStatus {
    /// It has not started.
    Pending,
    /// It is under way.
    Running,
    /// The run waits at it; the head says for what.
    Waiting,
    /// Its result was taken.
    Done,
    /// It ended without a result the run could take.
    Failed,
    /// The run did not need it.
    Skipped,
}

/// One step of a run.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunStep {
    /// The step, unique within its run; a step done again is a new one.
    pub id: String,
    /// What the step does, in a few words.
    pub title: String,
    pub status: StepStatus,
    /// The unit it works on, by its id among the units of the run; none when the run has no units or it is about all.
    pub unit: Option<String>,
    /// The model that did it; none when no model was called, or when it was not recorded.
    pub model: Option<String>,
    /// When it started; none before that.
    pub started: Option<Timestamp>,
    /// When it ended; none before that.
    pub ended: Option<Timestamp>,
    pub tokens: Tokens,
    /// The cost in millionths of the account's currency; none when the host has no price for the model.
    pub cost_micros: Option<u64>,
    /// What the step came to, or why it failed, in a line; none while there is nothing to say.
    pub note: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::RunStatus;

    #[test]
    fn a_run_that_waits_or_is_queued_is_not_over() {
        assert!(!RunStatus::Waiting.ended() && !RunStatus::Queued.ended() && RunStatus::Lost.ended());
    }
}
