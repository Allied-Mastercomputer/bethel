//! The router: typed calls by name, argument and name errors, repeated commands, and streams with uplink.

mod api;

use am_remote::host::{Feed, Next, Router};
use am_remote::{Catalog, ErrorCode, Method, Stream};
use api::{GetNote, ListNotes, Note, NoteRef, SaveNote, Tick, Ticks};
use serde_json::{json, Value};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;

fn catalog() -> Catalog {
    Catalog::new().method::<GetNote>().method::<ListNotes>().method::<SaveNote>().stream::<Ticks>()
}

fn router() -> Router {
    Router::new(&catalog()).on::<GetNote>(|r: NoteRef| {
        if r.id == 1 {
            Ok(Note { id: 1, text: "first".into() })
        } else {
            Err(am_remote::WireError::new(ErrorCode::from_static("note/not-found"), "no such note"))
        }
    })
}

const WAIT: Duration = Duration::from_secs(5);

#[test]
fn a_call_reads_its_args_and_writes_its_result() {
    let reply = router().call(GetNote::NAME, json!({ "id": 1 })).unwrap();
    assert_eq!(reply, json!({ "id": 1, "text": "first" }));
    let error = router().call(GetNote::NAME, json!({ "id": 9 })).unwrap_err();
    assert_eq!(error.code.as_str(), "note/not-found");
}

#[test]
fn args_that_do_not_fit_are_an_invalid_request() {
    let error = router().call(GetNote::NAME, json!({ "id": "one" })).unwrap_err();
    assert_eq!(error.code, ErrorCode::REQUEST_INVALID);
}

#[test]
fn listed_but_unserved_names_are_unavailable_and_others_unknown() {
    let router = router();
    assert_eq!(router.call(ListNotes::NAME, Value::Null).unwrap_err().code, ErrorCode::METHOD_UNAVAILABLE);
    assert_eq!(router.open(Ticks::NAME, Value::Null).unwrap_err().code, ErrorCode::METHOD_UNAVAILABLE);
    assert_eq!(router.call("note/burn", Value::Null).unwrap_err().code, ErrorCode::METHOD_UNKNOWN);
    assert_eq!(router.unavailable(), vec!["harness/clock/ticks", "note/list", "note/save"]);
    assert!(router.serves(GetNote::NAME));
}

#[test]
#[should_panic(expected = "does not list")]
fn a_handler_for_a_name_outside_the_catalog_is_refused() {
    let _ = Router::new(&Catalog::new()).on::<GetNote>(|_| Ok(Note { id: 0, text: String::new() }));
}

#[test]
fn a_command_repeated_with_its_request_id_runs_once() {
    let runs = Arc::new(AtomicU64::new(0));
    let counter = Arc::clone(&runs);
    let router = Router::new(&catalog()).on::<SaveNote>(move |note: Note| {
        counter.fetch_add(1, Ordering::SeqCst);
        Ok(NoteRef { id: note.id })
    });
    let args = json!({ "id": 2, "text": "second", "request_id": "r-1" });
    let first = router.call(SaveNote::NAME, args.clone()).unwrap();
    let again = router.call(SaveNote::NAME, args).unwrap();
    assert_eq!(first, again);
    assert_eq!(runs.load(Ordering::SeqCst), 1);
    router.call(SaveNote::NAME, json!({ "id": 2, "text": "second", "request_id": "r-2" })).unwrap();
    router.call(SaveNote::NAME, json!({ "id": 2, "text": "second" })).unwrap();
    router.call(SaveNote::NAME, json!({ "id": 2, "text": "second" })).unwrap();
    assert_eq!(runs.load(Ordering::SeqCst), 4);
}

#[test]
fn a_stream_sends_its_snapshot_then_its_items_then_ends() {
    let router = Router::new(&catalog()).feed::<Ticks>(|(), _uplink| {
        let (feeder, feed) = Feed::start(Tick::Snapshot { count: 0 });
        std::thread::spawn(move || {
            feeder.send(Tick::Beat { at: 10 });
            feeder.send(Tick::Beat { at: 20 });
        });
        Ok(feed)
    });
    let opened = router.open(Ticks::NAME, Value::Null).unwrap();
    let mut seen = Vec::new();
    loop {
        match opened.items.next(WAIT) {
            Next::Item(item) => seen.push(item),
            Next::End => break,
            other => panic!("unexpected {other:?}"),
        }
    }
    let want = [Tick::Snapshot { count: 0 }, Tick::Beat { at: 10 }, Tick::Beat { at: 20 }];
    assert_eq!(seen, want.iter().map(|t| serde_json::to_value(t).unwrap()).collect::<Vec<_>>());
}

