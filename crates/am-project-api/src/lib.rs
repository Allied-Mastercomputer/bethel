//! The projects contract of a harness API: the `harness/project/*` methods over the projects this machine knows. A
//! **project** is a folder with the harness's project file; the harness keeps a registry of the ones it opened. A
//! project's own files may name programs to start, so those settings are skipped until the person **trusts** the
//! project. Making a new project is the harness's own method. A harness adds the group to its method table with
//! [`register`]. Every type derives its TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript
//! `Bindings` alike.

mod error;
mod examples;
mod manage;
mod project;
mod trust;

use am_remote::{ts::Register, Group, Owner, Place};

/// The group of the project methods.
pub const PROJECTS: Group = Group {
    title: "Projects",
    about: "The projects this harness knows on this machine: opening a folder, the list with its pins, and trust. Until \
            a project is trusted, the settings in its files that start a program or load code are skipped. Each harness \
            keeps its own list.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-project-api"),
    handlers: Place::new("sefirah", "am-project-serve"),
    logic: Place::new("am-util", "am-host-util"),
};

pub use error::ProjectErrorCode;
pub use manage::{
    ArchiveProject, ForgetMissingProjects, ForgetProject, PinProject, ProjectArchiveParams, ProjectForgetMissingParams,
    ProjectForgetParams, ProjectPinParams, ProjectsForgotten,
};
pub use project::{
    ListProjects, OpenProject, ProjectId, ProjectOpenParams, ProjectOpened, ProjectRekeyParams, ProjectRekeyed,
    ProjectRow, RekeyProject,
};
pub use trust::{
    GatedSetting, ProjectRevision, ProjectTrustParams, ProjectTrustReview, ProjectTrustReviewParams,
    ProjectUntrustParams, ReviewTrust, TrustProject, UntrustProject,
};

/// Adds every method of the group to `registry`, in the order the documents list them.
pub fn register<R: Register>(registry: R) -> R {
    registry
        .method::<ListProjects>()
        .method::<OpenProject>()
        .method::<RekeyProject>()
        .method::<PinProject>()
        .method::<ArchiveProject>()
        .method::<ForgetProject>()
        .method::<ForgetMissingProjects>()
        .method::<ReviewTrust>()
        .method::<TrustProject>()
        .method::<UntrustProject>()
}
