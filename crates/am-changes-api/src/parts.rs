//! What a harness adds to the changes and the news every harness has.

use am_run_api::RunPart;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The harness's own changes and news, with one of each for the examples.
pub trait ChangeParts: 'static {
    /// One change of what only this harness has; an enum when it has several kinds. The workspace stands beside it.
    type Own: RunPart;

    /// One piece of news of what only this harness has, for a client that was away; an enum when it has several kinds.
    type News: RunPart;

    /// One such change; none for a harness that has none.
    fn own() -> Option<Self::Own>;

    /// One such piece of news; none for a harness that has none.
    fn news() -> Option<Self::News>;
}

/// A harness that has no changes of its own.
#[derive(Debug, Clone, Copy)]
pub struct PlainChanges;

/// Nothing beside the changes every harness has.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ChangeNothing {}

impl ChangeParts for PlainChanges {
    type Own = ChangeNothing;
    type News = ChangeNothing;

    fn own() -> Option<ChangeNothing> {
        None
    }

    fn news() -> Option<ChangeNothing> {
        None
    }
}
