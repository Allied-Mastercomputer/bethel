//! The error codes the session methods add to the wire's own (`am_remote::ErrorCode`).
//!
//! | Code | When |
//! |---|---|
//! | `session/not-found` | no session has the id |
//! | `session/busy` | the session runs a turn, and the command needs it idle (revert) |
//! | `queue/not-found` | the session's queue holds no prompt with the id (it reached the agent already) |

use am_remote::{ErrorCode, ErrorDoc, WireError};

/// Every error code of the session methods.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum SessionErrorCode {
    SessionNotFound,
    SessionBusy,
    QueueNotFound,
}

impl SessionErrorCode {
    /// Every code, in the order of the table.
    pub const ALL: [SessionErrorCode; 3] =
        [SessionErrorCode::SessionNotFound, SessionErrorCode::SessionBusy, SessionErrorCode::QueueNotFound];

    /// The code as it goes on the wire.
    #[must_use]
    pub const fn code(self) -> ErrorCode {
        match self {
            SessionErrorCode::SessionNotFound => ErrorCode::from_static("session/not-found"),
            SessionErrorCode::SessionBusy => ErrorCode::from_static("session/busy"),
            SessionErrorCode::QueueNotFound => ErrorCode::from_static("queue/not-found"),
        }
    }

    /// An error of this code with `message`.
    #[must_use]
    pub fn error(self, message: impl Into<String>) -> WireError {
        WireError::new(self.code(), message)
    }
}

pub(crate) const NOT_FOUND: ErrorDoc = ErrorDoc::new(SessionErrorCode::SessionNotFound.code(), "no session has the id");
pub(crate) const DRIVEN_ELSEWHERE: ErrorDoc = ErrorDoc::new(
    SessionErrorCode::SessionBusy.code(),
    "another process on the host's machine drives the session, or the session has ended",
);
pub(crate) const BUSY_OR_ELSEWHERE: ErrorDoc = ErrorDoc::new(
    SessionErrorCode::SessionBusy.code(),
    "the session runs a turn, another process drives it, or it has ended",
);
pub(crate) const LEFT_QUEUE: ErrorDoc = ErrorDoc::new(
    SessionErrorCode::QueueNotFound.code(),
    "the queue holds no prompt with the id: it reached the agent, or was taken out",
);
