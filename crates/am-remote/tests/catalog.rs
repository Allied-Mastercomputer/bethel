//! The catalog of a small API and the documents it derives.

#![allow(clippy::unwrap_used, reason = "tests")]

mod api;

use am_remote::{ApiInfo, Catalog, ErrorDoc, Example, Examples, FixtureError, Group, Kind, Method, Risk, SHARED};
use api::{GetNote, ListNotes, Note, NoteRef, SaveNote, Ticks, CLOCK, NOTES};
use schemars::JsonSchema;
use serde_json::{json, Value};

fn catalog() -> Catalog {
    Catalog::new().method::<SaveNote>().method::<GetNote>().method::<ListNotes>().stream::<Ticks>()
}

/// Every `$ref` in `doc` points at a schema inside it.
fn refs_resolve(doc: &Value) {
    fn walk(doc: &Value, node: &Value) {
        match node {
            Value::Object(fields) => {
                if let Some(Value::String(target)) = fields.get("$ref") {
                    let pointer = target.strip_prefix('#').unwrap();
                    assert!(doc.pointer(pointer).is_some(), "{target} points nowhere");
                }
                fields.values().for_each(|value| walk(doc, value));
            }
            Value::Array(items) => items.iter().for_each(|value| walk(doc, value)),
            _ => {}
        }
    }
    walk(doc, doc);
}

#[test]
fn methods_and_streams_come_in_name_order() {
    let catalog = catalog();
    let methods: Vec<_> = catalog.methods().map(|info| (info.name, info.kind)).collect();
    assert_eq!(
        methods,
        [("note/get", Kind::Query), ("note/list", Kind::Query), ("note/save", Kind::Command { risk: Risk::Plain })]
    );
    assert_eq!(catalog.streams().map(|info| info.name).collect::<Vec<_>>(), ["harness/clock/ticks"]);
}

#[test]
#[should_panic(expected = "note/get is in the catalog twice")]
fn a_name_is_taken_once() {
    let _ = Catalog::new().method::<GetNote>().method::<GetNote>();
}

#[test]
fn openapi_posts_each_unary_method() {
    let doc = catalog().openapi(&ApiInfo { title: "Notes", version: "1.0.0", server: "/api" });
    assert_eq!(doc["openapi"], "3.1.0");
    assert_eq!(doc["servers"], json!([{ "url": "/api" }]));
    let paths: Vec<_> = doc["paths"].as_object().unwrap().keys().collect();
    assert_eq!(paths, ["/note/get", "/note/list", "/note/save"]);

    let save = &doc["paths"]["/note/save"]["post"];
    assert_eq!(save["operationId"], "note/save");
    assert_eq!(save["tags"], json!(["note"]));
    assert_eq!((&save["x-kind"], &save["x-risk"]), (&json!("command"), &json!("plain")));
    assert!(doc["paths"]["/note/get"]["post"].get("x-risk").is_none());

    let request = save["requestBody"]["content"]["application/json"]["schema"]["$ref"].as_str().unwrap();
    assert_eq!(request, "#/components/schemas/Request_for_Note");
    let reply = &save["responses"]["200"]["content"]["application/json"]["schema"]["$ref"];
    assert_eq!(reply, "#/components/schemas/Reply_for_NoteRef");
    let request = doc.pointer(request.strip_prefix('#').unwrap()).unwrap();
    assert_eq!(request["properties"]["args"]["$ref"], "#/components/schemas/Note");
    refs_resolve(&doc);
}

#[test]
fn json_schemas_name_the_tags_of_an_enum() {
    let schemas = catalog().json_schemas();
    assert_eq!(schemas.methods["$schema"], "https://json-schema.org/draft/2020-12/schema");
    assert_eq!(schemas.methods["methods"]["note/save"]["risk"], "plain");
    assert_eq!(schemas.methods["methods"]["note/get"]["params"]["$ref"], "#/$defs/NoteRef");
    assert_eq!(schemas.streams["streams"]["harness/clock/ticks"]["uplink"], json!(false));

    let tick = &schemas.streams["$defs"]["Tick"];
    let tags: Vec<_> =
        tick["oneOf"].as_array().unwrap().iter().map(|variant| &variant["properties"]["type"]["const"]).collect();
    assert_eq!(tags, [&json!("snapshot"), &json!("beat")]);
    assert!(schemas.streams["frames"]["up"]["$ref"].is_string());
    refs_resolve(&schemas.methods);
    refs_resolve(&schemas.streams);
}

