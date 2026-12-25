//! The rules the search group keeps, with kinds as plain words and with the kinds of a harness: every fixture reads back
//! into its types, every type has its TypeScript binding, and the documents explain the kinds.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_remote::{ts::Bindings, Catalog};
use am_search_api::{register, PlainKind, SearchKind};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::{Config, TS};

/// What a harness for notes finds.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(rename_all = "snake_case")]
enum NotesKind {
    /// A page of the notebook.
    Page,
    /// A question asked of the notes.
    Question,
}

impl SearchKind for NotesKind {
    fn examples() -> [NotesKind; 2] {
        [NotesKind::Page, NotesKind::Question]
    }
}

fn catalogs() -> [Catalog; 2] {
    [register::<PlainKind, _>(Catalog::new()), register::<NotesKind, _>(Catalog::new())]
}

#[test]
fn the_group_is_one_documented_method() {
    for catalog in catalogs() {
        assert_eq!((catalog.methods().count(), catalog.streams().count()), (1, 0));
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
fn a_hit_carries_the_word_of_its_kind() {
    let [_, catalog] = catalogs();
    let fixtures: Vec<_> = catalog.fixtures().unwrap().into_iter().collect();
    let told = serde_json::to_string(&fixtures[0].1).unwrap();
    assert!(told.contains(r#""unit":{"key""#) && told.contains(r#""kind":"question""#), "{told}");
    assert!(!told.contains(r#""kind":"""#), "{told}");
}

#[test]
fn the_kinds_of_a_harness_have_their_types_in_the_bindings() {
    let plain = register::<PlainKind, _>(Bindings::new()).files(&Config::new()).unwrap();
    assert!(plain[std::path::Path::new("PlainKind.ts")].contains("= string"));
    let files = register::<NotesKind, _>(Bindings::new()).files(&Config::new()).unwrap();
    let methods = &files[std::path::Path::new("methods.ts")];
    assert!(methods.contains("SearchFound<NotesKind>"), "{methods}");
}
