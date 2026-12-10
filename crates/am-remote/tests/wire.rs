//! The wire in JSON: every type reads back to the same value, in the shape clients expect.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_remote::{
    Accepted, Cursor, Down, Ending, ErrorCode, Kind, Outcome, Page, PageRequest, Reply, Request, RequestId, Risk,
    RpcId, Script, Seq, StreamId, Up, WireError,
};
use serde::{de::DeserializeOwned, Serialize};
use serde_json::{json, Value};
use std::fmt::Debug;

/// `value` serialises to `expected` and reads back to itself.
fn wire<T: Serialize + DeserializeOwned + PartialEq + Debug>(value: &T, expected: &Value) {
    assert_eq!(&serde_json::to_value(value).unwrap(), expected);
    assert_eq!(&serde_json::from_value::<T>(expected.clone()).unwrap(), value);
}

#[test]
fn a_call_is_an_envelope() {
    wire(&Request { rpc_id: RpcId("r1".into()), args: json!({"id": 1}) }, &json!({"rpc_id": "r1", "args": {"id": 1}}));
    wire(&Reply { rpc_id: RpcId("r1".into()), result: Outcome::Ok(7) }, &json!({"rpc_id": "r1", "result": {"ok": 7}}));
    let error = WireError::new(ErrorCode::METHOD_UNKNOWN, "no method note/drop");
    wire(
        &Reply::<u8> { rpc_id: RpcId("r2".into()), result: Outcome::Error(error.clone()) },
        &json!({"rpc_id": "r2", "result": {"error": {"code": "method/unknown", "message": "no method note/drop"}}}),
    );
    assert_eq!(Outcome::<u8>::from(Err(error.clone())).into_result(), Err(error));
}

#[test]
fn an_error_carries_details_only_when_it_has_them() {
    let error = WireError::new(ErrorCode::from_static("note/conflict"), "stale").with_details(json!({"base": "a"}));
    wire(&error, &json!({"code": "note/conflict", "message": "stale", "details": {"base": "a"}}));
    assert_eq!(error.to_string(), "note/conflict: stale");
    assert_eq!(ErrorCode::INTERNAL.as_str(), "internal");
}

#[test]
fn frames_are_tagged_by_type() {
    let open = Up::<Value, Value>::Open {
        stream: StreamId(1),
        method: "clock/ticks".into(),
        params: json!(null),
        after: None,
    };
    wire(&open, &json!({"type": "open", "stream": 1, "method": "clock/ticks", "params": null}));
    let resume = Up::<Value, Value>::Open {
        stream: StreamId(2),
        method: "clock/ticks".into(),
        params: json!(null),
        after: Some(Seq(4)),
    };
    wire(&resume, &json!({"type": "open", "stream": 2, "method": "clock/ticks", "params": null, "after": 4}));
    wire(&Up::<Value, u8>::Item { stream: StreamId(2), value: 5 }, &json!({"type": "item", "stream": 2, "value": 5}));
    wire(&Up::<Value, Value>::End { stream: StreamId(2) }, &json!({"type": "end", "stream": 2}));
    wire(&Up::<Value, Value>::Cancel { stream: StreamId(2) }, &json!({"type": "cancel", "stream": 2}));

    wire(
        &Down::Item { stream: StreamId(1), seq: Seq::FIRST, value: "a".to_owned() },
        &json!({"type": "item", "stream": 1, "seq": 1, "value": "a"}),
    );
    wire(&Down::<Value>::End { stream: StreamId(1) }, &json!({"type": "end", "stream": 1}));
    wire(
        &Down::<Value>::Error { stream: StreamId(1), error: WireError::new(ErrorCode::INTERNAL, "gone") },
        &json!({"type": "error", "stream": 1, "error": {"code": "internal", "message": "gone"}}),
    );
}

#[test]
fn kinds_name_their_risk() {
    wire(&Kind::Query, &json!({"kind": "query"}));
    wire(&Kind::Command { risk: Risk::Spends }, &json!({"kind": "command", "risk": "spends"}));
    assert_eq!(Kind::Command { risk: Risk::Destructive }.risk(), Some(Risk::Destructive));
    assert_eq!(Kind::Query.risk(), None);
}

#[test]
fn a_script_numbers_its_items_from_one() {
    let script = Script::new("two", (), ["a", "b"]).ending(Ending::End);
    assert_eq!(
        serde_json::to_value(&script).unwrap(),
        json!({
            "name": "two",
            "params": null,
            "items": [{"seq": 1, "value": "a"}, {"seq": 2, "value": "b"}],
            "ending": {"type": "end"},
        })
    );
    assert_eq!(Seq::FIRST.next(), Seq(2));
}

#[test]
fn pages_leave_out_what_they_lack() {
    wire(&PageRequest::default(), &json!({}));
    wire(&PageRequest { cursor: Some(Cursor("c2".into())), limit: Some(20) }, &json!({"cursor": "c2", "limit": 20}));
    wire(&Page { items: vec![1, 2], next: None }, &json!({"items": [1, 2]}));
    wire(&Page { items: vec![3], next: Some(Cursor("c3".into())) }, &json!({"items": [3], "next": "c3"}));
    wire(&Accepted { request_id: RequestId("q1".into()) }, &json!({"request_id": "q1"}));
}
