//! The session port over the contract: list and open in a workspace, attach (the handshake, the events so far, then
//! new ones), input sent as contract calls, detach; in process and over the wire.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic, reason = "tests")]

mod support;

use am_remote::host::{Feed, Feeder, Router};
use am_remote::{Accepted, Catalog, Page, Timestamp};
use am_remote_client::sessions::ContractSessions;
use am_remote_client::Client;
use am_session_api::{
    SessionFollowItem, SessionOpenParams, SessionPromptParams, SessionRow, SessionSettings, Stamped, UsageTotals,
    WorkspaceId,
};
use am_session_proto::{SessionClient, SessionEvent, SessionId, SessionInfo, SessionInput, Tokens, PROTOCOL};
use std::sync::{Arc, Mutex};
use std::time::Duration;

const WAIT: Duration = Duration::from_secs(5);

#[derive(Default)]
struct Fake {
    rows: Vec<SessionRow>,
    followers: Vec<Feeder<SessionFollowItem>>,
    prompts: Vec<String>,
}

fn row(id: &str, workspace: &str) -> SessionRow {
    SessionRow {
        info: SessionInfo::new(SessionId(id.into()), id),
        workspace: Some(WorkspaceId(workspace.into())),
        pinned: false,
        archived: false,
        forked: None,
        updated: "2026-12-10T10:00:00+07:00".into(),
        waiting: None,
        unread: false,
        settings: SessionSettings { model: None, effort: None, mode: None },
        usage: UsageTotals { tokens: Tokens::default(), cost_micros: None },
    }
}

fn router(fake: &Arc<Mutex<Fake>>) -> Router {
    let (list, open, follow, prompt) = (Arc::clone(fake), Arc::clone(fake), Arc::clone(fake), Arc::clone(fake));
    Router::new(&am_session_api::register(Catalog::new()))
        .on::<am_session_api::List>(move |p| {
            let rows = list.lock().unwrap().rows.clone();
            let items = rows.into_iter().filter(|r| p.workspace.is_none() || r.workspace == p.workspace).collect();
            Ok(Page { items, next: None })
        })
        .on::<am_session_api::Open>(move |p: SessionOpenParams| {
            let mut fake = open.lock().unwrap();
            let id = format!("s{}", fake.rows.len() + 1);
            let mut made = row(&id, &p.workspace.map_or_else(String::new, |w| w.0));
            made.info.title = p.title;
            fake.rows.push(made.clone());
            Ok(made)
        })
        .feed::<am_session_api::Follow>(move |p, _| {
            let mut fake = follow.lock().unwrap();
            let row = fake.rows.iter().find(|r| r.info.id == p.session).cloned().ok_or_else(|| {
                am_session_api::SessionErrorCode::SessionNotFound.error(format!("no session {}", p.session))
            })?;
            let earlier =
                Stamped { at: Timestamp("t0".into()), event: SessionEvent::Prompt { text: "earlier".into() } };
            let (feeder, feed) =
                Feed::start(SessionFollowItem::Snapshot { row, events: vec![earlier], queue: Vec::new() });
            fake.followers.push(feeder);
            Ok(feed)
        })
        .on::<am_session_api::Prompt>(move |p: SessionPromptParams| {
            let mut fake = prompt.lock().unwrap();
            fake.prompts.push(p.text.clone());
            for f in &fake.followers {
                f.send(SessionFollowItem::Event {
                    at: Timestamp("t1".into()),
                    event: SessionEvent::Prompt { text: p.text.clone() },
                });
                f.send(SessionFollowItem::Event {
                    at: Timestamp("t2".into()),
                    event: SessionEvent::Text { text: "好".into() },
                });
            }
            Ok(Accepted { request_id: p.request_id })
        })
}

fn port(connect: impl Fn(Arc<Router>) -> Client) {
    let fake = Arc::new(Mutex::new(Fake::default()));
    fake.lock().unwrap().rows.push(row("other", "book-b"));
    let client = connect(Arc::new(router(&fake)));
    let mut sessions = ContractSessions::new(client, Some(WorkspaceId("book-a".into())));

    assert!(sessions.list().unwrap().is_empty(), "only the workspace's own sessions");
    let id = sessions.open("书").unwrap();
    assert_eq!(sessions.list().unwrap().iter().map(|s| s.title.clone()).collect::<Vec<_>>(), ["书"]);

    let at = sessions.attach(&id).unwrap();
    assert_eq!(at.info.id, id);
    match at.events.recv_timeout(WAIT).unwrap() {
        SessionEvent::Attached { protocol, info } => assert_eq!((protocol, info.id), (PROTOCOL, id.clone())),
        other => panic!("the handshake first, got {other:?}"),
    }
    assert_eq!(at.events.recv_timeout(WAIT).unwrap(), SessionEvent::Prompt { text: "earlier".into() });
    at.input.send(SessionInput::Prompt { text: "在吗".into() }).unwrap();
    assert_eq!(at.events.recv_timeout(WAIT).unwrap(), SessionEvent::Prompt { text: "在吗".into() });
    assert_eq!(at.events.recv_timeout(WAIT).unwrap(), SessionEvent::Text { text: "好".into() });
    assert_eq!(fake.lock().unwrap().prompts, ["在吗"]);

    assert!(matches!(sessions.attach(&SessionId("gone".into())), Err(am_session_proto::ClientError::Unknown(_))));
    sessions.detach(&id);
}

#[test]
fn the_port_drives_sessions_in_process() {
    port(Client::local);
}

#[test]
fn the_port_drives_sessions_over_the_wire() {
    port(|router| Client::remote(&format!("http://{}", support::serve(router)), support::TOKEN));
}
