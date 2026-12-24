//! Names of sessions, tool calls and questions, and what the session list says of a session.

use serde::{Deserialize, Serialize};
use std::fmt;

/// A session's name, unique within its host.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct SessionId(pub String);

impl fmt::Display for SessionId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// One tool call within a session.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct CallId(pub u64);

/// One question the agent asked within a session.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct QuestionId(pub u64);

/// Where a session is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum SessionState {
    /// Waiting for a prompt.
    Idle,
    /// A turn is running.
    Running,
    /// A turn waits for a client: an approval or an answer.
    Waiting,
    /// Closed; it takes no more input.
    Ended,
}

/// A session as the session list shows it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[non_exhaustive]
pub struct SessionInfo {
    pub id: SessionId,
    /// The title the lists show.
    pub title: String,
    pub state: SessionState,
    /// The model the session talks to, when the host knows it.
    pub model: Option<String>,
}

impl SessionInfo {
    /// An idle session with no model named.
    #[must_use]
    pub fn new(id: SessionId, title: impl Into<String>) -> SessionInfo {
        SessionInfo { id, title: title.into(), state: SessionState::Idle, model: None }
    }

    /// The same session talking to `model`.
    #[must_use]
    pub fn with_model(mut self, model: impl Into<String>) -> SessionInfo {
        self.model = Some(model.into());
        self
    }
}
