//! The fixtures of listing and managing sessions.

use super::{
    accepted, busy, drafted_entries, drafting, drafting_row, not_found, planning_row, request, reviewing,
    reviewing_row, sample, unknown_session,
};
use crate::{
    Delete, Fork, History, List, Mark, Open, Pin, Rename, Revert, SessionDeleteParams, SessionEntry, SessionForkParams,
    SessionHistoryParams, SessionListParams, SessionMarkParams, SessionOpenParams, SessionPinParams,
    SessionRenameParams, SessionRevertParams, SessionRow, SessionSettings, UsageTotals,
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
                SessionListParams { query: Some("chapter 12".into()), ..SessionListParams::default() },
                Page { items: vec![drafting_row()], next: None },
            ),
            Example::ok(
                "one-workspace",
                SessionListParams { workspace: Some(sample()), ..SessionListParams::default() },
                Page { items: vec![planning_row(), drafting_row(), reviewing_row()], next: None },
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
        updated: "2026-12-09T19:10:00+07:00".into(),
        waiting: None,
        unread: false,
        settings: SessionSettings::default(),
        usage: UsageTotals::default(),
    }
}

impl Examples for Open {
    fn examples() -> Vec<Example<SessionOpenParams, SessionRow>> {
        let params = SessionOpenParams {
            request_id: request("r-open"),
            title: "Review the outline".into(),
            workspace: Some(sample()),
        };
        vec![Example::ok("opened", params, fresh("s3", "Review the outline"))]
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
            title: "Tighten chapter 12".into(),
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
            title: "Draft chapter 12 (fork)".into(),
        };
        vec![Example::ok("forked", params, fresh("s4", "Draft chapter 12 (fork)"))]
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
