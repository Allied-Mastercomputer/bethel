//! The error a call or a stream ends with, in the one shape every client reads.

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{borrow::Cow, fmt};

/// A stable error name that clients match on: `<namespace>/<name>`, or one word for an error of no namespace. The
/// generic codes of the wire are associated constants; an application defines its own.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct ErrorCode(Cow<'static, str>);

impl ErrorCode {
    /// The request is not valid JSON, or its arguments do not fit the method.
    pub const REQUEST_INVALID: ErrorCode = ErrorCode::from_static("request/invalid");
    /// No method or stream has the name the client asked for.
    pub const METHOD_UNKNOWN: ErrorCode = ErrorCode::from_static("method/unknown");
    /// The method or stream is part of the API, but this host does not serve it yet.
    pub const METHOD_UNAVAILABLE: ErrorCode = ErrorCode::from_static("method/unavailable");
    /// The client and the host speak different versions of the protocol.
    pub const PROTOCOL_MISMATCH: ErrorCode = ErrorCode::from_static("protocol/mismatch");
    /// The host failed in a way the client cannot fix.
    pub const INTERNAL: ErrorCode = ErrorCode::from_static("internal");

    /// The code named `code`.
    #[must_use]
    pub const fn from_static(code: &'static str) -> ErrorCode {
        ErrorCode(Cow::Borrowed(code))
    }

    /// The code as it goes on the wire.
    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for ErrorCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// An error on the wire: a stable code, an English message for people and, when the code defines them, details for
/// the client (both revisions of a conflicting write, say).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, thiserror::Error)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[error("{code}: {message}")]
pub struct WireError {
    pub code: ErrorCode,
    pub message: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[cfg_attr(feature = "ts", ts(optional, type = "unknown"))]
    pub details: Option<Value>,
}

impl WireError {
    /// An error with no details.
    #[must_use]
    pub fn new(code: ErrorCode, message: impl Into<String>) -> WireError {
        WireError { code, message: message.into(), details: None }
    }

    /// The same error carrying `details`.
    #[must_use]
    pub fn with_details(mut self, details: Value) -> WireError {
        self.details = Some(details);
        self
    }
}
