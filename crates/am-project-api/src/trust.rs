//! Trust: what a project's files would start on this machine, and the person's word on it.

use crate::error::{MISSING, NOT_FOUND, STALE, UNREADABLE};
use crate::project::{ProjectId, ProjectRow};
use crate::PROJECTS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Which text of a project's settings files an answer read; it changes with any of the files.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct ProjectRevision(pub String);

/// Shows every setting in the project's own files that starts a program or loads code, as the files have it, for the
/// person to read before trusting the project. It answers for a trusted project too.
#[derive(JsonSchema)]
pub struct ReviewTrust;

/// The arguments of `harness/project/trust-review`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectTrustReviewParams {
    pub project: ProjectId,
}

/// A setting that is read only from a trusted project.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct GatedSetting {
    /// Its key, a dotted path (`runners.local.executable`).
    pub key: String,
    /// The layer that sets it, by its name for people.
    pub layer: String,
    /// The file it is in.
    pub file: String,
    /// Its value, written as in the file.
    pub value: String,
    /// What the harness does while it skips the setting.
    pub skipped: String,
}

/// What trusting a project allows.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectTrustReview {
    /// The project.
    pub project: ProjectRow,
    /// The settings that need trust, in the order of the project's layers; empty when it names no program.
    pub settings: Vec<GatedSetting>,
    /// What was read, for `harness/project/trust`.
    pub revision: ProjectRevision,
}

impl Method for ReviewTrust {
    const NAME: &'static str = "harness/project/trust-review";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, MISSING, UNREADABLE];
    type Params = ProjectTrustReviewParams;
    type Result = ProjectTrustReview;
}

/// Trusts a project: from the next run on, the settings that start a program or load code are read from its files, with
/// the rights of the person who runs the harness. Trust is kept by the project's id on this machine, so later edits of
/// the files are read without asking again. What such a program does cannot be taken back.
#[derive(JsonSchema)]
pub struct TrustProject;

/// The arguments of `harness/project/trust`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectTrustParams {
    pub request_id: RequestId,
    pub project: ProjectId,
    /// The revision of the review the person read.
    pub revision: ProjectRevision,
}

impl Method for TrustProject {
    const NAME: &'static str = "harness/project/trust";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, MISSING, UNREADABLE, STALE];
    type Params = ProjectTrustParams;
    type Result = ProjectRow;
}

/// Stops trusting a project. The settings that need trust are skipped from the next run on; a run that already started
/// goes on with the programs it chose.
#[derive(JsonSchema)]
pub struct UntrustProject;

/// The arguments of `harness/project/untrust`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectUntrustParams {
    pub request_id: RequestId,
    pub project: ProjectId,
}

impl Method for UntrustProject {
    const NAME: &'static str = "harness/project/untrust";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = ProjectUntrustParams;
    type Result = ProjectRow;
}
