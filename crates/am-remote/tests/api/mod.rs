//! A small API for the tests: notes (a query, a paged list, a command) and a clock stream.

use am_remote::{
    Ending, ErrorCode, ErrorDoc, Example, Examples, Group, Kind, Method, NoUplink, Owner, Place, Risk, Script, Scripts,
    Stream, WireError,
};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

const fn group(title: &'static str, about: &'static str, owner: Owner) -> Group {
    let place = Place::new("notes", "notes-api");
    Group { title, about, owner, contract: place, handlers: place, logic: Place::new("notes", "notes-core") }
}

pub const NOTES: Group = group("Notes", "The person's notes.", Owner::Harness("Notes"));
/// A group every harness has.
pub const CLOCK: Group = group("Clock", "The time on the host.", Owner::Shared);

/// Which note.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct NoteRef {
    /// The note's number.
    pub id: u64,
}

/// A note.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Note {
    /// The note's number.
    pub id: u64,
    /// What it says.
    pub text: String,
}

/// One page of a list.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Page<T> {
    /// The entries of this page.
    pub items: Vec<T>,
    /// Where the next page starts; none on the last.
    pub next: Option<String>,
}

/// What the clock stream yields.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Tick {
    /// The first item: how many beats there were.
    Snapshot {
        /// The beats so far.
        count: u64,
    },
    /// One beat.
    Beat {
        /// The second it came at.
        at: u64,
    },
}

/// Reads one note. An answer never changes it.
#[derive(JsonSchema)]
pub struct GetNote;

impl Method for GetNote {
    const NAME: &'static str = "note/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] =
        &[ErrorDoc::new(ErrorCode::from_static("note/not-found"), "no note has the number")];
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

/// Lists the notes, newest first.
#[derive(JsonSchema)]
pub struct ListNotes;

impl Method for ListNotes {
    const NAME: &'static str = "note/list";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ();
    type Result = Page<Note>;
}

impl Examples for ListNotes {
    fn examples() -> Vec<Example<(), Page<Note>>> {
        vec![Example::ok("one", (), Page { items: vec![Note { id: 1, text: "first".into() }], next: None })]
    }
}

/// Writes a note.
#[derive(JsonSchema)]
pub struct SaveNote;

impl Method for SaveNote {
    const NAME: &'static str = "note/save";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = Note;
    type Result = NoteRef;
}

impl Examples for SaveNote {
    fn examples() -> Vec<Example<Note, NoteRef>> {
        vec![Example::ok("saved", Note { id: 2, text: "second".into() }, NoteRef { id: 2 })]
    }
}

/// Tells each beat of the clock.
#[derive(JsonSchema)]
pub struct Ticks;

impl Stream for Ticks {
    const NAME: &'static str = "harness/clock/ticks";
    const GROUP: &'static Group = &CLOCK;
    const ERRORS: &'static [ErrorDoc] = &[];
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
