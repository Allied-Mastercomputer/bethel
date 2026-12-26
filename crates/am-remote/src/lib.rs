//! The wire of a harness API, with no transport: the envelope of a unary call ([`Request`], [`Reply`]), the error
//! every call and stream may end with ([`WireError`]), the frames of the stream multiplexer ([`Up`], [`Down`]),
//! one type per method and per stream ([`Method`], [`Stream`]) with their examples ([`Examples`], [`Scripts`]),
//! and the [`Catalog`] that lists them and derives the published documents: the `OpenAPI` document of the unary
//! methods, the JSON Schemas, the fixtures and a page to read them in. [`host`] dispatches calls and streams by name
//! to the application's handlers. [`common`] holds the types every group shares (request ids, moments, paging). With
//! the `ts` feature, `ts` writes the TypeScript bindings and `dart` the Dart ones too, and `published` keeps the generated
//! files current.
//!
//! Each method carries its documentation: its text, its [`Group`] with the owner and the place of the code, and its
//! errors ([`ErrorDoc`]). A group every harness mounts is shared, and its names start with `harness/`; the other
//! groups are the harness's own. The application names its methods and types; this crate names none.

mod catalog;
pub mod common;
#[cfg(feature = "ts")]
pub mod dart;
mod doc;
mod envelope;
mod error;
mod example;
pub mod host;
mod method;
mod mux;
mod page;
#[cfg(feature = "ts")]
pub mod published;
#[cfg(feature = "ts")]
pub mod ts;

pub use catalog::{ApiInfo, Catalog, FixtureError, JsonSchemas, MethodInfo, StreamInfo};
pub use common::{Accepted, Cursor, Page, PageRequest, RequestId, Timestamp};
pub use doc::{ErrorDoc, Group, Owner, Place, Text, SHARED, WIRE_ERRORS};
pub use envelope::{Outcome, Reply, Request, RpcId};
pub use error::{ErrorCode, WireError};
pub use example::{Ending, Example, Examples, MethodFixture, Script, Scripts, Sequenced, StreamFixture};
pub use method::{Kind, Method, NoUplink, Risk, Stream, Wire};
pub use mux::{Down, Seq, StreamId, Up};

/// The version of this wire, which a client and a host compare in their handshake.
pub const PROTOCOL: u32 = 2;
