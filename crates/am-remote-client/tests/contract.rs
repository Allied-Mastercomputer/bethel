//! One contract run against both transports: typed calls, host errors, repeated commands, streams with uplink and
//! close; then what only the remote transport meets (a refused token, a host that is not there).

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic, reason = "tests")]

mod support;

use am_remote::host::Router;
use am_remote::{ErrorCode, Method};
use am_remote_client::{request_id, Client, Next, UNAUTHORIZED, UNREACHABLE};
use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use support::{Burn, Echo, GetNote, Note, NoteRef, SaveNote, SaveParams, TOKEN};

const WAIT: Duration = Duration::from_secs(5);

struct Host {
    router: Arc<Router>,
    saved: Arc<Mutex<u32>>,
    closed: Receiver<()>,
}

fn host() -> Host {
    let saved = Arc::new(Mutex::new(0));
    let (tx, closed) = mpsc::channel();
    Host { router: Arc::new(support::router(Arc::clone(&saved), tx)), saved, closed }
}

/// Every check, run on the client `connect` makes for a host.
fn contract(connect: impl Fn(&Host) -> Client) {
    let host = host();
    let client = connect(&host);

    let note = client.call::<GetNote>(&NoteRef { id: 1 }).unwrap();
    assert_eq!(note, Note { id: 1, text: "第一".into() });
    let error = client.call::<GetNote>(&NoteRef { id: 9 }).unwrap_err();
    assert_eq!(error.code.as_str(), "note/not-found");
    assert_eq!(error.message, "no note 9");
    assert_eq!(client.call::<Burn>(&NoteRef { id: 1 }).unwrap_err().code, ErrorCode::METHOD_UNAVAILABLE);

    let save = SaveParams { request_id: request_id(), note: Note { id: 2, text: "second".into() } };
    assert_eq!(client.call::<SaveNote>(&save).unwrap(), NoteRef { id: 2 });
    assert_eq!(client.call::<SaveNote>(&save).unwrap(), NoteRef { id: 2 });
    assert_eq!(*host.saved.lock().unwrap(), 1, "a command repeated with its request id runs once");
    let other = SaveParams { request_id: request_id(), ..save };
    client.call::<SaveNote>(&other).unwrap();
    assert_eq!(*host.saved.lock().unwrap(), 2);

    let echo = client.follow::<Echo>(&"hello".to_owned()).unwrap();
    assert_eq!(echo.next(WAIT), Next::Item("hello".to_owned()));
    assert!(echo.send(&"one".to_owned()));
    assert_eq!(echo.next(WAIT), Next::Item("echo one".to_owned()));
    assert!(echo.send(&"two".to_owned()));
    assert_eq!(echo.next(WAIT), Next::Item("echo two".to_owned()));
    assert_eq!(echo.next(Duration::from_millis(50)), Next::Idle);
    let second = client.follow::<Echo>(&"again".to_owned()).unwrap();
    assert_eq!(second.next(WAIT), Next::Item("again".to_owned()));
    drop(echo);
    host.closed.recv_timeout(WAIT).expect("closing a follow closes the stream's uplink");
    assert!(second.send(&"still".to_owned()));
    assert_eq!(second.next(WAIT), Next::Item("echo still".to_owned()), "the other stream stays open");
}

#[test]
fn the_contract_holds_in_process() {
    contract(|host| Client::local(Arc::clone(&host.router)));
}

#[test]
fn the_contract_holds_over_the_wire() {
    contract(|host| Client::remote(&format!("http://{}", support::serve(Arc::clone(&host.router))), TOKEN));
}

#[test]
fn a_refused_token_is_unauthorized() {
    let host = host();
    let client = Client::remote(&format!("http://{}", support::serve(host.router)), "wrong");
    assert_eq!(client.call::<GetNote>(&NoteRef { id: 1 }).unwrap_err().code, UNAUTHORIZED);
    assert_eq!(client.follow::<Echo>(&"x".to_owned()).unwrap_err().code, UNAUTHORIZED);
}

#[test]
fn a_host_that_is_not_there_is_unreachable() {
    let free = std::net::TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap();
    let client = Client::remote(&format!("http://{free}"), TOKEN);
    assert_eq!(client.call::<GetNote>(&NoteRef { id: 1 }).unwrap_err().code, UNREACHABLE);
    assert_eq!(client.follow::<Echo>(&"x".to_owned()).unwrap_err().code, UNREACHABLE);
    assert_eq!(GetNote::NAME, "note/get");
}
