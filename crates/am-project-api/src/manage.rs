//! The list itself: pins, the archive, and projects taken off it. No folder is touched.

use crate::error::NOT_FOUND;
use crate::project::{ProjectId, ProjectRow};
use crate::PROJECTS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Keeps a project at the top of the list, or lets it go back to its place.
#[derive(JsonSchema)]
pub struct PinProject;

/// The arguments of `harness/project/pin`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectPinParams {
    pub request_id: RequestId,
    pub project: ProjectId,
    /// Pinned or not.
    pub pinned: bool,
}

impl Method for PinProject {
    const NAME: &'static str = "harness/project/pin";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = ProjectPinParams;
    type Result = ProjectRow;
}

/// Puts a project away, or takes it back. It keeps its id, its pin and its trust.
#[derive(JsonSchema)]
pub struct ArchiveProject;

/// The arguments of `harness/project/archive`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectArchiveParams {
    pub request_id: RequestId,
    pub project: ProjectId,
    /// Archived or not.
    pub archived: bool,
}

impl Method for ArchiveProject {
    const NAME: &'static str = "harness/project/archive";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = ProjectArchiveParams;
    type Result = ProjectRow;
}

/// Takes a project off the list, with its pin and its trust. Its folder stays as it is; opening the folder brings it
/// back, not trusted.
#[derive(JsonSchema)]
pub struct ForgetProject;

/// The arguments of `harness/project/forget`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectForgetParams {
    pub request_id: RequestId,
    pub project: ProjectId,
}

/// What left the list.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectsForgotten {
    /// The projects taken off it.
    pub projects: Vec<ProjectId>,
}

impl Method for ForgetProject {
    const NAME: &'static str = "harness/project/forget";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = ProjectForgetParams;
    type Result = ProjectsForgotten;
}

/// Takes every missing project off the list at once.
#[derive(JsonSchema)]
pub struct ForgetMissingProjects;

/// The arguments of `harness/project/forget-missing`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectForgetMissingParams {
    pub request_id: RequestId,
}

impl Method for ForgetMissingProjects {
    const NAME: &'static str = "harness/project/forget-missing";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ProjectForgetMissingParams;
    type Result = ProjectsForgotten;
}
