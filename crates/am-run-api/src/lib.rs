//! What every harness tells of a run in the same words: its head ([`RunHead`]), its steps ([`RunStep`]) and the items
//! of its live feed ([`RunFollowItem`]). A run is a piece of work the host does in steps, most of them by a model. What
//! a run works on, how it starts and how a person answers it are the harness's own: its detail type holds a head
//! beside its own fields.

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
        !matches!(self, RunStatus::Running | RunStatus::Waiting)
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
}

/// What every run tells, whatever it works on.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunHead {
    pub id: RunId,
    /// What the run does and on what, in a few words.
    pub title: String,
    pub status: RunStatus,
    /// When it started.
    pub started: Timestamp,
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

/// An item of a run's live feed, where `D` is the harness's detail of a run. The snapshot comes first.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "RunFollowItem_for_{D}")]
pub enum RunFollowItem<D> {
    /// The run as it is now; none when there is none to follow.
    Snapshot {
        /// The run with its detail.
        run: Option<D>,
    },
    /// The head changed: another run started, or this one moved on, waits or ended.
    Head { head: RunHead },
    /// A step started, moved on or ended.
    Step { step: RunStep },
    /// A piece of what a step writes, to append.
    Output {
        /// The step, by its id.
        step: String,
        /// The piece.
        text: String,
    },
}

#[cfg(test)]
mod tests {
    use super::{RunFollowItem, RunHead, RunStatus, RunStep};
    use am_remote::{Catalog, ErrorDoc, Group, NoUplink, Owner, Place, Script, Scripts, Stream};
    use schemars::JsonSchema;
    use serde::{Deserialize, Serialize};

    const PLACE: Place = Place::new("notes", "notes-api");
    const RUNS: Group = Group {
        title: "Runs",
        about: "Runs over notes.",
        owner: Owner::Harness("Notes"),
        contract: PLACE,
        handlers: PLACE,
        logic: PLACE,
    };

    /// A run over notes.
    #[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
    struct Detail {
        head: RunHead,
        /// Its steps in order.
        steps: Vec<RunStep>,
    }

    /// Follows a run.
    #[derive(JsonSchema)]
    struct Follow;

    impl Stream for Follow {
        const NAME: &'static str = "run/follow";
        const GROUP: &'static Group = &RUNS;
        const ERRORS: &'static [ErrorDoc] = &[];
        type Params = ();
        type Item = RunFollowItem<Detail>;
        type Uplink = NoUplink;
    }

    impl Scripts for Follow {
        fn scripts() -> Vec<Script<(), RunFollowItem<Detail>>> {
            vec![Script::new("none", (), [RunFollowItem::Snapshot { run: None }])]
        }
    }

    #[test]
    fn everything_has_a_text() {
        assert_eq!(Catalog::new().stream::<Follow>().undocumented(), Vec::<String>::new());
    }

    #[test]
    fn a_waiting_run_is_not_over() {
        assert!(!RunStatus::Waiting.ended() && RunStatus::Lost.ended());
    }
}
