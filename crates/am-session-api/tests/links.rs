//! The addresses of units in a session's text, over the table the readers in other languages are held to.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_session_api::{UnitLink, WorkRef, WorkspaceId};
use serde_json::Value;

fn table() -> Value {
    serde_json::from_str(include_str!("../unit-links.json")).unwrap()
}

#[test]
fn an_address_reads_as_its_unit() {
    for case in table()["read"].as_array().unwrap() {
        let text = |name: &str| case[name].as_str().map(str::to_owned);
        let link = UnitLink {
            kind: text("kind").unwrap(),
            key: text("key").unwrap(),
            workspace: text("workspace").map(WorkspaceId),
        };
        let address = text("address").unwrap();
        assert_eq!(UnitLink::read(&address), Some(link.clone()), "{address}");
        assert_eq!(link.to_string() == address, case["written"].as_bool().unwrap(), "{address}: {link}");
    }
}

#[test]
fn what_is_no_address_of_a_unit_is_refused() {
    for address in table()["refused"].as_array().unwrap() {
        assert_eq!(UnitLink::read(address.as_str().unwrap()), None, "{address}");
    }
}

#[test]
fn the_workspace_is_named_only_away_from_home() {
    let workspace = WorkspaceId("handbook".into());
    let unit =
        WorkRef { kind: "section".into(), workspace: workspace.clone(), key: "12".into(), label: "Setup".into() };
    assert_eq!(UnitLink::to(&unit, Some(&workspace)).to_string(), "unit:section/12");
    let away = "unit:section/12?workspace=handbook";
    assert_eq!(UnitLink::to(&unit, Some(&WorkspaceId("other".into()))).to_string(), away);
    assert_eq!(UnitLink::to(&unit, None).to_string(), away);
}
