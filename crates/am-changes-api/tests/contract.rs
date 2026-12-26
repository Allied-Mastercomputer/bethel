//! The rules the changes group keeps, with a harness that adds nothing and with one that adds changes of its own: every
//! fixture reads back into its types, and every type has its TypeScript binding under a unique name.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_changes_api::{register, ChangeParts, PlainChanges};
use am_remote::{ts::Bindings, Catalog};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::{Config, TS};

/// What a harness for notes adds.
struct Notes;

/// A change of a note.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
enum NotesChange {
    /// The text of a note changed.
    Note {
        /// Its number.
        n: u32,
    },
}

/// A note came out.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
struct NotesNews {
    /// Its number.
    published: u32,
}

impl ChangeParts for Notes {
    type Own = NotesChange;
    type News = NotesNews;

    fn own() -> Option<NotesChange> {
        Some(NotesChange::Note { n: 2 })
    }

    fn news() -> Option<NotesNews> {
        Some(NotesNews { published: 2 })
    }
}

fn catalogs() -> [Catalog; 2] {
    [register::<PlainChanges, _>(Catalog::new()), register::<Notes, _>(Catalog::new())]
}

#[test]
fn the_group_is_one_documented_stream_and_its_news() {
    for catalog in catalogs() {
        assert_eq!((catalog.methods().count(), catalog.streams().count()), (1, 1));
        assert_eq!(catalog.undocumented(), Vec::<String>::new());
        assert_eq!(catalog.repeated_examples().unwrap(), Vec::<String>::new());
    }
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
fn the_changes_of_a_harness_have_their_types_in_the_bindings() {
    register::<PlainChanges, _>(Bindings::new()).files(&Config::new()).unwrap();
    let files = register::<Notes, _>(Bindings::new()).files(&Config::new()).unwrap();
    let methods = &files[std::path::Path::new("methods.ts")];
    assert!(methods.contains("ChangeItem<NotesChange>"), "{methods}");
    assert!(methods.contains("News<NotesNews>"), "{methods}");
}
