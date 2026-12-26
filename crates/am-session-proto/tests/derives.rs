//! The optional derives: the JSON Schema and the TypeScript of the protocol name the same tags as its JSON.

#![allow(clippy::unwrap_used, reason = "tests")]

#[cfg(feature = "schema")]
#[test]
fn the_schema_names_every_tag() {
    use am_session_proto::{SessionEvent, SessionInput};
    use serde_json::Value;

    fn tags<T: schemars::JsonSchema>(tag: &str) -> Vec<String> {
        let schema = schemars::schema_for!(T).to_value();
        let variants = schema["oneOf"].as_array().unwrap();
        variants.iter().map(|variant| variant["properties"][tag]["const"].as_str().unwrap().to_owned()).collect()
    }

    assert_eq!(tags::<SessionInput>("type"), ["prompt", "answer", "approve", "cancel"]);
    assert_eq!(
        tags::<SessionEvent>("type"),
        [
            "attached",
            "state",
            "prompt",
            "text",
            "thinking",
            "tool_call",
            "tool_output",
            "tool_done",
            "diff",
            "approval",
            "approved",
            "question",
            "answered",
            "usage",
            "compacting",
            "compact_failed",
            "compacted",
            "notice",
            "turn_end",
        ]
    );

    let schema = schemars::schema_for!(SessionEvent).to_value();
    let outcome = &schema["$defs"]["TurnOutcome"]["oneOf"];
    let outcomes: Vec<&Value> =
        outcome.as_array().unwrap().iter().map(|variant| &variant["properties"]["outcome"]["const"]).collect();
    assert_eq!(outcomes, ["done", "cancelled", "failed"]);
}

#[cfg(feature = "ts")]
#[test]
fn the_typescript_names_every_tag() {
    use am_session_proto::{CallId, SessionEvent, SessionInput};
    use ts_rs::{Config, TS};

    let cfg = Config::new().with_large_int("number");
    let input = SessionInput::decl(&cfg);
    assert!(input.contains(r#"{ "type": "approve", call: CallId, allow: boolean, }"#), "{input}");
    let event = SessionEvent::decl(&cfg);
    assert!(event.contains(r#"{ "type": "turn_end", outcome: TurnOutcome, }"#), "{event}");
    assert_eq!(CallId::decl(&cfg), "type CallId = number;");
}
