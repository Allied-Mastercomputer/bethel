//! The rules the model settings group keeps: every fixture reads back into its types, commands carry a request id, writes
//! carry the revision they are made on, and every type has its TypeScript binding under a unique name.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_model_api::{register, ModelErrorCode};
use am_remote::{ts::Bindings, Catalog, Kind, Risk};
use serde_json::Value;
use ts_rs::Config;

fn catalog() -> Catalog {
    register(Catalog::new())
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
    let catalog = catalog();
    assert_eq!(catalog.methods().count(), 13);
    assert_eq!(catalog.streams().count(), 0);
    assert!(catalog.methods().all(|m| m.name.starts_with("harness/model/")));
}

#[test]
fn every_method_and_field_has_a_text() {
    assert_eq!(catalog().undocumented(), Vec::<String>::new());
}

#[test]
fn every_example_can_be_served() {
    assert_eq!(catalog().repeated_examples().unwrap(), Vec::<String>::new());
}

#[test]
fn every_fixture_reads_back() {
    let catalog = catalog();
    for (name, fixture) in catalog.fixtures().unwrap() {
        assert_eq!(catalog.reread(name, fixture.clone()).unwrap(), fixture, "{name}");
    }
}

#[test]
fn commands_carry_a_request_id() {
    let catalog = catalog();
    let schemas = catalog.json_schemas().methods;
    for info in catalog.methods() {
        let params = properties(&schemas, &schemas["methods"][info.name]["params"]);
        let is_command = matches!(info.kind, Kind::Command { .. });
        assert_eq!(params.contains(&"request_id".to_owned()), is_command, "{}: request_id", info.name);
    }
}

#[test]
fn a_write_names_its_layer_and_the_revision_it_read() {
    let catalog = catalog();
    let schemas = catalog.json_schemas().methods;
    let plain = Kind::Command { risk: Risk::Plain };
    for info in catalog.methods().filter(|info| info.kind == plain) {
        let params = properties(&schemas, &schemas["methods"][info.name]["params"]);
        assert!(["layer", "revision"].iter().all(|k| params.contains(&(*k).to_owned())), "{}", info.name);
    }
}

#[test]
fn error_codes_are_namespaced() {
    for code in ModelErrorCode::ALL {
        let wire = code.code();
        assert!(["runner/", "profile/", "settings/"].iter().any(|p| wire.as_str().starts_with(p)), "{code:?}");
    }
}

#[test]
fn type_names_are_unique() {
    register(Bindings::new()).files(&Config::new()).unwrap();
}
