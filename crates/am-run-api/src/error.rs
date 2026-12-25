//! The error codes the run methods add to the wire's own (`am_remote::ErrorCode`).
//!
//! | Code | When |
//! |---|---|
//! | `run/not-found` | the workspace has no run of that id |
//! | `run/over` | the run is over, and cannot be stopped or go on |
//! | `run/waiting` | the run waits for an answer: answer or reject its question instead |
//! | `run/busy` | the run works already, or another process holds it |
//! | `run/refused` | the harness does not allow it now; the message says why |

use am_remote::{ErrorCode, ErrorDoc, WireError};

/// Every error code of the run methods.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum RunErrorCode {
    NotFound,
    Over,
    Waiting,
    Busy,
    Refused,
}

impl RunErrorCode {
    /// Every code, in the order of the table.
    pub const ALL: [RunErrorCode; 5] =
        [RunErrorCode::NotFound, RunErrorCode::Over, RunErrorCode::Waiting, RunErrorCode::Busy, RunErrorCode::Refused];

    /// The code as it goes on the wire.
    #[must_use]
    pub const fn code(self) -> ErrorCode {
        match self {
            RunErrorCode::NotFound => ErrorCode::from_static("run/not-found"),
            RunErrorCode::Over => ErrorCode::from_static("run/over"),
            RunErrorCode::Waiting => ErrorCode::from_static("run/waiting"),
            RunErrorCode::Busy => ErrorCode::from_static("run/busy"),
            RunErrorCode::Refused => ErrorCode::from_static("run/refused"),
        }
    }

    /// An error of this code with `message`.
    #[must_use]
    pub fn error(self, message: impl Into<String>) -> WireError {
        WireError::new(self.code(), message)
    }
}

pub(crate) const NOT_FOUND: ErrorDoc =
    ErrorDoc::new(RunErrorCode::NotFound.code(), "the workspace has no run of that id");
pub(crate) const OVER: ErrorDoc =
    ErrorDoc::new(RunErrorCode::Over.code(), "the run is over, and cannot be stopped or go on");
pub(crate) const WAITING: ErrorDoc =
    ErrorDoc::new(RunErrorCode::Waiting.code(), "the run waits for an answer: answer or reject its question instead");
pub(crate) const BUSY: ErrorDoc =
    ErrorDoc::new(RunErrorCode::Busy.code(), "the run works already, or another process holds it");
pub(crate) const REFUSED: ErrorDoc =
    ErrorDoc::new(RunErrorCode::Refused.code(), "the harness does not allow it now; the message says why");
