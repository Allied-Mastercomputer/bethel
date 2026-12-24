//! The contract of the methods about the host itself: `harness/system/hello`, the handshake of every client. A harness
//! adds the group to its method table with [`register`] and answers with its own name and version.

use am_remote::{ts::Register, ErrorDoc, Example, Examples, Group, Kind, Method, Owner, Place, PROTOCOL};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The group of the methods about the host.
pub const SYSTEM: Group = Group {
    title: "System",
    about: "The host itself: who answers and which version of the wire it speaks.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-system-api"),
    handlers: Place::new("sefirah", "am-remote-server"),
    logic: Place::new("bethel", "am-remote"),
};

/// Tells who answers. A client calls it before anything else, compares `protocol` with its own and stops when they
/// differ, since the names and types of the other methods may differ too.
#[derive(JsonSchema)]
pub struct Hello;

/// The arguments of `harness/system/hello`: none.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct HelloParams {}

/// Who answers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct HelloReply {
    /// The version of the wire the host speaks.
    pub protocol: u32,
    /// The harness's name.
    pub app: String,
    /// The harness's version.
    pub version: String,
}

impl HelloReply {
    /// The reply of harness `app` at `version`, on this wire.
    #[must_use]
    pub fn new(app: impl Into<String>, version: impl Into<String>) -> HelloReply {
        HelloReply { protocol: PROTOCOL, app: app.into(), version: version.into() }
    }
}

impl Method for Hello {
    const NAME: &'static str = "harness/system/hello";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SYSTEM;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = HelloParams;
    type Result = HelloReply;
}

impl Examples for Hello {
    fn examples() -> Vec<Example<HelloParams, HelloReply>> {
        vec![Example::ok("hello", HelloParams {}, HelloReply::new("notes", "1.0.0"))]
    }
}

/// Adds the group to `registry`.
pub fn register<R: Register>(registry: R) -> R {
    registry.method::<Hello>()
}

#[cfg(test)]
mod tests {
    use am_remote::Catalog;

    #[test]
    fn everything_has_a_text() {
        assert_eq!(super::register(Catalog::new()).undocumented(), Vec::<String>::new());
    }
}