#[test]
fn fixtures_read_back_into_their_types() {
    let catalog = catalog();
    let fixtures = catalog.fixtures().unwrap();
    assert_eq!(
        fixtures.keys().copied().collect::<Vec<_>>(),
        ["harness/clock/ticks", "note/get", "note/list", "note/save"]
    );
    assert_eq!(fixtures["note/get"]["examples"][1]["result"]["error"]["code"], "note/not-found");
    assert_eq!(
        fixtures["harness/clock/ticks"]["scripts"][0]["items"][1],
        json!({"seq": 2, "value": {"type": "beat", "at": 10}})
    );
    for (name, fixture) in &fixtures {
        assert_eq!(&catalog.reread(name, fixture.clone()).unwrap(), fixture, "{name}");
    }

    let mut broken = fixtures["note/get"].clone();
    broken["examples"][0]["args"]["id"] = json!("one");
    assert!(matches!(catalog.reread("note/get", broken), Err(FixtureError::Invalid { .. })));
    assert!(matches!(catalog.reread("note/drop", json!({})), Err(FixtureError::Unknown(_))));
}
#[test]
fn openapi_tells_what_each_method_does_and_whose_it_is() {
    let doc = catalog().openapi(&ApiInfo { title: "Notes", version: "1.0.0", server: "/api" });
    let get = &doc["paths"]["/note/get"]["post"];
    assert_eq!(get["summary"], "Reads one note");
    let text = get["description"].as_str().unwrap();
    for part in [
        "Reads one note. An answer never changes it.",
        "**Notes**, query.",
        "| `note/not-found` | no note has the number |",
        "| `request/invalid` |",
        "| handlers | `notes / notes-api` |",
    ] {
        assert!(text.contains(part), "{part} is not in:\n{text}");
    }
    assert_eq!(get["x-owner"], "Notes");
    assert_eq!(get["x-errors"], json!(["note/not-found"]));
    assert_eq!(get["x-code"]["logic"], json!({ "repo": "notes", "package": "notes-core" }));
    let content = &get["requestBody"]["content"]["application/json"];
    assert_eq!(content["examples"]["found"]["value"]["args"], json!({ "id": 1 }));
    let reply = &get["responses"]["200"]["content"]["application/json"]["examples"]["missing"]["value"];
    assert_eq!(reply["result"]["error"]["code"], "note/not-found");
}

#[test]
fn the_shared_groups_come_first_and_name_their_streams() {
    let doc = catalog().openapi(&ApiInfo { title: "Notes", version: "1.0.0", server: "/api" });
    assert_eq!(
        doc["x-tagGroups"],
        json!([{ "name": "Shared", "tags": ["harness/clock"] }, { "name": "Notes", "tags": ["note"] }])
    );
    let clock = doc["tags"][0]["description"].as_str().unwrap();
    assert!(clock.contains("- `harness/clock/ticks`: Tells each beat of the clock."), "{clock}");

    let page = catalog().listing("Notes API");
    let (shared, own) = (page.find("## Shared").unwrap(), page.find("## Notes").unwrap());
    assert!(shared < own, "{page}");
    assert!(page.contains("| `note/save` | command | Writes a note |"), "{page}");
    assert!(page.contains("| `harness/clock/ticks` | stream | Tells each beat of the clock |"), "{page}");
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize, JsonSchema)]
struct Bare {
    told: Told,
    left: Told,
    right: Told,
    silent: u32,
    mood: Mood,
}

/// A type with a text.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize, JsonSchema)]
struct Told(u32);

/// A mood.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize, JsonSchema)]
enum Mood {
    Calm,
    Cross,
}

#[derive(JsonSchema)]
struct Silent;

impl Method for Silent {
    const NAME: &'static str = "note/silent";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ();
    type Result = Bare;
}

impl Examples for Silent {
    fn examples() -> Vec<Example<(), Bare>> {
        Vec::new()
    }
}

#[test]
fn what_has_no_text_is_named() {
    assert_eq!(catalog().undocumented(), Vec::<String>::new());
    let gaps = catalog().method::<Silent>().undocumented();
    assert_eq!(
        gaps,
        ["Bare", "Bare.left", "Bare.right", "Bare.silent", "Bare.told", "Mood (its values)", "note/silent"]
    );
}

/// Answers the same call twice.
#[derive(JsonSchema)]
struct Twice;

impl Method for Twice {
    const NAME: &'static str = "note/twice";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = Note;
}

impl Examples for Twice {
    fn examples() -> Vec<Example<NoteRef, Note>> {
        let note = |id: u64, text: &str| Note { id, text: text.into() };
        vec![
            Example::ok("first", NoteRef { id: 1 }, note(1, "first")),
            Example::ok("other", NoteRef { id: 2 }, note(2, "other")),
            Example::ok("again", NoteRef { id: 1 }, note(1, "changed")),
        ]
    }
}

#[test]
fn an_example_no_call_can_reach_is_named() {
    assert_eq!(catalog().repeated_examples().unwrap(), Vec::<String>::new());
    let repeated = catalog().method::<Twice>().repeated_examples().unwrap();
    assert_eq!(repeated, ["note/twice: again has the arguments of first"]);
}

/// Replaces a silent method.
#[derive(JsonSchema)]
struct Leaving;

impl Method for Leaving {
    const NAME: &'static str = "note/leaving";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    const REPLACED_BY: Option<&'static str> = Some("harness/note");
    type Params = ();
    type Result = Bare;
}

impl Examples for Leaving {
    fn examples() -> Vec<Example<(), Bare>> {
        Vec::new()
    }
}

#[test]
fn a_method_to_be_replaced_says_so_and_needs_no_more_text() {
    let catalog = catalog().method::<Leaving>();
    assert_eq!(catalog.undocumented(), Vec::<String>::new());
    let doc = catalog.openapi(&ApiInfo { title: "Notes", version: "1.0.0", server: "/api" });
    let leaving = &doc["paths"]["/note/leaving"]["post"];
    assert_eq!(leaving["deprecated"], true);
    assert!(leaving["description"].as_str().unwrap().contains("by the shared group `harness/note`"));
}

/// Claims a shared name for the harness's own group.
#[derive(JsonSchema)]
struct Posing;

impl Method for Posing {
    const NAME: &'static str = "harness/note/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = Note;
}

impl Examples for Posing {
    fn examples() -> Vec<Example<NoteRef, Note>> {
        Vec::new()
    }
}

#[test]
#[should_panic(expected = "start with harness/")]
fn a_shared_name_needs_a_shared_group() {
    assert!(Posing::NAME.starts_with(SHARED) && NOTES != CLOCK);
    let _ = Catalog::new().method::<Posing>();
}
