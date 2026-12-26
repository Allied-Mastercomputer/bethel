//! The contract of the methods about the host itself, the daemon every client of a machine connects to:
//! `harness/system/hello`, the handshake, and `harness/system/logs`, what the daemon wrote down. A harness adds the
//! handshake to its method table with [`register`] and answers with its own name and version; it adds its logs, named with
//! [`LogKind`], with [`register_logs`].

mod logs;

use am_remote::{ts::Register, ErrorDoc, Example, Examples, Group, Kind, Method, Owner, Place, PROTOCOL};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

pub use logs::{FollowLog, LogItem, LogKind, LogParams, PlainLog, LOG_ITEM_BYTES, LOG_LINE_BYTES, LOG_MOST, LOG_USUAL};

/// The group of the methods about the host.
pub const SYSTEM: Group = Group {
    title: "System",
    about:
        "The host itself, the daemon every client of a machine connects to: who answers, which version of the wire it \
            speaks, and what it wrote down.",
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

/// Adds the handshake to `registry`.
pub fn register<R: Register>(registry: R) -> R {
    registry.method::<Hello>()
}

/// Adds the stream of the logs `L` of the harness to `registry`.
pub fn register_logs<L: LogKind, R: Register>(registry: R) -> R {
    registry.stream::<FollowLog<L>>()
}
