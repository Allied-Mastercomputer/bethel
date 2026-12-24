//! The error codes the model settings methods add to the wire's own (`am_remote::ErrorCode`).
//!
//! | Code | When |
//! |---|---|
//! | `runner/not-found` | no layer defines the runner |
//! | `profile/not-found` | no layer defines the profile |
//! | `settings/stale` | the file changed since the client read it |
//! | `settings/refused` | the change is not allowed, or would leave settings that cannot be used |

use am_remote::{ErrorCode, ErrorDoc, WireError};

/// Every error code of the model settings methods.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ModelErrorCode {
    RunnerNotFound,
    ProfileNotFound,
    SettingsStale,
    SettingsRefused,
}

impl ModelErrorCode {
    /// Every code, in the order of the table.
    pub const ALL: [ModelErrorCode; 4] = [
        ModelErrorCode::RunnerNotFound,
        ModelErrorCode::ProfileNotFound,
        ModelErrorCode::SettingsStale,
        ModelErrorCode::SettingsRefused,
    ];

    /// The code as it goes on the wire.
    #[must_use]
    pub const fn code(self) -> ErrorCode {
        match self {
            ModelErrorCode::RunnerNotFound => ErrorCode::from_static("runner/not-found"),
            ModelErrorCode::ProfileNotFound => ErrorCode::from_static("profile/not-found"),
            ModelErrorCode::SettingsStale => ErrorCode::from_static("settings/stale"),
            ModelErrorCode::SettingsRefused => ErrorCode::from_static("settings/refused"),
        }
    }

    /// An error of this code with `message`.
    #[must_use]
    pub fn error(self, message: impl Into<String>) -> WireError {
        WireError::new(self.code(), message)
    }
}

pub(crate) const NO_RUNNER: ErrorDoc =
    ErrorDoc::new(ModelErrorCode::RunnerNotFound.code(), "no layer defines a runner of that name");
pub(crate) const NO_PROFILE: ErrorDoc =
    ErrorDoc::new(ModelErrorCode::ProfileNotFound.code(), "no layer defines a profile of that name");
pub(crate) const UNREADABLE: ErrorDoc = ErrorDoc::new(
    ModelErrorCode::SettingsRefused.code(),
    "a settings file cannot be read; the message names the file and what is wrong in it",
);
pub(crate) const STALE: ErrorDoc = ErrorDoc::new(
    ModelErrorCode::SettingsStale.code(),
    "the file changed since the revision the client sent; read again and repeat the change",
);
pub(crate) const REFUSED: ErrorDoc = ErrorDoc::new(
    ModelErrorCode::SettingsRefused.code(),
    "the layer cannot be written, does not hold what the change removes, or the setting is changed in the file only; or \
     the change would leave a profile that cannot run. Nothing was written, and the message says what is wrong",
);
