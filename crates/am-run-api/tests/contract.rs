//! The rules the runs group keeps, with a harness that adds nothing and with one that adds fields of its own: every fixture
//! reads back into its types, commands carry a request id, and every type has its TypeScript binding under a unique name.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_remote::{ts::Bindings, Catalog, Kind, Risk};
use am_run_api::{register, Plain, RunErrorCode, RunParts};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use ts_rs::{Config, TS};

/// What a harness for notes adds.
struct Notes;

/// The kind of work.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
struct NotesRow {
    /// `write` or `check`.
    pipeline: String,
}

/// What a check found.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
struct NotesStep {
    /// One line each.
    findings: Vec<String>,
}

/// What a run came to.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
struct NotesDetail {
    /// The question it waits with.
    question: Option<String>,
}

impl RunParts for Notes {
    type Row = NotesRow;
    type Step = NotesStep;
    type Detail = NotesDetail;

    fn row() -> NotesRow {
        NotesRow { pipeline: "write".into() }
    }

    fn step() -> NotesStep {
        NotesStep { findings: vec!["two dates".into()] }
    }

    fn detail() -> NotesDetail {
        NotesDetail { question: Some("Which date is right?".into()) }
    }
}

fn catalogs() -> [Catalog; 2] {
    [register::<Plain, _>(Catalog::new()), register::<Notes, _>(Catalog::new())]
}

/// The property names of a method's params or result in the methods schema.
fn properties(schemas: &Value, schema: &Value) -> Vec<String> {
    let schema = match schema["$ref"].as_str() {
        Some(target) => schemas.pointer(target.strip_prefix('#').unwrap()).unwrap(),
        None => schema,
    };
    schema["properties"].as_object().map_or_else(Vec::new, |props| props.keys().cloned().collect())
}

#[test]
fn the_group_has_every_method() {
    for catalog in catalogs() {
        assert_eq!((catalog.methods().count(), catalog.streams().count()), (4, 1));
        assert!(catalog.methods().all(|m| m.name.starts_with("harness/run/")));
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
fn commands_carry_a_request_id_and_say_their_risk() {
    let [catalog, _] = catalogs();
    let schemas = catalog.json_schemas().methods;
    for info in catalog.methods() {
        let params = properties(&schemas, &schemas["methods"][info.name]["params"]);
        let is_command = matches!(info.kind, Kind::Command { .. });
        assert_eq!(params.contains(&"request_id".to_owned()), is_command, "{}: request_id", info.name);
    }
    let risk = |name| catalog.methods().find(|m| m.name == name).unwrap().kind;
    assert_eq!(risk("harness/run/cancel"), Kind::Command { risk: Risk::Destructive });
    assert_eq!(risk("harness/run/resume"), Kind::Command { risk: Risk::Spends });
}

#[test]
fn error_codes_are_namespaced() {
    for code in RunErrorCode::ALL {
        assert!(code.code().as_str().starts_with("run/"), "{code:?}");
    }
}

#[test]
fn the_parts_of_a_harness_have_their_types_in_the_bindings() {
    register::<Plain, _>(Bindings::new()).files(&Config::new()).unwrap();
    let files = register::<Notes, _>(Bindings::new()).files(&Config::new()).unwrap();
    let methods = &files[std::path::Path::new("methods.ts")];
    assert!(methods.contains("RunView<NotesRow, NotesStep, NotesDetail>"), "{methods}");
}
