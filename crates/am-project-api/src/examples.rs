//! The fixtures of the projects: one the person made, one opened from elsewhere that names a program, and one whose
//! folder is gone.

use crate::{
    ArchiveProject, ForgetMissingProjects, ForgetProject, GatedSetting, ListProjects, OpenProject, PinProject,
    ProjectArchiveParams, ProjectErrorCode, ProjectForgetMissingParams, ProjectForgetParams, ProjectId,
    ProjectOpenParams, ProjectOpened, ProjectPinParams, ProjectRekeyParams, ProjectRekeyed, ProjectRevision,
    ProjectRow, ProjectTrustParams, ProjectTrustReview, ProjectTrustReviewParams, ProjectUntrustParams,
    ProjectsForgotten, RekeyProject, ReviewTrust, TrustProject, UntrustProject,
};
use am_remote::{Example, Examples, Page, PageRequest, RequestId, Timestamp};

const HANDBOOK: &str = "5d3b0c6e9a4f4e1b8c2d7a9e0f1b2c3d";
const FIELD_NOTES: &str = "a1b0c6e9a4f4e1b8c2d7a9e0f1b2c3d4";
const ARCHIVE: &str = "0f1b2c3d5d3b0c6e9a4f4e1b8c2d7a9e";
const COPY: &str = "77e10c6e9a4f4e1b8c2d7a9e0f1b2c55";

fn text(s: &str) -> String {
    s.to_owned()
}

fn id(s: &str) -> ProjectId {
    ProjectId(text(s))
}

fn request(s: &str) -> RequestId {
    RequestId(text(s))
}

fn row(project: &str, name: &str, path: &str, opened: &str) -> ProjectRow {
    ProjectRow {
        id: id(project),
        name: text(name),
        path: text(path),
        opened: Timestamp(text(opened)),
        pinned: false,
        archived: false,
        missing: false,
        trusted: false,
        skipped: 0,
        problem: None,
    }
}

fn handbook() -> ProjectRow {
    ProjectRow {
        pinned: true,
        trusted: true,
        ..row(HANDBOOK, "handbook", "/home/ada/handbook", "2026-12-24T09:12:00+00:00")
    }
}

fn field_notes() -> ProjectRow {
    ProjectRow { skipped: 2, ..row(FIELD_NOTES, "field-notes", "/home/ada/field-notes", "2026-12-23T16:40:00+00:00") }
}

fn trusted_notes() -> ProjectRow {
    ProjectRow { trusted: true, skipped: 0, ..field_notes() }
}

fn gone() -> ProjectRow {
    ProjectRow { missing: true, ..row(ARCHIVE, "archive", "/home/ada/old/archive", "2026-10-02T08:00:00+00:00") }
}

impl Examples for ListProjects {
    fn examples() -> Vec<Example<PageRequest, Page<ProjectRow>>> {
        let page = Page { items: vec![handbook(), field_notes(), gone()], next: None };
        vec![Example::ok("three-projects", PageRequest::default(), page)]
    }
}

impl Examples for OpenProject {
    fn examples() -> Vec<Example<ProjectOpenParams, ProjectOpened>> {
        let params = |path: &str, expect: Option<&str>| ProjectOpenParams {
            request_id: request("r-open"),
            path: text(path),
            expect: expect.map(id),
        };
        let moved = ProjectRow { missing: false, path: text("/home/ada/archive"), ..gone() };
        vec![
            Example::ok(
                "opened",
                params("/home/ada/field-notes", None),
                ProjectOpened::Project { project: field_notes(), moved_from: None },
            ),
            Example::ok(
                "moved",
                params("/home/ada/archive", Some(ARCHIVE)),
                ProjectOpened::Project { project: moved, moved_from: Some(text("/home/ada/old/archive")) },
            ),
            Example::ok(
                "copy",
                params("/home/ada/handbook-copy", None),
                ProjectOpened::Copy {
                    of: text("/home/ada/handbook"),
                    outside: vec![text("notes = \"../shared\" points to /home/ada/shared")],
                },
            ),
            Example::error(
                "no-project",
                params("/home/ada/music", None),
                ProjectErrorCode::NotAProject.error("/home/ada/music is not a project: no notes.toml there"),
            ),
            Example::error(
                "another-project",
                params("/home/ada/handbook", Some(ARCHIVE)),
                ProjectErrorCode::Other.error("/home/ada/handbook is the project handbook, not archive"),
            ),
        ]
    }
}

