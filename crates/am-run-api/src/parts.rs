//! What a harness adds to what every run tells.

use am_remote::Wire;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// A type of the harness's own that goes beside the shared fields of a run.
pub trait RunPart: Wire + TS + Clone + PartialEq + Send + Sync {}

impl<T: Wire + TS + Clone + PartialEq + Send + Sync> RunPart for T {}

/// The harness's own parts of a run, with one value of each for the examples of the methods. The examples tell of one run
/// that writes notes and waits with a question.
pub trait RunParts: 'static {
    /// Beside the head, in a list.
    type Row: RunPart;
    /// Beside each step.
    type Step: RunPart;
    /// Beside the whole run: the question it waits with, what it came to.
    type Detail: RunPart;

    /// The row part of the example run.
    fn row() -> Self::Row;

    /// The part of its steps.
    fn step() -> Self::Step;

    /// The part of the whole run.
    fn detail() -> Self::Detail;
}

/// A harness that tells nothing beside the shared fields.
#[derive(Debug, Clone, Copy)]
pub struct Plain;

/// Nothing beside what every run tells.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunNothing {}

impl RunParts for Plain {
    type Row = RunNothing;
    type Step = RunNothing;
    type Detail = RunNothing;

    fn row() -> RunNothing {
        RunNothing {}
    }

    fn step() -> RunNothing {
        RunNothing {}
    }

    fn detail() -> RunNothing {
        RunNothing {}
    }
}
