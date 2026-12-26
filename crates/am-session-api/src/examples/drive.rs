//! The fixtures of driving a session.

use super::{accepted, busy, drafting, not_found, queued, request, sample, unknown_session};
use crate::{
    Answer, ApprovalScope, Approve, Attachment, Cancel, Compact, Delivery, Prompt, QueueEdit, QueueId, QueueMove,
    QueueRemove, QueueSend, Retry, SessionAnswerParams, SessionApproveParams, SessionCancelParams,
    SessionCompactParams, SessionErrorCode, SessionPromptParams, SessionQueueEditParams, SessionQueueMoveParams,
    SessionQueueRemoveParams, SessionQueueSendParams, SessionRetryParams, WorkRef,
};
use am_remote::{Accepted, Example, Examples};
use am_session_proto::{CallId, QuestionId, SessionId};

impl Examples for Prompt {
    fn examples() -> Vec<Example<SessionPromptParams, Accepted>> {
        let params = |session, when, attachments| SessionPromptParams {
            request_id: request("r-prompt"),
            session,
            text: "Make the start of section 12 tighter.".into(),
            when,
            attachments,
        };
        let section = Attachment::Unit {
            unit: WorkRef {
                kind: "section".into(),
                workspace: sample(),
                key: "12".into(),
                label: "12. Local setup".into(),
            },
        };
        vec![
            Example::ok("steer", params(drafting().id, Delivery::Steer, Vec::new()), accepted("r-prompt")),
            Example::ok("queue", params(drafting().id, Delivery::Queue, Vec::new()), accepted("r-prompt")),
            Example::ok(
                "with-a-section",
                params(SessionId("s1".into()), Delivery::Steer, vec![section]),
                accepted("r-prompt"),
            ),
            Example::error("unknown-session", params(unknown_session(), Delivery::Steer, Vec::new()), not_found()),
        ]
    }
}

impl Examples for Answer {
    fn examples() -> Vec<Example<SessionAnswerParams, Accepted>> {
        let params = SessionAnswerParams {
            request_id: request("r-answer"),
            session: drafting().id,
            question: QuestionId(4),
            text: "Leave it out".into(),
        };
        vec![Example::ok("accepted", params, accepted("r-answer"))]
    }
}

impl Examples for Approve {
    fn examples() -> Vec<Example<SessionApproveParams, Accepted>> {
        let params = |allow, scope| SessionApproveParams {
            request_id: request("r-approve"),
            session: drafting().id,
            call: CallId(2),
            allow,
            scope,
        };
        vec![
            Example::ok("allowed", params(true, ApprovalScope::Once), accepted("r-approve")),
            Example::ok("always", params(true, ApprovalScope::Always), accepted("r-approve")),
            Example::ok("denied", params(false, ApprovalScope::Once), accepted("r-approve")),
        ]
    }
}

impl Examples for Cancel {
    fn examples() -> Vec<Example<SessionCancelParams, Accepted>> {
        let params = SessionCancelParams { request_id: request("r-cancel"), session: drafting().id };
        vec![Example::ok("cancelled", params, accepted("r-cancel"))]
    }
}

impl Examples for Retry {
    fn examples() -> Vec<Example<SessionRetryParams, Accepted>> {
        let params = |session| SessionRetryParams { request_id: request("r-retry"), session };
        vec![
            Example::ok("retried", params(SessionId("s1".into())), accepted("r-retry")),
            Example::error("unknown-session", params(unknown_session()), not_found()),
        ]
    }
}

impl Examples for Compact {
    fn examples() -> Vec<Example<SessionCompactParams, Accepted>> {
        let params = |session| SessionCompactParams { request_id: request("r-compact"), session };
        vec![
            Example::ok("started", params(SessionId("s1".into())), accepted("r-compact")),
            Example::error("busy", params(drafting().id), busy()),
        ]
    }
}

impl Examples for QueueEdit {
    fn examples() -> Vec<Example<SessionQueueEditParams, Accepted>> {
        let params = |id| SessionQueueEditParams {
            request_id: request("r-queue-edit"),
            session: drafting().id,
            id,
            text: "Then tighten the start of section 13 too.".into(),
        };
        vec![
            Example::ok("edited", params(queued().id), accepted("r-queue-edit")),
            Example::error(
                "gone",
                params(QueueId(9)),
                SessionErrorCode::QueueNotFound.error("no queued prompt 9 in s2"),
            ),
        ]
    }
}

impl Examples for QueueRemove {
    fn examples() -> Vec<Example<SessionQueueRemoveParams, Accepted>> {
        let params =
            SessionQueueRemoveParams { request_id: request("r-queue-remove"), session: drafting().id, id: queued().id };
        vec![Example::ok("removed", params, accepted("r-queue-remove"))]
    }
}

impl Examples for QueueSend {
    fn examples() -> Vec<Example<SessionQueueSendParams, Accepted>> {
        let params = |id| SessionQueueSendParams { request_id: request("r-queue-send"), session: drafting().id, id };
        vec![
            Example::ok("sent", params(queued().id), accepted("r-queue-send")),
            Example::error(
                "gone",
                params(QueueId(9)),
                SessionErrorCode::QueueNotFound.error("no queued prompt 9 in s2"),
            ),
        ]
    }
}

impl Examples for QueueMove {
    fn examples() -> Vec<Example<SessionQueueMoveParams, Accepted>> {
        let params = |before| SessionQueueMoveParams {
            request_id: request("r-queue-move"),
            session: drafting().id,
            id: queued().id,
            before,
        };
        vec![
            Example::ok("before-another", params(Some(QueueId(2))), accepted("r-queue-move")),
            Example::ok("to-the-end", params(None), accepted("r-queue-move")),
        ]
    }
}