impl Examples for RekeyProject {
    fn examples() -> Vec<Example<ProjectRekeyParams, ProjectRekeyed>> {
        let params = |path: &str| ProjectRekeyParams { request_id: request("r-rekey"), path: text(path) };
        let copy = ProjectRow {
            skipped: 1,
            ..row(COPY, "handbook-copy", "/home/ada/handbook-copy", "2026-12-24T09:20:00+00:00")
        };
        vec![
            Example::ok(
                "own-id",
                params("/home/ada/handbook-copy"),
                ProjectRekeyed {
                    project: copy,
                    outside: vec![text("notes = \"../shared\" points to /home/ada/shared")],
                },
            ),
            Example::error(
                "not-a-copy",
                params("/home/ada/handbook"),
                ProjectErrorCode::NotACopy.error("/home/ada/handbook is not a copy of a known project"),
            ),
        ]
    }
}

impl Examples for PinProject {
    fn examples() -> Vec<Example<ProjectPinParams, ProjectRow>> {
        let params =
            |project: &str| ProjectPinParams { request_id: request("r-pin"), project: id(project), pinned: true };
        vec![
            Example::ok("pinned", params(FIELD_NOTES), ProjectRow { pinned: true, ..field_notes() }),
            Example::error("unknown", params(COPY), ProjectErrorCode::NotFound.error(format!("no project {COPY}"))),
        ]
    }
}

impl Examples for ArchiveProject {
    fn examples() -> Vec<Example<ProjectArchiveParams, ProjectRow>> {
        let params =
            ProjectArchiveParams { request_id: request("r-archive"), project: id(FIELD_NOTES), archived: true };
        vec![Example::ok("archived", params, ProjectRow { archived: true, ..field_notes() })]
    }
}

impl Examples for ForgetProject {
    fn examples() -> Vec<Example<ProjectForgetParams, ProjectsForgotten>> {
        let params = ProjectForgetParams { request_id: request("r-forget"), project: id(ARCHIVE) };
        vec![Example::ok("forgotten", params, ProjectsForgotten { projects: vec![id(ARCHIVE)] })]
    }
}

impl Examples for ForgetMissingProjects {
    fn examples() -> Vec<Example<ProjectForgetMissingParams, ProjectsForgotten>> {
        let params = ProjectForgetMissingParams { request_id: request("r-forget-missing") };
        vec![Example::ok("one-was-gone", params, ProjectsForgotten { projects: vec![id(ARCHIVE)] })]
    }
}

impl Examples for ReviewTrust {
    fn examples() -> Vec<Example<ProjectTrustReviewParams, ProjectTrustReview>> {
        let setting = |key: &str, value: &str, skipped: &str| GatedSetting {
            key: text(key),
            layer: text("This project"),
            file: text("/home/ada/field-notes/notes.toml"),
            value: text(value),
            skipped: text(skipped),
        };
        let review = ProjectTrustReview {
            project: field_notes(),
            settings: vec![
                setting(
                    "runners.local.executable",
                    "\"./tools/pinned-runner\"",
                    "The runner local starts the program on the PATH instead.",
                ),
                setting("notify.command", "\"notify-send done\"", "No notification when a run stops."),
            ],
            revision: ProjectRevision(text("5b1c")),
        };
        vec![
            Example::ok("two-programs", ProjectTrustReviewParams { project: id(FIELD_NOTES) }, review),
            Example::error(
                "folder-gone",
                ProjectTrustReviewParams { project: id(ARCHIVE) },
                ProjectErrorCode::Missing.error("/home/ada/old/archive no longer holds the project archive"),
            ),
        ]
    }
}

impl Examples for TrustProject {
    fn examples() -> Vec<Example<ProjectTrustParams, ProjectRow>> {
        let params = |revision: &str| ProjectTrustParams {
            request_id: request("r-trust"),
            project: id(FIELD_NOTES),
            revision: ProjectRevision(text(revision)),
        };
        vec![
            Example::ok("trusted", params("5b1c"), trusted_notes()),
            Example::error(
                "changed-since",
                params("9e07"),
                ProjectErrorCode::Stale.error("the settings of field-notes changed since they were reviewed"),
            ),
        ]
    }
}

impl Examples for UntrustProject {
    fn examples() -> Vec<Example<ProjectUntrustParams, ProjectRow>> {
        let params = ProjectUntrustParams { request_id: request("r-untrust"), project: id(FIELD_NOTES) };
        vec![Example::ok("stopped", params, field_notes())]
    }
}
