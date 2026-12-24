//! One type per method and per stream: its name, what it does and the types it carries.

use crate::doc::{ErrorDoc, Group, SHARED};
use schemars::{JsonSchema, Schema, SchemaGenerator};
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use std::borrow::Cow;

/// What a type needs to cross the wire: serde both ways and a JSON Schema.
pub trait Wire: Serialize + DeserializeOwned + JsonSchema + 'static {}

impl<T: Serialize + DeserializeOwned + JsonSchema + 'static> Wire for T {}

/// How far a command reaches beyond the data it writes, so a host knows what to confirm.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum Risk {
    /// Writes the user's data and nothing more.
    Plain,
    /// Spends money or tokens, such as a model call.
    Spends,
    /// Deletes or stops something that cannot be brought back.
    Destructive,
}

impl Risk {
    /// The risk as it goes on the wire.
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Risk::Plain => "plain",
            Risk::Spends => "spends",
            Risk::Destructive => "destructive",
        }
    }
}

/// Whether a method only reads or also writes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Kind {
    /// Reads and never writes.
    Query,
    /// Writes, with the risk a host weighs before it runs.
    Command { risk: Risk },
}

impl Kind {
    /// The kind as it goes on the wire, without the risk.
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Kind::Query => "query",
            Kind::Command { .. } => "command",
        }
    }

    /// A command's risk; none for a query.
    #[must_use]
    pub const fn risk(self) -> Option<Risk> {
        match self {
            Kind::Query => None,
            Kind::Command { risk } => Some(risk),
        }
    }
}

/// A unary method: one request, one reply. The doc comment of the type that stands for it is its text in the
/// published documents: the first sentence says what it does.
pub trait Method: JsonSchema + 'static {
    /// `<group>/<method>`, or `harness/<group>/<method>` for a shared group; each part lower kebab case.
    const NAME: &'static str;
    const KIND: Kind;
    /// The group its name starts with.
    const GROUP: &'static Group;
    /// The errors it answers with, beside the wire's own.
    const ERRORS: &'static [ErrorDoc];
    /// The shared group that will take its place, when one will.
    const REPLACED_BY: Option<&'static str> = None;
    type Params: Wire;
    type Result: Wire;
}

/// A stream method: opened with its params on the multiplexer, it yields items in order and reads the client's
/// uplink items while it is open. Its text is the doc comment of the type that stands for it, as a method's is.
pub trait Stream: JsonSchema + 'static {
    /// `<group>/<method>`, or `harness/<group>/<method>` for a shared group; each part lower kebab case.
    const NAME: &'static str;
    /// The group its name starts with.
    const GROUP: &'static Group;
    /// The errors it refuses to open with, beside the wire's own.
    const ERRORS: &'static [ErrorDoc];
    /// The shared group that will take its place, when one will.
    const REPLACED_BY: Option<&'static str> = None;
    type Params: Wire;
    type Item: Wire;
    /// What the client may send while the stream is open; [`NoUplink`] when nothing.
    type Uplink: Wire;
}

/// The uplink of a stream that reads none: no value has this type.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NoUplink {}

impl JsonSchema for NoUplink {
    fn inline_schema() -> bool {
        true
    }

    fn schema_name() -> Cow<'static, str> {
        Cow::Borrowed("NoUplink")
    }

    fn json_schema(_: &mut SchemaGenerator) -> Schema {
        Schema::from(false)
    }
}

#[cfg(feature = "ts")]
impl ts_rs::TS for NoUplink {
    type WithoutGenerics = NoUplink;
    type OptionInnerType = NoUplink;

    fn name(_: &ts_rs::Config) -> String {
        "never".to_owned()
    }

    fn inline(_: &ts_rs::Config) -> String {
        "never".to_owned()
    }
}

/// Whether `name` is `<group>/<method>`, or `harness/<group>/<method>`: lower kebab-case parts, each starting with a
/// letter, joined by slashes. A shared name has three parts and any other name two.
pub(crate) const fn is_name(name: &str) -> bool {
    let bytes = name.as_bytes();
    let mut slashes = 0;
    let mut part_start = true;
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'/' if !part_start => {
                slashes += 1;
                part_start = true;
            }
            b'a'..=b'z' => part_start = false,
            b'0'..=b'9' | b'-' if !part_start => {}
            _ => return false,
        }
        i += 1;
    }
    !part_start && slashes == if is_shared(name) { 2 } else { 1 }
}

/// Whether `name` starts with the part that marks a shared method.
pub(crate) const fn is_shared(name: &str) -> bool {
    let (name, mark) = (name.as_bytes(), SHARED.as_bytes());
    let mut i = 0;
    while i < mark.len() {
        if i >= name.len() || name[i] != mark[i] {
            return false;
        }
        i += 1;
    }
    i < name.len() && name[i] == b'/'
}

/// The group part of a name: all but its last part.
pub(crate) fn group_of(name: &str) -> &str {
    name.rsplit_once('/').map_or(name, |(group, _)| group)
}

#[cfg(test)]
mod tests {
    use super::is_name;

    #[test]
    fn a_name_has_two_parts_and_a_shared_one_three() {
        for good in ["note/get", "note-book/save-all", "a1/b2", "harness/note/get", "harnesses/get"] {
            assert!(is_name(good), "{good}");
        }
        for bad in [
            "note",
            "note/",
            "/get",
            "note/get/all",
            "Note/get",
            "note/1get",
            "note//get",
            "note_x/get",
            "",
            "harness/get",
            "harness/note/get/all",
        ] {
            assert!(!is_name(bad), "{bad}");
        }
    }
}
