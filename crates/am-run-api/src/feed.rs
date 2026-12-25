//! The items of a run's live feed.

use crate::head::RunHead;
use crate::parts::RunParts;
use crate::view::{RunLimit, RunStepView, RunUnit, RunView, RunWay};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// An item of `harness/run/follow`: a snapshot first, then what changed, each a whole value that takes the place of the one
/// before.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "RunFollowItem_for_{R}_and_{S}_and_{D}")]
pub enum RunFollowItem<R, S, D> {
    /// The run as it is now; none when there is none to follow. It comes again when another run is followed.
    Snapshot {
        /// The run.
        run: Option<Box<RunView<R, S, D>>>,
    },
    /// The head changed: the run moved on, waits or ended.
    Head { head: RunHead },
    /// A unit changed.
    Unit { unit: RunUnit },
    /// A step was added or changed, with the harness's part of it.
    Step { step: RunStepView<S> },
    /// The limits, or how much of them is used, changed.
    Limits {
        /// All of them.
        limits: Vec<RunLimit>,
    },
    /// The ways the run can go on changed.
    Ways {
        /// All of them.
        ways: Vec<RunWay>,
    },
    /// What the harness tells of the whole run changed.
    Own { own: D },
    /// A piece of what a step writes, to append.
    Output {
        /// The step, by its id.
        step: String,
        /// The piece.
        text: String,
    },
}

/// The view of a harness's runs.
pub type View<P> = RunView<<P as RunParts>::Row, <P as RunParts>::Step, <P as RunParts>::Detail>;

/// The feed items of a harness's runs.
pub type Item<P> = RunFollowItem<<P as RunParts>::Row, <P as RunParts>::Step, <P as RunParts>::Detail>;
