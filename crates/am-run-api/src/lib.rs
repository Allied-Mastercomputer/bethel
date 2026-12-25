//! The runs contract of a harness API: the `harness/run/*` methods that list, read, follow, stop and go on with runs. A
//! **run** is a piece of work the host does in steps, most of them by a model. What every harness tells of one is the
//! same: its head ([`RunHead`]), its steps, the units it works on, its limits. What only one harness knows stands beside
//! that, in types of its own it names with [`RunParts`]. How a run starts and how a person answers its question are the
//! harness's own methods. A harness adds the group to its method table with [`register`]. Every type derives its
//! TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript `Bindings` alike.

mod error;
mod examples;
mod feed;
mod head;
mod methods;
mod parts;
mod view;

use am_remote::{ts::Register, Group, Owner, Place};

/// The group of the run methods.
pub const RUNS: Group = Group {
    title: "Runs",
    about:
        "The work this harness does in steps: what runs, what each run came to and spent, what it waits for, stopping \
            it and making it go on. Starting a run and answering its question are the harness's own methods.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-run-api"),
    handlers: Place::new("sefirah", "am-run-serve"),
    logic: Place::new("sefirah", "am-run-serve"),
};

pub use error::RunErrorCode;
pub use feed::{Item, RunFollowItem, View};
pub use head::{RunHead, RunId, RunStatus, RunStep, RunWait, RunWaitKind, StepStatus};
pub use methods::{
    CancelRun, FollowRun, GetRun, ListRuns, ResumeRun, RunCancelParams, RunCap, RunFollowParams, RunGetParams,
    RunListParams, RunResumeParams,
};
pub use parts::{Plain, RunNothing, RunPart, RunParts};
pub use view::{RunCount, RunEntry, RunLimit, RunLimitSetting, RunStepView, RunUnit, RunView, RunWay};

/// Adds every method of the group to `registry`, with the parts `P` of the harness, in the order the documents list them.
pub fn register<P: RunParts, R: Register>(registry: R) -> R {
    registry
        .method::<ListRuns<P>>()
        .method::<GetRun<P>>()
        .stream::<FollowRun<P>>()
        .method::<CancelRun<P>>()
        .method::<ResumeRun<P>>()
}
