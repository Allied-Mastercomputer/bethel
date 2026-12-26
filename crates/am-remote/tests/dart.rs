//! The Dart package of a small API: its types, its calls, and what it takes from the package of the shared groups.

#![cfg(feature = "ts")]
#![allow(clippy::unwrap_used, reason = "tests")]

mod api;

use am_remote::dart::{files, DartError, DartPackage};
use am_remote::{Catalog, ErrorDoc, Example, Examples, Group, Kind, Method};
use api::{GetNote, ListNotes, Note, NoteRef, SaveNote, Ticks, NOTES};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

const ALONE: DartPackage<'static> = DartPackage { name: "notes_api", api: "NotesApi", shared: None };

fn notes() -> Catalog {
    Catalog::new().method::<GetNote>().method::<ListNotes>().method::<SaveNote>().stream::<Ticks>()
}

#[track_caller]
fn has(files: &BTreeMap<PathBuf, String>, path: &str, lines: &[&str]) {
    let text = &files[Path::new(path)];
    for line in lines {
        assert!(text.lines().any(|candidate| candidate.trim() == *line), "{line}\n{text}");
    }
}

#[test]
fn every_type_is_a_file_of_the_library() {
    let files = files(&notes(), ALONE).unwrap();
    has(
        &files,
        "lib/src/types/page.dart",
        &[
            "import 'note.dart';",
            "final class Page extends WireObject {",
            "required this.items,",
            "next: fields.maybe('next', readText),",
            "final String? next;",
            "'items': items,",
            "'next': ?next,",
        ],
    );
    has(
        &files,
        "lib/src/types/tick.dart",
        &[
            "sealed class Tick extends WireObject {",
            "return switch (readFields(json).read('type', readText)) {",
            "'snapshot' => TickSnapshot.fromJson(json),",
            "_ => TickUnrecognized(json),",
            "/// One beat.",
            "final class TickBeat extends Tick {",
            "'type': 'beat',",
        ],
    );
    has(&files, "lib/notes_api.dart", &["export 'src/api.dart';", "export 'src/types/note_ref.dart';"]);
    has(&files, "test/fixture_types.dart", &["'note/get': (NoteRef.fromJson, Note.fromJson),"]);
}

#[test]
fn every_group_is_a_class_with_a_function_per_method() {
    let files = files(&notes(), ALONE).unwrap();
    has(
        &files,
        "lib/src/api.dart",
        &[
            "/// The person's notes.",
            "final class NoteApi {",
            "/// Reads one note. An answer never changes it.",
            "/// - `note/not-found`: no note has the number",
            "Future<Note> get(NoteRef params) =>",
            "_remote.call('note/get', params, Note.fromJson);",
            "Future<Page> list() =>",
            "_remote.call('note/list', null, Page.fromJson);",
            "static const noteNotFound = 'note/not-found';",
            "Stream<Tick> ticks() =>",
            "HarnessClockApi get clock => HarnessClockApi(_remote);",
            "NoteApi get note => NoteApi(_remote);",
        ],
    );
}

#[test]
fn what_two_contracts_share_is_taken_from_the_shared_package() {
    let clock = Catalog::new().stream::<Ticks>();
    let package = DartPackage { shared: Some(("clock_api", &clock)), ..ALONE };
    let files = files(&notes(), package).unwrap();
    assert!(!files.contains_key(Path::new("lib/src/types/tick.dart")));
    has(
        &files,
        "lib/src/api.dart",
        &[
            "import 'package:clock_api/clock_api.dart' show HarnessClockApi;",
            "final class NotesApiHarness {",
            "NotesApiHarness get harness => NotesApiHarness(_remote);",
        ],
    );
    has(&files, "lib/notes_api.dart", &["export 'package:clock_api/clock_api.dart';"]);
}

mod other {
    use super::*;

    /// A note of another kind, by the same name.
    #[derive(Debug, Serialize, Deserialize, JsonSchema)]
    pub struct Note {
        /// Its title.
        pub title: String,
    }

    /// Reads one.
    #[derive(JsonSchema)]
    pub struct Read;

    impl Method for Read {
        const NAME: &'static str = "note/read";
        const KIND: Kind = Kind::Query;
        const GROUP: &'static Group = &NOTES;
        const ERRORS: &'static [ErrorDoc] = &[];
        type Params = ();
        type Result = Note;
    }

    impl Examples for Read {
        fn examples() -> Vec<Example<(), Note>> {
            vec![Example::ok("one", (), Note { title: "first".into() })]
        }
    }
}

#[test]
fn a_type_that_differs_from_the_shared_one_hides_it() {
    let shared = Catalog::new().method::<other::Read>();
    let package = DartPackage { shared: Some(("other_api", &shared)), ..ALONE };
    let files = files(&notes(), package).unwrap();
    assert!(files.contains_key(Path::new("lib/src/types/note.dart")));
    has(&files, "lib/notes_api.dart", &["export 'package:other_api/other_api.dart' hide Note;"]);
}

/// A beat of another kind, by the same name.
mod beats {
    use super::*;

    /// One of two.
    #[derive(Debug, Serialize, Deserialize, JsonSchema)]
    #[serde(tag = "type", rename_all = "snake_case")]
    pub enum Tick {
        /// A beat.
        Beat {
            /// How loud.
            loud: bool,
        },
        /// None yet.
        Silence {},
    }

