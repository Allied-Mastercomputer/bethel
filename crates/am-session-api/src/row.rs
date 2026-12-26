//! The shared shapes of the namespace: a session as the list shows it, its settings, what waits on the author, and
//! the prompts that wait for the turn in flight.

use crate::workspace::{WorkRef, WorkspaceId};
use am_remote::Seq;
use am_session_proto::{SessionId, SessionInfo, Tokens};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/** A session as the session list shows it: the protocol's info plus what the host keeps about it. */
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRow {
    pub info: SessionInfo,
    /// The workspace the session works in; none for a session over every workspace of the host.
    pub workspace: Option<WorkspaceId>,
    /// Kept at the top of the list.
    pub pinned: bool,
    /// Put away by the person: only a list that asks for the archived sessions has it.
    pub archived: bool,
    /// The session this one was forked from; none for one that was opened new.
    pub forked: Option<SessionOrigin>,
    /// When the session last changed (RFC 3339).
    pub updated: String,
    /// What the session waits for from the author, if anything.
    pub waiting: Option<Waiting>,
    /// A turn ended since the author last saw the session (`session/mark`).
    pub unread: bool,
    pub settings: SessionSettings,
    pub usage: UsageTotals,
}

/// Where a fork comes from. The session may be gone since.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionOrigin {
    pub session: SessionId,
    /// The last event the fork took over.
    pub at: Seq,
}

/// What a session waits for from the author.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum Waiting {
    /// A tool call waits to be allowed or denied.
    Approval,
    /// The agent asked something and waits for the answer.
    Question,
}

/// The model, thinking effort and mode a session runs with; none means the host's default.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionSettings {
    /// The model, by its name in `harness/session/choices`.
    pub model: Option<String>,
    pub effort: Option<Effort>,
    pub mode: Option<Mode>,
}

/// How much the model thinks before it answers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum Effort {
    /// The least thinking, the fastest answer.
    Low,
    /// Between the two.
    Medium,
    /// The most thinking.
    High,
}

/// How far the agent goes on its own: `ask` asks before every write, `plan` only proposes, `auto` writes within the
/// approval policy.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum Mode {
    /// Asks before every write.
    Ask,
    /// Reads and proposes; writes nothing.
    Plan,
    /// Writes without asking where the host's policy allows it, and asks for the rest.
    Auto,
}

/// Tokens and cost added up over turns.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct UsageTotals {
    pub tokens: Tokens,
    /// The cost in millionths of the account's currency, when the host prices the model.
    pub cost_micros: Option<u64>,
}

/// When a prompt sent during a turn reaches the agent: `steer` joins the turn in flight, `queue` waits for it to end.
/// An idle session starts a turn either way.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum Delivery {
    /// Join the turn in flight.
    Steer,
    /// Wait until the turn ends.
    Queue,
}

/// Something sent along with a prompt.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Attachment {
    /// A unit of a workspace (a document, a part of one, a note), read by the host.
    Unit { unit: WorkRef },
    /// An image, base64-encoded; the host refuses one over its size limit with `request/invalid`.
    Image {
        /// The kind of image, such as `image/png`.
        media_type: String,
        /// The image's bytes in base64.
        data: String,
    },
}

/// A queued prompt's place in its session's queue.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct QueueId(pub u32);

/// A prompt that waits for the turn in flight to end.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct QueuedPrompt {
    pub id: QueueId,
    /// What the person wrote.
    pub text: String,
    pub attachments: Vec<Attachment>,
}
