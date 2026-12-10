//! Driving a session: prompts (steered or queued), answers, approvals, cancel and retry, and the prompt queue.

use super::row::{Attachment, Delivery, QueueId};
use am_remote::{Accepted, Kind, Method, RequestId, Risk};
use am_session_proto::{CallId, QuestionId, SessionId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// `session/prompt`: a prompt for the agent; it starts a turn, or joins or waits for the one in flight.
pub struct Prompt;

/// The arguments of `session/prompt`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionPromptParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub text: String,
    pub when: Delivery,
    pub attachments: Vec<Attachment>,
}

impl Method for Prompt {
    const NAME: &'static str = "session/prompt";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    type Params = SessionPromptParams;
    type Result = Accepted;
}

/// `session/answer`: the answer to a question the agent asked.
pub struct Answer;

/// The arguments of `session/answer`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionAnswerParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub question: QuestionId,
    pub text: String,
}

impl Method for Answer {
    const NAME: &'static str = "session/answer";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionAnswerParams;
    type Result = Accepted;
}

/// `session/approve`: allow or deny a tool call that waits for approval.
pub struct Approve;

/// The arguments of `session/approve`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionApproveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub call: CallId,
    pub allow: bool,
    /// How far an allow reaches; ignored on a deny.
    pub scope: ApprovalScope,
}

/// How far an approval reaches: this call only, or every later call of the same tool in the session.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
pub enum ApprovalScope {
    Once,
    Always,
}

impl Method for Approve {
    const NAME: &'static str = "session/approve";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionApproveParams;
    type Result = Accepted;
}

/// `session/cancel`: stop the turn in flight; what it had not finished is lost.
pub struct Cancel;

/// The arguments of `session/cancel`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionCancelParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Cancel {
    const NAME: &'static str = "session/cancel";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    type Params = SessionCancelParams;
    type Result = Accepted;
}

/// `session/retry`: run the last prompt again after a failed or cancelled turn.
pub struct Retry;

/// The arguments of `session/retry`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionRetryParams {
    pub request_id: RequestId,
    pub session: SessionId,
}

impl Method for Retry {
    const NAME: &'static str = "session/retry";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    type Params = SessionRetryParams;
    type Result = Accepted;
}

/// `session/queue-edit`: new text for a queued prompt that has not reached the agent yet.
pub struct QueueEdit;

/// The arguments of `session/queue-edit`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueEditParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
    pub text: String,
}

impl Method for QueueEdit {
    const NAME: &'static str = "session/queue-edit";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionQueueEditParams;
    type Result = Accepted;
}

/// `session/queue-remove`: take a queued prompt out of the queue before it reaches the agent.
pub struct QueueRemove;

/// The arguments of `session/queue-remove`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueRemoveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
}

impl Method for QueueRemove {
    const NAME: &'static str = "session/queue-remove";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionQueueRemoveParams;
    type Result = Accepted;
}

/// `session/queue-send`: take a queued prompt out of the queue and steer the turn in flight with it now (an idle
/// session starts a turn with it).
pub struct QueueSend;

/// The arguments of `session/queue-send`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueSendParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
}

impl Method for QueueSend {
    const NAME: &'static str = "session/queue-send";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionQueueSendParams;
    type Result = Accepted;
}

/// `session/queue-move`: move a queued prompt before another one, or to the end of the queue without `before`.
pub struct QueueMove;

/// The arguments of `session/queue-move`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionQueueMoveParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub id: QueueId,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub before: Option<QueueId>,
}

impl Method for QueueMove {
    const NAME: &'static str = "session/queue-move";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionQueueMoveParams;
    type Result = Accepted;
}
