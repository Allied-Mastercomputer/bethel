//! The kinds of things a harness finds.

use am_remote::Wire;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The kinds of things a harness finds: an enum whose variants are written as one word each, so that the documents list
/// and explain them. The word is the `kind` of the hit's `WorkRef` too.
pub trait SearchKind: Wire + TS + Clone + PartialEq + Send + Sync {
    /// Two of the kinds, for the examples of the method: one of things with a name, and one of things with a day.
    fn examples() -> [Self; 2];

    /// The word it is written as; none when the type is not written as one word, which is a mistake in it.
    fn word(&self) -> Option<String> {
        serde_json::to_value(self).ok()?.as_str().map(ToOwned::to_owned)
    }
}

/// A kind as its word alone, for what is shared by every harness and knows the kinds of none.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct PlainKind(pub String);

impl SearchKind for PlainKind {
    fn examples() -> [PlainKind; 2] {
        ["document", "note"].map(|word| PlainKind(word.into()))
    }
}
