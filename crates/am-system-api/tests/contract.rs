//! The rules the system group keeps, with logs as plain words and with the logs of a harness: every fixture reads back
//! into its types, every type has its TypeScript binding, and the documents explain the logs.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_remote::{ts::Bindings, Catalog};
use am_system_api::{register, register_logs, LogItem, LogKind, LogParams, PlainLog};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::{Config, TS};

/// The logs of a harness for notes, which has no log of a workspace.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
enum NotesLog {
    /// What the daemon of the notes wrote.
    Daemon,
}

impl LogKind for NotesLog {
    fn daemon() -> NotesLog {
        NotesLog::Daemon
    }
}

fn catalogs() -> [Catalog; 2] {
    [register_logs::<PlainLog, _>(register(Catalog::new())), register_logs::<NotesLog, _>(register(Catalog::new()))]
}

#[test]
fn the_group_is_documented() {
    for catalog in catalogs() {
        assert_eq!((catalog.methods().count(), catalog.streams().count()), (1, 1));
        assert_eq!(catalog.undocumented(), Vec::<String>::new());
        assert_eq!(catalog.repeated_examples().unwrap(), Vec::<String>::new());
    }
}

#[test]
fn a_harness_can_leave_the_logs_out() {
    let catalog = register(Catalog::new());
    assert_eq!((catalog.methods().count(), catalog.streams().count()), (1, 0));
    assert_eq!(catalog.undocumented(), Vec::<String>::new());
}

#[test]
fn every_fixture_reads_back() {
    for catalog in catalogs() {
        for (name, fixture) in catalog.fixtures().unwrap() {
            assert_eq!(catalog.reread(name, fixture.clone()).unwrap(), fixture, "{name}");
        }
    }
}

#[test]
fn the_log_alone_is_enough_to_ask() {
    let asked: LogParams<NotesLog> = serde_json::from_str(r#"{"log":"daemon"}"#).unwrap();
    assert_eq!(asked, LogParams { log: NotesLog::Daemon, workspace: None, lines: None });
    let item = LogItem::Lines { lines: vec!["one".into()] };
    assert_eq!(serde_json::to_string(&item).unwrap(), r#"{"type":"lines","lines":["one"]}"#);
}

#[test]
fn the_logs_of_a_harness_have_their_types_in_the_bindings() {
    let plain = register_logs::<PlainLog, _>(Bindings::new()).files(&Config::new()).unwrap();
    assert!(plain[std::path::Path::new("PlainLog.ts")].contains("= string"));
    let files = register_logs::<NotesLog, _>(Bindings::new()).files(&Config::new()).unwrap();
    let methods = &files[std::path::Path::new("methods.ts")];
    assert!(methods.contains("LogParams<NotesLog>"), "{methods}");
}
