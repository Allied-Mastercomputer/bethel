//! The projects this machine knows, and opening a folder.

use crate::error::{NOT_A_COPY, NOT_A_PROJECT, OTHER};
use crate::PROJECTS;
use am_remote::{ErrorDoc, Group, Kind, Method, Page, PageRequest, RequestId, Risk, Timestamp};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The id of a project, written once in its folder: it stays when the folder moves.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct ProjectId(pub String);

/// A project this machine knows.
#[allow(clippy::struct_excessive_bools, reason = "the marks of a project, one each")]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectRow {
    pub id: ProjectId,
    /// Its name: the name of its folder.
    pub name: String,
    /// Its folder, an absolute path.
    pub path: String,
    /// When it was last opened.
    pub opened: Timestamp,
    /// Whether the person keeps it at the top of lists.
    pub pinned: bool,
    /// Whether the person put it away; a list shows it apart or not at all.
    pub archived: bool,
    /// Whether its folder is gone, or no longer holds this project. Opening it at its new place brings it back.
    pub missing: bool,
    /// Whether its files may name programs to start.
    pub trusted: bool,
    /// How many of its settings are skipped because it is not trusted.
    pub skipped: u32,
    /// What is wrong with its settings files, when one cannot be read.
    pub problem: Option<String>,
}

/// Lists the projects this harness opened on this machine, the pinned first, then the most recently opened. Archived and
/// missing ones are in the list with their mark. What a project holds is for the harness's own methods, by its id.
#[derive(JsonSchema)]
pub struct ListProjects;

impl Method for ListProjects {
    const NAME: &'static str = "harness/project/list";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = PageRequest;
    type Result = Page<ProjectRow>;
}

/// Opens a folder that already is a project, so that the list has it. A folder without an id gets one. A project the list
/// has at another place, where it no longer is, moves to this one and keeps its marks. Opening never trusts a project,
/// and a folder that holds no project is refused: making one is the harness's own method.
#[derive(JsonSchema)]
pub struct OpenProject;

/// The arguments of `harness/project/open`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectOpenParams {
    pub request_id: RequestId,
    /// The project's folder, an absolute path on the host's machine.
    pub path: String,
    /// The project it has to be, when the person points a missing project at its new folder.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub expect: Option<ProjectId>,
}

/// What a folder turned out to be.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ProjectOpened {
    /// A project, now in the list.
    Project {
        /// The project.
        project: ProjectRow,
        /// The folder it was in before, when it moved.
        moved_from: Option<String>,
    },
    /// A copy of a project that is still at its own place. Nothing was written: `harness/project/rekey` makes it a project
    /// of its own.
    Copy {
        /// The folder it was copied from.
        of: String,
        /// The paths in its settings that lead out of the folder, where it would still read and write.
        outside: Vec<String>,
    },
}

impl Method for OpenProject {
    const NAME: &'static str = "harness/project/open";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_A_PROJECT, OTHER];
    type Params = ProjectOpenParams;
    type Result = ProjectOpened;
}

/// Makes a copied folder a project of its own: it gets a new id and its place in the list, not trusted. Only a copy is
/// changed; any other project keeps its id.
#[derive(JsonSchema)]
pub struct RekeyProject;

/// The arguments of `harness/project/rekey`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectRekeyParams {
    pub request_id: RequestId,
    /// The copy's folder, an absolute path on the host's machine.
    pub path: String,
}

/// A copy that is a project of its own now.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ProjectRekeyed {
    /// The project.
    pub project: ProjectRow,
    /// The paths in its settings that lead out of the folder, where it still reads and writes.
    pub outside: Vec<String>,
}

impl Method for RekeyProject {
    const NAME: &'static str = "harness/project/rekey";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &PROJECTS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_A_PROJECT, NOT_A_COPY];
    type Params = ProjectRekeyParams;
    type Result = ProjectRekeyed;
}
