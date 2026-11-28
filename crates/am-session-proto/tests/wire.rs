//! The protocol on the wire: tagged JSON a transport can carry, read back to the same values.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_session_proto::{
    CallId, Change, DiffRow, SessionEvent, SessionId, SessionInfo, SessionInput, SessionState, TurnOutcome, PROTOCOL,
};

#[test]
fn inputs_and_events_are_tagged_json() {
    let input = SessionInput::Approve { call: CallId(3), allow: false };
    let text = serde_json::to_string(&input).unwrap();
    assert_eq!(text, r#"{"type":"approve","call":3,"allow":false}"#);
    assert_eq!(serde_json::from_str::<SessionInput>(&text).unwrap(), input);

    let info = SessionInfo::new(SessionId("s1".into()), "chat").with_model("m");
    let events = vec![
        SessionEvent::Attached { protocol: PROTOCOL, info },
        SessionEvent::State { state: SessionState::Waiting },
        SessionEvent::Diff { call: None, path: "a.md".into(), lines: vec![DiffRow::new(Change::Added, "x")] },
        SessionEvent::TurnEnd { outcome: TurnOutcome::Failed { reason: "exit 1".into() } },
    ];
    let text = serde_json::to_string(&events).unwrap();
    assert!(text.contains(r#"{"type":"state","state":"waiting"}"#), "{text}");
    assert!(text.contains(r#"{"type":"turn_end","outcome":{"outcome":"failed","reason":"exit 1"}}"#), "{text}");
    assert_eq!(serde_json::from_str::<Vec<SessionEvent>>(&text).unwrap(), events);
}
