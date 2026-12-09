//! What a client sends a session and what a session tells its clients.

use crate::{CallId, QuestionId, SessionInfo, SessionState};
use serde::{Deserialize, Serialize};

/// What a client sends a session. Whoever holds a sender can drive the session; the first answer to an approval or
/// a question wins.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
#[non_exhaustive]
pub enum SessionInput {
    /// A prompt for the agent.
    Prompt { text: String },
    /// The answer to a question the agent asked.
    Answer { question: QuestionId, text: String },
    /// Allow or deny a tool call that waits for approval.
    Approve { call: CallId, allow: bool },
    /// Stop the turn in flight.
    Cancel,
}

/// What a session broadcasts to every attached client, in order. A client attaching late first gets
/// [`SessionEvent::Attached`], then the events so far.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
#[non_exhaustive]
pub enum SessionEvent {
    /// The handshake: the host's protocol version and the session.
    Attached {
        protocol: u32,
        info: SessionInfo,
    },
    State {
        state: SessionState,
    },
    /// A prompt a client sent, so every client sees it.
    Prompt {
        text: String,
    },
    /// A piece of the agent's reply (markdown), appended to the reply in progress.
    Text {
        text: String,
    },
    /// A piece of the agent's thinking, appended.
    Thinking {
        text: String,
    },
    /// A tool call: the tool's name and the one argument worth showing (a path, a command, a pattern).
    ToolCall {
        call: CallId,
        name: String,
        detail: String,
    },
    /// Output lines of a running tool, appended.
    ToolOutput {
        call: CallId,
        text: String,
    },
    /// A tool call ended; `text` is its result when it gave no output before.
    ToolDone {
        call: CallId,
        outcome: ToolOutcome,
        text: String,
    },
    /// A change to a file, as the caller computed it.
    Diff {
        call: Option<CallId>,
        path: String,
        lines: Vec<DiffRow>,
    },
    /// A tool call waits for a client to allow or deny it.
    Approval {
        call: CallId,
        name: String,
        detail: String,
        reason: Option<String>,
    },
    /// A client answered an approval.
    Approved {
        call: CallId,
        allow: bool,
    },
    /// The agent asks the author; `options` may be empty (a free answer).
    Question {
        id: QuestionId,
        text: String,
        options: Vec<String>,
    },
    /// A client answered a question.
    Answered {
        id: QuestionId,
        text: String,
    },
    /// The turn's usage so far, replacing the turn's earlier report.
    Usage {
        model: Option<String>,
        tokens: Tokens,
        cost_micros: Option<u64>,
    },
    /// A line from the host that is not the agent's (a warning, a refusal).
    Notice {
        level: Level,
        text: String,
    },
    /// The turn ended.
    TurnEnd {
        outcome: TurnOutcome,
    },
}

/// How a tool call ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum ToolOutcome {
    Ok,
    Failed,
    /// A client said no.
    Denied,
}

/// How a turn ended.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "outcome", rename_all = "snake_case")]
#[non_exhaustive]
pub enum TurnOutcome {
    Done,
    Cancelled,
    Failed { reason: String },
}

/// How loud a notice is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum Level {
    Info,
    Warn,
    Fail,
}

/// Token counts; zero where the host reports nothing.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Tokens {
    pub input: u64,
    pub output: u64,
    pub cache_read: u64,
    pub cache_write: u64,
}

impl Tokens {
    /// Every token counted.
    #[must_use]
    pub const fn total(&self) -> u64 {
        self.input + self.output + self.cache_read + self.cache_write
    }

    /// Both counts added.
    #[must_use]
    pub const fn plus(self, o: Tokens) -> Tokens {
        Tokens {
            input: self.input + o.input,
            output: self.output + o.output,
            cache_read: self.cache_read + o.cache_read,
            cache_write: self.cache_write + o.cache_write,
        }
    }
}

/// What a diff row is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum Change {
    Context,
    Added,
    Removed,
    /// A hunk header or a caption between hunks.
    Hunk,
}

/// One row of a diff; the numbers are the old and new line numbers when known.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct DiffRow {
    pub change: Change,
    pub old: Option<u32>,
    pub new: Option<u32>,
    pub text: String,
}

impl DiffRow {
    #[must_use]
    pub fn new(change: Change, text: impl Into<String>) -> DiffRow {
        DiffRow { change, old: None, new: None, text: text.into() }
    }
}
