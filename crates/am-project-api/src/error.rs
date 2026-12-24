//! The error codes the project methods add to the wire's own (`am_remote::ErrorCode`).
//!
//! | Code | When |
//! |---|---|
//! | `project/not-found` | the harness knows no project of that id |
//! | `project/not-a-project` | the folder does not exist or holds no project file |
//! | `project/other` | the folder holds another project than the one the client expects |
//! | `project/not-a-copy` | the folder is not a copy of a known project, so it keeps its id |
//! | `project/missing` | the project's folder is gone |
//! | `project/unreadable` | a settings file of the project cannot be read; the message names the file and what is wrong in it |
//! | `project/stale` | the project's settings changed since the review; review them again |

use am_remote::{ErrorCode, ErrorDoc, WireError};

/// Every error code of the project methods.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ProjectErrorCode {
    NotFound,
    NotAProject,
    Other,
    NotACopy,
    Missing,
    Unreadable,
    Stale,
}

impl ProjectErrorCode {
    /// Every code, in the order of the table.
    pub const ALL: [ProjectErrorCode; 7] = [
        ProjectErrorCode::NotFound,
        ProjectErrorCode::NotAProject,
        ProjectErrorCode::Other,
        ProjectErrorCode::NotACopy,
        ProjectErrorCode::Missing,
        ProjectErrorCode::Unreadable,
        ProjectErrorCode::Stale,
    ];

    /// The code as it goes on the wire.
    #[must_use]
    pub const fn code(self) -> ErrorCode {
        match self {
            ProjectErrorCode::NotFound => ErrorCode::from_static("project/not-found"),
            ProjectErrorCode::NotAProject => ErrorCode::from_static("project/not-a-project"),
            ProjectErrorCode::Other => ErrorCode::from_static("project/other"),
            ProjectErrorCode::NotACopy => ErrorCode::from_static("project/not-a-copy"),
            ProjectErrorCode::Missing => ErrorCode::from_static("project/missing"),
            ProjectErrorCode::Unreadable => ErrorCode::from_static("project/unreadable"),
            ProjectErrorCode::Stale => ErrorCode::from_static("project/stale"),
        }
    }

    /// An error of this code with `message`.
    #[must_use]
    pub fn error(self, message: impl Into<String>) -> WireError {
        WireError::new(self.code(), message)
    }
}

pub(crate) const NOT_FOUND: ErrorDoc =
    ErrorDoc::new(ProjectErrorCode::NotFound.code(), "the harness knows no project of that id");
pub(crate) const NOT_A_PROJECT: ErrorDoc =
    ErrorDoc::new(ProjectErrorCode::NotAProject.code(), "the folder does not exist or holds no project file");
pub(crate) const OTHER: ErrorDoc =
    ErrorDoc::new(ProjectErrorCode::Other.code(), "the folder holds another project than the one the client expects");
pub(crate) const NOT_A_COPY: ErrorDoc =
    ErrorDoc::new(ProjectErrorCode::NotACopy.code(), "the folder is not a copy of a known project, so it keeps its id");
pub(crate) const MISSING: ErrorDoc = ErrorDoc::new(ProjectErrorCode::Missing.code(), "the project's folder is gone");
pub(crate) const UNREADABLE: ErrorDoc = ErrorDoc::new(
    ProjectErrorCode::Unreadable.code(),
    "a settings file of the project cannot be read; the message names the file and what is wrong in it",
);
pub(crate) const STALE: ErrorDoc =
    ErrorDoc::new(ProjectErrorCode::Stale.code(), "the project's settings changed since the review; review them again");
