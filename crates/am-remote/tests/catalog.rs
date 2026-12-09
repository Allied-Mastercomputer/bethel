//! The catalog of a small API and the documents it derives.

#![allow(clippy::unwrap_used, reason = "tests")]

mod api;

use am_remote::{ApiInfo, Catalog, FixtureError, Kind, Risk};
use api::{GetNote, ListNotes, SaveNote, Ticks};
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
    assert_eq!(catalog.streams().map(|info| info.name).collect::<Vec<_>>(), ["clock/ticks"]);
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
    assert_eq!(schemas.streams["streams"]["clock/ticks"]["uplink"], json!(false));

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
    assert_eq!(fixtures.keys().copied().collect::<Vec<_>>(), ["clock/ticks", "note/get", "note/list", "note/save"]);
    assert_eq!(fixtures["note/get"]["examples"][1]["result"]["error"]["code"], "note/not-found");
    assert_eq!(
        fixtures["clock/ticks"]["scripts"][0]["items"][1],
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