    /// Reads one.
    #[derive(JsonSchema)]
    pub struct Read;

    impl Method for Read {
        const NAME: &'static str = "note/beat";
        const KIND: Kind = Kind::Query;
        const GROUP: &'static Group = &NOTES;
        const ERRORS: &'static [ErrorDoc] = &[];
        type Params = ();
        type Result = Tick;
    }

    impl Examples for Read {
        fn examples() -> Vec<Example<(), Tick>> {
            vec![Example::ok("one", (), Tick::Silence {})]
        }
    }
}

#[test]
fn a_union_that_differs_hides_its_variants_too() {
    let shared = Catalog::new().method::<beats::Read>();
    let package = DartPackage { shared: Some(("beat_api", &shared)), ..ALONE };
    let files = files(&Catalog::new().stream::<Ticks>(), package).unwrap();
    let hide = "export 'package:beat_api/beat_api.dart' hide Tick, TickBeat, TickSilence, TickUnrecognized;";
    has(&files, "lib/notes_api.dart", &[hide]);
}

/// How far a note is.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
enum Stage {
    /// Just made.
    New,
    /// Ready to read.
    Default,
}

/// A colour, by its name or its parts.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
enum Colour {
    /// No colour.
    None,
    /// By its name.
    Named(String),
}

/// What stands in a note.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
enum Part {
    /// Another note.
    Note(Note),
    /// A line.
    Rule,
}

/// What became of a page, with its size.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
struct Fate {
    /// What became of it.
    #[serde(flatten)]
    what: What,
    /// How long it is.
    size: u32,
}

/// What became of it.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "what", rename_all = "snake_case")]
enum What {
    /// It has another name.
    Renamed {
        /// Its new name.
        to: String,
    },
    /// It is gone.
    Gone,
}

/// The number of a book.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
#[serde(transparent)]
struct BookId(u32);

/// Every form at once. The price is in $ and it is [not a link] <b>.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
struct Forms {
    /// How far.
    stage: Stage,
    /// In which colour.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    colour: Option<Colour>,
    /// Its parts.
    parts: Vec<Part>,
    /// By book.
    #[serde(rename = "class")]
    book: Option<BookId>,
    /// Weights by name.
    weights: BTreeMap<String, Option<f64>>,
    /// What became of it.
    fate: Fate,
    /// Anything.
    more: serde_json::Value,
}

/// Reads the forms.
#[derive(JsonSchema)]
struct ReadForms;

impl Method for ReadForms {
    const NAME: &'static str = "note/forms";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = Forms;
}

impl Examples for ReadForms {
    fn examples() -> Vec<Example<NoteRef, Forms>> {
        Vec::new()
    }
}

#[test]
fn every_form_of_a_type_has_its_dart() {
    let files = files(&Catalog::new().method::<ReadForms>(), ALONE).unwrap();
    has(
        &files,
        "lib/src/types/forms.dart",
        &[
            "/// Every form at once. The price is in $ and it is not a link &lt;b>.",
            "stage: fields.read('stage', Stage.fromJson),",
            "colour: fields.maybe('colour', Colour.fromJson),",
            "parts: fields.read('parts', listOf(Part.fromJson)),",
            "class_: fields.maybe('class', BookId.fromJson),",
            "final BookId? class_;",
            "final Map<String, double?> weights;",
            "weights: fields.read('weights', mapOf(orNull(readDouble))),",
            "final Object? more;",
        ],
    );
    has(&files, "lib/src/types/stage.dart", &["new_('new'),", "default_('default'),", "unrecognized('unrecognized');"]);
    has(
        &files,
        "lib/src/types/colour.dart",
        &[
            "'none' => const ColourNone(),",
            "'named' => ColourNamed(under(key, value, readText)),",
            "Object? toJson() => {'named': value};",
            "Object? toJson() => 'none';",
        ],
    );
    has(
        &files,
        "lib/src/types/part.dart",
        &["'note' => PartNote(Note.fromJson(json)),", "Object? toJson() => {'kind': 'note', ...value.toJson()};"],
    );
    // the properties beside a union are in each of its variants
    has(
        &files,
        "lib/src/types/fate.dart",
        &["sealed class Fate extends WireObject {", "required this.to,", "size: fields.read('size', readInt),"],
    );
    assert_eq!(files[Path::new("lib/src/types/fate.dart")].matches("final int size;").count(), 2);
    has(&files, "lib/src/types/book_id.dart", &["extension type const BookId(int value) implements Object {"]);
}

/// A pair, which has no Dart.
#[derive(Debug, Serialize, Deserialize, JsonSchema)]
struct Pair(u8, String);

/// Reads a pair.
#[derive(JsonSchema)]
struct ReadPair;

impl Method for ReadPair {
    const NAME: &'static str = "note/pair";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = Pair;
}

impl Examples for ReadPair {
    fn examples() -> Vec<Example<NoteRef, Pair>> {
        Vec::new()
    }
}

#[test]
fn a_form_without_dart_is_an_error_that_names_it() {
    let refused = files(&Catalog::new().method::<ReadPair>(), ALONE).unwrap_err();
    assert!(matches!(&refused, DartError::Form { at, .. } if at == "Pair"), "{refused}");
}
