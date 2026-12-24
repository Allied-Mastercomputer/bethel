//! The rules the projects group keeps: every fixture reads back into its types, commands carry a request id, only
//! trust is more than a plain write, and every type has its TypeScript binding under a unique name.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_project_api::{register, ProjectErrorCode};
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
    assert_eq!(catalog.methods().count(), 10);
    assert_eq!(catalog.streams().count(), 0);
    assert!(catalog.methods().all(|m| m.name.starts_with("harness/project/")));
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
fn only_trust_is_more_than_a_plain_write() {
    let risky: Vec<&str> = catalog()
        .methods()
        .filter(|info| matches!(info.kind, Kind::Command { risk } if risk != Risk::Plain))
        .map(|info| info.name)
        .collect();
    assert_eq!(risky, ["harness/project/trust"]);
}

#[test]
fn error_codes_are_namespaced() {
    for code in ProjectErrorCode::ALL {
        assert!(code.code().as_str().starts_with("project/"), "{code:?}");
    }
}

#[test]
fn type_names_are_unique() {
    register(Bindings::new()).files(&Config::new()).unwrap();
}
