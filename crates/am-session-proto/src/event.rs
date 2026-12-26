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
        /// The version of the session protocol the host speaks.
        protocol: u32,
        info: SessionInfo,
    },
    /// The session moved to another state.
    State { state: SessionState },
    /// A prompt a client sent, so every client sees it.
    Prompt {
        /// What the person wrote.
        text: String,
    },
    /// A piece of the agent's reply (markdown), appended to the reply in progress. A link whose address is
    /// `unit:<kind>/<key>` points at a unit of the session's workspace: both parts are percent-encoded, and
    /// `?workspace=<id>` follows when the unit is in another workspace or the session has none. A client opens the
    /// unit where it has a page for the kind, and shows the link's text alone where it has none or cannot read the
    /// address.
    Text {
        /// The piece to append.
        text: String,
    },
    /// A piece of the agent's thinking, appended.
    Thinking {
        /// The piece to append.
        text: String,
    },
    /// A tool call: the tool's name and the one argument worth showing (a path, a command, a pattern).
    ToolCall {
        call: CallId,
        /// The tool's name.
        name: String,
        /// The argument worth showing; empty when there is none.
        detail: String,
    },
    /// Output lines of a running tool, appended.
    ToolOutput {
        call: CallId,
        /// The lines to append.
        text: String,
    },
    /// A tool call ended; `text` is its result when it gave no output before.
    ToolDone {
        call: CallId,
        outcome: ToolOutcome,
        /// The result; empty when the output already told it.
        text: String,
    },
    /// A change to a file, as the caller computed it.
    Diff {
        call: Option<CallId>,
        /// The file that changed, as the host names it.
        path: String,
        lines: Vec<DiffRow>,
    },
    /// A tool call waits for a client to allow or deny it.
    Approval {
        call: CallId,
        /// The tool that wants to run.
        name: String,
        /// The argument worth showing.
        detail: String,
        /// Why it asks, when the host has more to say: what the call would do or cost.
        reason: Option<String>,
        /// Whether an allow may reach every later call of the tool in the session. False for a tool the host asks
        /// about each time: a client then offers to allow this call only.
        #[serde(default)]
        always: bool,
    },
    /// A client answered an approval.
    Approved {
        call: CallId,
        /// True when the call may run.
        allow: bool,
    },
    /// The agent asks the author; `options` may be empty (a free answer).
    Question {
        id: QuestionId,
        /// The question.
        text: String,
        /// The answers it offers; empty for a free answer.
        options: Vec<String>,
    },
    /// A client answered a question.
    Answered {
        id: QuestionId,
        /// The answer given.
        text: String,
    },
    /// The turn's usage so far, replacing the turn's earlier report.
    Usage {
        /// The model that runs the turn, when the host knows it.
        model: Option<String>,
        tokens: Tokens,
        /// The cost in millionths of the account's currency; none when the host has no price for the model.
        cost_micros: Option<u64>,
    },
    /// The host begins to shorten the earlier conversation, which is a model call of its own. `compacted` or
    /// `compact_failed` follows; neither does when it is stopped, and then the turn's end or the state `idle` ends it.
    Compacting { reason: CompactReason },
    /// The earlier conversation was not shortened: the model goes on with all of it. It can be asked for again.
    CompactFailed {
        /// Why it was to be shortened.
        reason: CompactReason,
        /// What went wrong, in a line for the person to read.
        error: String,
    },
    /// The earlier conversation was shortened to fit the model's context: from here on the model works from a summary
    /// of it. The events before stay in the history.
    Compacted {
        reason: CompactReason,
        /// The tokens the context held before, when known.
        before: Option<u64>,
        /// The summary (markdown) that stands for the earlier conversation, when the host has it.
        summary: Option<String>,
    },
    /// A line from the host that is not the agent's (a warning, a refusal).
    Notice {
        level: Level,
        /// The line to show.
        text: String,
    },
    /// The turn ended.
    TurnEnd { outcome: TurnOutcome },
}

/// Why a conversation is compacted.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum CompactReason {
    /// The person asked for it.
    Manual,
    /// The context ran full.
    Auto,
}

/// How a tool call ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum ToolOutcome {
    /// It ran and gave its result.
    Ok,
    /// It ran and failed, or could not run.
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
    /// The agent finished.
    Done,
    /// A client stopped it.
    Cancelled,
    /// It could not go on.
    Failed {
        /// Why, for the person to read.
        reason: String,
    },
}

/// How loud a notice is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[non_exhaustive]
pub enum Level {
    /// Worth knowing.
    Info,
    /// Something is not as it should be, and the session goes on.
    Warn,
    /// Something the person asked for did not happen.
    Fail,
}

/// Token counts; zero where the host reports nothing.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Tokens {
    /// Tokens sent that no cache held.
    pub input: u64,
    /// Tokens the model wrote, its thinking included.
    pub output: u64,
    /// Tokens sent that the provider's cache held.
    pub cache_read: u64,
    /// Tokens put into the provider's cache.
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
    /// A line that stayed, shown around the changes.
    Context,
    /// A line that is new.
    Added,
    /// A line that is gone.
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
    /// The line's number before the change.
    pub old: Option<u32>,
    /// The line's number after the change.
    pub new: Option<u32>,
    /// The line without its end.
    pub text: String,
}

impl DiffRow {
    #[must_use]
    pub fn new(change: Change, text: impl Into<String>) -> DiffRow {
        DiffRow { change, old: None, new: None, text: text.into() }
    }
}
