//! Driving a session: prompts (steered or queued), answers, approvals, cancel and retry, and the prompt queue.

use super::row::{Attachment, Delivery, QueueId};
use crate::error::{BUSY_OR_ELSEWHERE, DRIVEN_ELSEWHERE, LEFT_QUEUE, NOT_FOUND};
use crate::SESSIONS;
use am_remote::{Accepted, ErrorDoc, Group, Kind, Method, RequestId, Risk};
use am_session_proto::{CallId, QuestionId, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Sends the agent a prompt. An idle session starts a turn with it. During a turn, `when` decides: the prompt joins the
/// turn, or waits in the queue until it ends. The answer comes on `harness/session/follow`; this call returns as soon
/// as the host has taken the prompt. An attachment the host cannot read is refused with `request/invalid`.
#[derive(JsonSchema)]
pub struct Prompt;

/// The arguments of `harness/session/prompt`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionPromptParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// What the person wrote.
    pub text: String,
    pub when: Delivery,
    /// What goes along with the text; empty for none.
    pub attachments: Vec<Attachment>,
}

impl Method for Prompt {
    const NAME: &'static str = "harness/session/prompt";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionPromptParams;
    type Result = Accepted;
}

/// Answers a question the agent asked. The turn that waits for it goes on. An answer to a question that is no longer
/// open changes nothing.
#[derive(JsonSchema)]
pub struct Answer;

/// The arguments of `harness/session/answer`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionAnswerParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub question: QuestionId,
    /// The answer: one of the options as it was offered, or free text. An empty text skips the question: the agent goes on
    /// without an answer.
    pub text: String,
}

impl Method for Answer {
    const NAME: &'static str = "harness/session/answer";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionAnswerParams;
    type Result = Accepted;
}

/// Allows or denies a tool call that waits for approval. The turn goes on with the result, or with the denial for the
/// agent to read.
#[derive(JsonSchema)]
pub struct Approve;

/// The arguments of `harness/session/approve`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionApproveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub call: CallId,
    /// True to run the call, false to deny it.
    pub allow: bool,
    /// How far an allow reaches; ignored on a deny.
    pub scope: ApprovalScope,
}

/// How far an approval reaches: this call only, or every later call of the same tool in the session. A call whose
/// `approval` event says `always: false` is allowed alone either way.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum ApprovalScope {
    /// This call only.
    Once,
    /// Every later call of the same tool in the session too.
    Always,
}

impl Method for Approve {
    const NAME: &'static str = "harness/session/approve";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionApproveParams;
    type Result = Accepted;
}

/// Stops the turn in flight. What the agent had said and the calls that had ended stay in the session; what it had not
/// finished is lost. Nothing happens in a session that is idle.
#[derive(JsonSchema)]
pub struct Cancel;

/// The arguments of `harness/session/cancel`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionCancelParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Cancel {
    const NAME: &'static str = "harness/session/cancel";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionCancelParams;
    type Result = Accepted;
}

/// Runs the last prompt again after a turn that failed or was cancelled. Refused with `request/invalid` when the last
/// turn ended well or there was none.
#[derive(JsonSchema)]
pub struct Retry;

/// The arguments of `harness/session/retry`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRetryParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Retry {
    const NAME: &'static str = "harness/session/retry";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, BUSY_OR_ELSEWHERE];
    type Params = SessionRetryParams;
    type Result = Accepted;
}

/// Compacts the conversation of an idle session: the model writes a summary that stands for the earlier part from then on,
/// and the history stays as it is. It answers at once; the stream tells the rest: `compacting`, then `compacted` or
/// `compact_failed`, or a notice when there was nothing to compact, and in the end the state `idle`.
#[derive(JsonSchema)]
pub struct Compact;

/// The arguments of `harness/session/compact`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionCompactParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Compact {
    const NAME: &'static str = "harness/session/compact";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, BUSY_OR_ELSEWHERE];
    type Params = SessionCompactParams;
    type Result = Accepted;
}

/// Changes the text of a queued prompt that has not reached the agent yet.
#[derive(JsonSchema)]
pub struct QueueEdit;

/// The arguments of `harness/session/queue-edit`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueEditParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
    /// The new text of the prompt.
    pub text: String,
}

impl Method for QueueEdit {
    const NAME: &'static str = "harness/session/queue-edit";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE, LEFT_QUEUE];
    type Params = SessionQueueEditParams;
    type Result = Accepted;
}

/// Takes a prompt out of the queue before it reaches the agent.
#[derive(JsonSchema)]
pub struct QueueRemove;

/// The arguments of `harness/session/queue-remove`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueRemoveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
}

impl Method for QueueRemove {
    const NAME: &'static str = "harness/session/queue-remove";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE, LEFT_QUEUE];
    type Params = SessionQueueRemoveParams;
    type Result = Accepted;
}

/// Sends a queued prompt now instead of after the turn: it joins the turn in flight, or starts one in an idle session.
#[derive(JsonSchema)]
pub struct QueueSend;

/// The arguments of `harness/session/queue-send`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueSendParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
}

impl Method for QueueSend {
    const NAME: &'static str = "harness/session/queue-send";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE, LEFT_QUEUE];
    type Params = SessionQueueSendParams;
    type Result = Accepted;
}

/// Moves a queued prompt before another one, or to the end of the queue without `before`.
#[derive(JsonSchema)]
pub struct QueueMove;

/// The arguments of `harness/session/queue-move`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueMoveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    /// The prompt to move.
    pub id: QueueId,
    /// The prompt it goes before; the end of the queue without one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub before: Option<QueueId>,
}

impl Method for QueueMove {
    const NAME: &'static str = "harness/session/queue-move";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE, LEFT_QUEUE];
    type Params = SessionQueueMoveParams;
    type Result = Accepted;
}
