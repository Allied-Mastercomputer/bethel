//! The wire of a harness API, with no transport: the envelope of a unary call ([`Request`], [`Reply`]), the error
//! every call and stream may end with ([`WireError`]), the frames of the stream multiplexer ([`Up`], [`Down`]),
//! one type per method and per stream ([`Method`], [`Stream`]) with their examples ([`Examples`], [`Scripts`]),
//! and the [`Catalog`] that lists them and derives the published documents: the `OpenAPI` document of the unary
//! methods, the JSON Schemas and the fixtures. With the `ts` feature, [`ts`] writes the TypeScript bindings too.
//! [`host`] dispatches calls and streams by name to the application's handlers. [`common`] holds the types every namespace shares (request ids, moments, paging). The application names its
//! methods and types; this crate names none.

mod catalog;
pub mod common;
mod envelope;
mod error;
mod example;
pub mod host;
mod method;
mod mux;
#[cfg(feature = "ts")]
pub mod ts;

pub use catalog::{ApiInfo, Catalog, FixtureError, JsonSchemas, MethodInfo, StreamInfo};
pub use common::{Accepted, Cursor, Page, PageRequest, RequestId, Timestamp};
pub use envelope::{Outcome, Reply, Request, RpcId};
pub use error::{ErrorCode, WireError};
pub use example::{Ending, Example, Examples, MethodFixture, Script, Scripts, Sequenced, StreamFixture};
pub use method::{Kind, Method, NoUplink, Risk, Stream, Wire};
pub use mux::{Down, Seq, StreamId, Up};

/// The version of this wire, which a client and a host compare in their handshake.
pub const PROTOCOL: u32 = 1;
