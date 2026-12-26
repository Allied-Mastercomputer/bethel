//! The protocol a harness frontend speaks to its agent sessions: what a client sends ([`SessionInput`]), what a
//! session broadcasts to every attached client ([`SessionEvent`]), what the session list holds ([`SessionInfo`]),
//! and the one port a frontend reaches sessions through ([`SessionClient`]). The types are the protocol: serde
//! enums, `#[non_exhaustive]`, with [`PROTOCOL`] in the attach handshake, so a transport serialises them and no
//! second wire model exists. No IO, no terminal; [`fake`] is a scripted host for tests. With the `schema` and `ts`
//! features, every wire type also derives a JSON Schema (`schemars`) and a TypeScript declaration (`ts-rs`).

mod client;
mod event;
pub mod fake;
mod info;

pub use client::{Attachment, ClientError, SessionClient};
pub use event::{Change, CompactReason, DiffRow, Level, SessionEvent, SessionInput, Tokens, ToolOutcome, TurnOutcome};
pub use info::{CallId, QuestionId, SessionId, SessionInfo, SessionState};

/// The protocol version a client and a host compare when a client attaches.
pub const PROTOCOL: u32 = 1;
