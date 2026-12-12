//! The protocol parts of an MCP tool server over stdio, with no SDK and no application in them.
//!
//! An application keeps its tools as definitions (name, description, input schema) with an [`Effect`] each, and
//! runs the protocol with an MCP SDK. This crate gives it what sits around the SDK:
//!
//! - [`filter`]: the line filter in front of the SDK. It answers what an SDK would reject or answer differently: a
//!   line that is not JSON (`-32700`), a message that is not an object (`-32600`), a method the server does not offer
//!   (`-32601`), a `tools/call` of an unknown tool (`-32602`) or with arguments that are not an object (a tool error),
//!   and an `initialize` without `protocolVersion`, `capabilities` or `clientInfo` (filled in, so it is accepted).
//!   [`PROTOCOLS`] lists the protocol versions a server speaks.
//! - [`publish`]: a tool definition as clients see it, its schema cut to the portable subset ([`portable`]) and the
//!   MCP annotations of its effect added; [`seen_bytes`] measures what a model reads of it, for a byte budget.
//! - [`check`]: arguments checked against the full schema, each refusal a [`CheckError`] whose text the calling
//!   model reads.

mod check;
mod effect;
mod filter;
mod publish;

pub use check::{check, CheckError};
pub use effect::Effect;
pub use filter::{error_reply, filter, tool_error_reply, Line, PROTOCOLS};
pub use publish::{portable, publish, seen_bytes, tools_list_reply};
