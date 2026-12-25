//! The error codes the settings methods add to the wire's own (`am_remote::ErrorCode`).
//!
//! | Code | When |
//! |---|---|
//! | `settings/stale` | the file changed since the client read it |
//! | `settings/refused` | a file cannot be read, the change is not allowed, or the harness could not use the settings after it |

use am_remote::{ErrorCode, ErrorDoc, WireError};

/// Every error code of the settings methods.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum SettingsErrorCode {
    Stale,
    Refused,
}

impl SettingsErrorCode {
    /// Every code, in the order of the table.
    pub const ALL: [SettingsErrorCode; 2] = [SettingsErrorCode::Stale, SettingsErrorCode::Refused];

    /// The code as it goes on the wire.
    #[must_use]
    pub const fn code(self) -> ErrorCode {
        match self {
            SettingsErrorCode::Stale => ErrorCode::from_static("settings/stale"),
            SettingsErrorCode::Refused => ErrorCode::from_static("settings/refused"),
        }
    }

    /// An error of this code with `message`.
    #[must_use]
    pub fn error(self, message: impl Into<String>) -> WireError {
        WireError::new(self.code(), message)
    }
}

pub(crate) const UNREADABLE: ErrorDoc = ErrorDoc::new(
    SettingsErrorCode::Refused.code(),
    "a settings file cannot be read; the message names the file and what is wrong in it",
);
pub(crate) const STALE: ErrorDoc = ErrorDoc::new(
    SettingsErrorCode::Stale.code(),
    "the file changed since the revision the client sent; read again and repeat the change",
);
pub(crate) const REFUSED: ErrorDoc = ErrorDoc::new(
    SettingsErrorCode::Refused.code(),
    "the layer cannot be written or may not set the key, the setting is changed in the file only or needs a trust the \
     project does not have, or the harness could not use the settings after the change. Nothing was written, and the \
     message says what is wrong with each key",
);