#[test]
fn a_handler_with_no_news_learns_that_its_reader_left() {
    let (tell, told) = std::sync::mpsc::channel();
    let tell = std::sync::Mutex::new(tell);
    let router = Router::new(&catalog()).feed::<Ticks>(move |(), _uplink| {
        let (feeder, feed) = Feed::start(Tick::Snapshot { count: 0 });
        tell.lock().unwrap().send(feeder).unwrap();
        Ok(feed)
    });
    let opened = router.open(Ticks::NAME, Value::Null).unwrap();
    let feeder = told.recv_timeout(WAIT).unwrap();
    assert!(!feeder.closed());
    drop(opened.items);
    assert!(feeder.closed());
}

#[test]
fn a_failed_stream_ends_with_its_error() {
    let router = Router::new(&catalog()).feed::<Ticks>(|(), _uplink| {
        let (feeder, feed) = Feed::start(Tick::Snapshot { count: 0 });
        feeder.fail(am_remote::WireError::new(ErrorCode::INTERNAL, "clock stopped"));
        Ok(feed)
    });
    let opened = router.open(Ticks::NAME, Value::Null).unwrap();
    assert!(matches!(opened.items.next(WAIT), Next::Item(_)));
    assert!(matches!(opened.items.next(WAIT), Next::Error(e) if e.code == ErrorCode::INTERNAL));
}

/// A stream whose uplink is its params' type, to read what the client sends.
#[derive(schemars::JsonSchema)]
struct Echo;

impl Stream for Echo {
    const NAME: &'static str = "harness/clock/echo";
    const GROUP: &'static am_remote::Group = &api::CLOCK;
    const ERRORS: &'static [am_remote::ErrorDoc] = &[];
    type Params = ();
    type Item = u64;
    type Uplink = u64;
}

impl am_remote::Scripts for Echo {
    fn scripts() -> Vec<am_remote::Script<(), u64>> {
        vec![am_remote::Script::new("one", (), [0])]
    }
}

#[test]
fn a_stream_reads_the_clients_uplink_until_it_ends() {
    let router = Router::new(&Catalog::new().stream::<Echo>()).feed::<Echo>(|(), uplink| {
        let (feeder, feed) = Feed::start(0);
        std::thread::spawn(move || {
            while let Some(Ok(n)) = uplink.recv() {
                feeder.send(n * 2);
            }
        });
        Ok(feed)
    });
    let opened = router.open(Echo::NAME, Value::Null).unwrap();
    assert_eq!(opened.items.next(WAIT), Next::Item(json!(0)));
    assert_eq!(opened.items.next(Duration::from_millis(50)), Next::Idle);
    opened.uplink.send(json!(21)).unwrap();
    assert_eq!(opened.items.next(WAIT), Next::Item(json!(42)));
    drop(opened.uplink);
    assert_eq!(opened.items.next(WAIT), Next::End);
}
#[test]
fn a_strict_router_passes_a_listed_error_and_a_wire_error() {
    let router = router().strict();
    assert_eq!(router.call(GetNote::NAME, json!({ "id": 9 })).unwrap_err().code.as_str(), "note/not-found");
    assert_eq!(router.call(GetNote::NAME, json!({})).unwrap_err().code, ErrorCode::REQUEST_INVALID);
}

#[test]
#[should_panic(expected = "note/save answered note/full, which it does not list")]
fn a_strict_router_stops_at_an_error_the_method_does_not_list() {
    let router = Router::new(&catalog())
        .on::<SaveNote>(|_| Err(am_remote::WireError::new(ErrorCode::from_static("note/full"), "no room")))
        .strict();
    let _ = router.call(SaveNote::NAME, json!({ "id": 2, "text": "second" }));
}
