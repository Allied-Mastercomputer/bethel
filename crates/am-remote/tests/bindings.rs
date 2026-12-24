//! The TypeScript bindings of a small API.

#![cfg(feature = "ts")]
#![allow(clippy::unwrap_used, reason = "tests")]

mod api;

use am_remote::ts::{BindingError, Bindings, Register};
use am_remote::{ErrorDoc, Example, Examples, Group, Kind, Method};
use api::{GetNote, ListNotes, SaveNote, Ticks, NOTES};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use ts_rs::Config;

fn files(bindings: &Bindings) -> Result<BTreeMap<PathBuf, String>, BindingError> {
    bindings.files(&Config::new().with_large_int("number").with_import_extension(Some("ts")))
}

#[test]
fn every_type_gets_a_file_and_the_table_names_them() {
    let bindings = Bindings::new().method::<SaveNote>().method::<GetNote>().method::<ListNotes>().stream::<Ticks>();
    let files = files(&bindings).unwrap();
    for name in ["Note.ts", "NoteRef.ts", "Page.ts", "Tick.ts", "Request.ts", "Reply.ts", "Up.ts", "Down.ts", "Kind.ts"]
    {
        assert!(files.contains_key(Path::new(name)), "{name}");
    }
    let note = &files[Path::new("Note.ts")];
    assert!(note.contains("id: number,") && note.contains("What it says."), "{note}");

    let methods = &files[Path::new("methods.ts")];
    for line in [
        r#"import type { Page } from "./Page.ts";"#,
        "  /** Lists the notes, newest first. */",
        r#"  "note/list": { params: null; result: Page<Note> };"#,
        r#"  "note/get": { kind: "query" },"#,
        r#"  "note/save": { kind: "command", risk: "plain" },"#,
        "} as const satisfies { readonly [M in keyof Methods]: Kind };",
        r#"  "harness/clock/ticks": { params: null; item: Tick; uplink: never };"#,
    ] {
        assert!(methods.lines().any(|candidate| candidate == line), "{line}\n{methods}");
    }

    let index = &files[Path::new("index.ts")];
    assert!(index.contains(r#"export type * from "./Up.ts";"#));
    assert!(index.ends_with("export * from \"./methods.ts\";\n"));
}

mod other {
    use schemars::JsonSchema;
    use serde::{Deserialize, Serialize};

    /// A second type of the same name as [`super::api::Note`].
    #[derive(Serialize, Deserialize, JsonSchema, ts_rs::TS)]
    pub struct Note {
        pub title: String,
    }
}

/// Which other note.
#[derive(Serialize, Deserialize, JsonSchema, ts_rs::TS)]
struct OtherRef;

/// Reads another note.
#[derive(JsonSchema)]
struct GetOther;

impl Method for GetOther {
    const NAME: &'static str = "other/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = OtherRef;
    type Result = other::Note;
}

impl Examples for GetOther {
    fn examples() -> Vec<Example<OtherRef, other::Note>> {
        vec![Example::ok("found", OtherRef, other::Note { title: "t".into() })]
    }
}

#[test]
fn two_types_of_one_name_are_refused() {
    let bindings = Bindings::new().method::<GetNote>().method::<GetOther>();
    assert!(matches!(files(&bindings), Err(BindingError::Collision(path)) if path == Path::new("Note.ts")));
}
