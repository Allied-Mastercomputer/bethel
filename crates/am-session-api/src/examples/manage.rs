//! The fixtures of listing and managing sessions.

use super::{
    accepted, busy, drafted_entries, drafting, drafting_row, not_found, planning_row, request, reviewing,
    reviewing_row, sample, unknown_session,
};
use crate::{
    Archive, Delete, Effort, Fork, History, List, Mark, Mode, Open, Pin, Rename, Revert, SessionArchiveParams,
    SessionDeleteParams, SessionEntry, SessionForkParams, SessionHistoryParams, SessionListParams, SessionMarkParams,
    SessionOpenParams, SessionOrigin, SessionPinParams, SessionRenameParams, SessionRevertParams, SessionRow,
    SessionSettings, UsageTotals,
};
use am_remote::{Accepted, Cursor, Example, Examples, Page, PageRequest, Seq};
use am_session_proto::{SessionId, SessionInfo};

impl Examples for List {
    fn examples() -> Vec<Example<SessionListParams, Page<SessionRow>>> {
        let page = |cursor: Option<&str>| PageRequest { cursor: cursor.map(|c| Cursor(c.into())), limit: Some(1) };
        vec![
            Example::ok(
                "first-page",
                SessionListParams { page: page(None), ..SessionListParams::default() },
                Page { items: vec![planning_row()], next: Some(Cursor("p2".into())) },
            ),
            Example::ok(
                "last-page",
                SessionListParams { page: page(Some("p2")), ..SessionListParams::default() },
                Page { items: vec![drafting_row()], next: None },
            ),
            Example::ok(
                "everything",
                SessionListParams::default(),
                Page { items: vec![planning_row(), drafting_row(), reviewing_row()], next: None },
            ),
            Example::ok(
                "search",
                SessionListParams { query: Some("section 12".into()), ..SessionListParams::default() },
                Page { items: vec![drafting_row()], next: None },
            ),
            Example::ok(
                "one-workspace",
                SessionListParams { workspace: Some(sample()), ..SessionListParams::default() },
                Page { items: vec![planning_row(), drafting_row(), reviewing_row()], next: None },
            ),
            Example::ok(
                "archived",
                SessionListParams { archived: Some(true), ..SessionListParams::default() },
                Page { items: vec![SessionRow { archived: true, ..fresh("s0", "Name the guide") }], next: None },
            ),
        ]
    }
}

/// A new session as the host lists it.
fn fresh(id: &str, title: &str) -> SessionRow {
    SessionRow {
        info: SessionInfo::new(SessionId(id.into()), title),
        workspace: Some(sample()),
        pinned: false,
        archived: false,
        forked: None,
        updated: "2026-12-09T19:10:00+07:00".into(),
        waiting: None,
        unread: false,
        settings: SessionSettings::default(),
        usage: UsageTotals::default(),
    }
}

impl Examples for Open {
    fn examples() -> Vec<Example<SessionOpenParams, SessionRow>> {
        let params = |settings| SessionOpenParams {
            request_id: request("r-open"),
            title: "Review the outline".into(),
            workspace: Some(sample()),
            settings,
        };
        let picked = SessionSettings { model: Some("fast".into()), effort: Some(Effort::Low), mode: Some(Mode::Plan) };
        let opened = fresh("s3", "Review the outline");
        vec![
            Example::ok("opened", params(None), opened.clone()),
            Example::ok("with-settings", params(Some(picked.clone())), SessionRow { settings: picked, ..opened }),
        ]
    }
}

impl Examples for History {
    fn examples() -> Vec<Example<SessionHistoryParams, Page<SessionEntry>>> {
        vec![
            Example::ok(
                "whole-turn",
                SessionHistoryParams { session: drafting().id, page: PageRequest::default() },
                Page { items: drafted_entries(), next: None },
            ),
            Example::error(
                "unknown-session",
                SessionHistoryParams { session: unknown_session(), page: PageRequest::default() },
                not_found(),
            ),
        ]
    }
}

impl Examples for Rename {
    fn examples() -> Vec<Example<SessionRenameParams, Accepted>> {
        let params = |session| SessionRenameParams {
            request_id: request("r-rename"),
            session,
            title: "Tighten section 12".into(),
        };
        vec![
            Example::ok("renamed", params(drafting().id), accepted("r-rename")),
            Example::error("unknown-session", params(unknown_session()), not_found()),
        ]
    }
}

impl Examples for Pin {
    fn examples() -> Vec<Example<SessionPinParams, Accepted>> {
        let params = SessionPinParams { request_id: request("r-pin"), session: drafting().id, pinned: true };
        vec![Example::ok("pinned", params, accepted("r-pin"))]
    }
}

impl Examples for Archive {
    fn examples() -> Vec<Example<SessionArchiveParams, Accepted>> {
        let params = |session, archived| SessionArchiveParams { request_id: request("r-archive"), session, archived };
        vec![
            Example::ok("archived", params(planning_row().info.id, true), accepted("r-archive")),
            Example::ok("taken-back", params(planning_row().info.id, false), accepted("r-archive")),
            Example::error("busy", params(drafting().id, true), busy()),
        ]
    }
}

impl Examples for Mark {
    fn examples() -> Vec<Example<SessionMarkParams, Accepted>> {
        let params = |session, unread| SessionMarkParams { request_id: request("r-mark"), session, unread };
        vec![
            Example::ok("read", params(reviewing().id, false), accepted("r-mark")),
            Example::ok("unread", params(planning_row().info.id, true), accepted("r-mark")),
            Example::error("unknown-session", params(unknown_session(), false), not_found()),
        ]
    }
}

impl Examples for Delete {
    fn examples() -> Vec<Example<SessionDeleteParams, Accepted>> {
        let params = |session| SessionDeleteParams { request_id: request("r-delete"), session };
        vec![
            Example::ok("deleted", params(SessionId("s1".into())), accepted("r-delete")),
            Example::error("unknown-session", params(unknown_session()), not_found()),
        ]
    }
}

impl Examples for Fork {
    fn examples() -> Vec<Example<SessionForkParams, SessionRow>> {
        let params = SessionForkParams {
            request_id: request("r-fork"),
            session: drafting().id,
            at: Some(Seq::FIRST),
            title: "Edit section 12 (fork)".into(),
        };
        let forked = Some(SessionOrigin { session: drafting().id, at: Seq::FIRST });
        vec![Example::ok("forked", params, SessionRow { forked, ..fresh("s4", "Edit section 12 (fork)") })]
    }
}

impl Examples for Revert {
    fn examples() -> Vec<Example<SessionRevertParams, Accepted>> {
        let params = |session| SessionRevertParams { request_id: request("r-revert"), session, at: Seq::FIRST };
        vec![
            Example::ok("reverted", params(SessionId("s1".into())), accepted("r-revert")),
            Example::error("busy", params(drafting().id), busy()),
        ]
    }
}
