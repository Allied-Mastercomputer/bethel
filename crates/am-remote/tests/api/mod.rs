//! A small API for the tests: notes (a query, a paged list, a command) and a clock stream.

use am_remote::{
    Ending, ErrorCode, Example, Examples, Kind, Method, NoUplink, Risk, Script, Scripts, Stream, WireError,
};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

/// Which note.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct NoteRef {
    pub id: u64,
}

/// A note.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Note {
    pub id: u64,
    pub text: String,
}

/// One page of a list.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Page<T> {
    pub items: Vec<T>,
    pub next: Option<String>,
}

/// What the clock stream yields.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Tick {
    Snapshot { count: u64 },
    Beat { at: u64 },
}

pub struct GetNote;

impl Method for GetNote {
    const NAME: &'static str = "note/get";
    const KIND: Kind = Kind::Query;
    type Params = NoteRef;
    type Result = Note;
}

impl Examples for GetNote {
    fn examples() -> Vec<Example<NoteRef, Note>> {
        vec![
            Example::ok("found", NoteRef { id: 1 }, Note { id: 1, text: "first".into() }),
            Example::error(
                "missing",
                NoteRef { id: 9 },
                WireError::new(ErrorCode::from_static("note/not-found"), "no note 9"),
            ),
        ]
    }
}

pub struct ListNotes;

impl Method for ListNotes {
    const NAME: &'static str = "note/list";
    const KIND: Kind = Kind::Query;
    type Params = ();
    type Result = Page<Note>;
}

impl Examples for ListNotes {
    fn examples() -> Vec<Example<(), Page<Note>>> {
        vec![Example::ok("one", (), Page { items: vec![Note { id: 1, text: "first".into() }], next: None })]
    }
}

pub struct SaveNote;

impl Method for SaveNote {
    const NAME: &'static str = "note/save";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = Note;
    type Result = NoteRef;
}

impl Examples for SaveNote {
    fn examples() -> Vec<Example<Note, NoteRef>> {
        vec![Example::ok("saved", Note { id: 2, text: "second".into() }, NoteRef { id: 2 })]
    }
}

pub struct Ticks;

impl Stream for Ticks {
    const NAME: &'static str = "clock/ticks";
    type Params = ();
    type Item = Tick;
    type Uplink = NoUplink;
}

impl Scripts for Ticks {
    fn scripts() -> Vec<Script<(), Tick>> {
        vec![
            Script::new("beats", (), [Tick::Snapshot { count: 0 }, Tick::Beat { at: 10 }]),
            Script::new("stopped", (), [Tick::Snapshot { count: 3 }]).ending(Ending::End),
        ]
    }
}
