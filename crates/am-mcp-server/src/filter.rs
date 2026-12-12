//! The line filter in front of an MCP SDK on stdio: each input line is handed to the SDK, answered by the filter, or
//! skipped.

use serde_json::{json, Value};

use crate::CheckError;

/// The protocol versions a server speaks, preferred first.
pub const PROTOCOLS: [&str; 3] = ["2025-06-18", "2025-03-26", "2024-11-05"];

/// What the filter does with one input line.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Line {
    /// A message the SDK handles: the line to forward, `initialize` filled in.
    Forward(String),
    /// The filter's own reply (one compact JSON line).
    Reply(String),
    /// Nothing to do (a blank line).
    Skip,
}

/// A JSON-RPC error reply.
#[must_use]
pub fn error_reply(id: &Value, code: i64, message: &str) -> String {
    json!({"jsonrpc": "2.0", "id": id, "error": {"code": code, "message": message}}).to_string()
}

/// A `tools/call` reply that is a tool error: one text block, `ERROR: <text>`.
#[must_use]
pub fn tool_error_reply(id: &Value, text: &str) -> String {
    let result = json!({"content": [{"type": "text", "text": format!("ERROR: {text}")}], "isError": true});
    json!({"jsonrpc": "2.0", "id": id, "result": result}).to_string()
}

/// Filters one input line (without its line end) for a server that offers `methods` and whose tools are the names
/// `is_tool` accepts.
#[must_use]
pub fn filter(line: &str, methods: &[&str], is_tool: impl Fn(&str) -> bool) -> Line {
    if line.trim().is_empty() {
        return Line::Skip;
    }
    let mut msg: Value = match serde_json::from_str(line) {
        Ok(v) => v,
        Err(e) => return Line::Reply(error_reply(&Value::Null, -32700, &format!("parse error: {e}"))),
    };
    let Some(obj) = msg.as_object_mut() else {
        return Line::Reply(error_reply(&Value::Null, -32600, "invalid request"));
    };
    let method = obj.get("method").and_then(Value::as_str).unwrap_or_default().to_owned();
    let Some(id) = obj.get("id").filter(|v| !v.is_null()).cloned() else {
        // a notification, or a reply to a request of the server's: the SDK's
        return Line::Forward(line.to_owned());
    };
    if method.is_empty() {
        return Line::Forward(line.to_owned());
    }
    if !methods.contains(&method.as_str()) {
        return Line::Reply(error_reply(&id, -32601, &format!("method not found: {method}")));
    }
    if method == "initialize" {
        let params = obj.entry("params").or_insert_with(|| json!({}));
        if let Some(p) = params.as_object_mut() {
            // the SDK negotiates: an unsupported version gets the preferred one
            p.entry("protocolVersion").or_insert_with(|| json!(PROTOCOLS[0]));
            p.entry("capabilities").or_insert_with(|| json!({}));
            p.entry("clientInfo").or_insert_with(|| json!({"name": "unknown", "version": "0"}));
        }
    }
    if method == "tools/call" {
        // what the SDK's call parameters cannot hold is a tool error, not a protocol error
        let params = obj.get("params").cloned().unwrap_or(Value::Null);
        match params.get("name") {
            Some(Value::String(name)) if is_tool(name) => {}
            other => {
                let shown =
                    other.map_or_else(|| "none".into(), |v| v.as_str().map_or_else(|| v.to_string(), str::to_owned));
                return Line::Reply(error_reply(&id, -32602, &format!("unknown tool: {shown}")));
            }
        }
        if params.get("arguments").is_some_and(|a| !a.is_object() && !a.is_null()) {
            return Line::Reply(tool_error_reply(&id, &CheckError::NotObject.to_string()));
        }
    }
    Line::Forward(msg.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    const METHODS: [&str; 4] = ["initialize", "ping", "tools/list", "tools/call"];

    fn run(line: &str) -> Line {
        filter(line, &METHODS, |name| name == "status")
    }

    fn reply(line: &str) -> String {
        match run(line) {
            Line::Reply(text) => text,
            other => format!("{other:?}"),
        }
    }

    #[test]
    fn the_filter_answers_what_an_sdk_would_not() {
        assert_eq!(run("  "), Line::Skip);
        let r = reply("{not json");
        assert!(r.contains("-32700") && r.contains("parse error: key must be a string"), "{r}");
        assert!(reply("[1, 2]").contains("-32600"));
        let r = reply(r#"{"jsonrpc": "2.0", "id": 7, "method": "resources/list"}"#);
        assert!(r.contains("-32601") && r.contains("method not found: resources/list"), "{r}");
        let r = reply(
            r#"{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "status", "arguments": [1]}}"#,
        );
        assert!(r.contains(r#""isError":true"#) && r.contains("ERROR: arguments must be an object"), "{r}");
        let r = reply(
            r#"{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "nope", "arguments": {}}}"#,
        );
        assert!(r.contains("-32602") && r.contains("unknown tool: nope"), "{r}");
        let r = reply(r#"{"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {}}"#);
        assert!(r.contains("unknown tool: none"), "{r}");
    }

    #[test]
    fn the_filter_forwards_the_rest() {
        let Line::Forward(f) = run(r#"{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}"#) else {
            panic!()
        };
        assert!(f.contains("clientInfo") && f.contains("capabilities") && f.contains(PROTOCOLS[0]), "{f}");
        let note = r#"{"jsonrpc": "2.0", "method": "notifications/initialized"}"#;
        assert_eq!(run(note), Line::Forward(note.to_owned()));
        let call = r#"{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"status","arguments":{}}}"#;
        let Line::Forward(f) = run(call) else { panic!() };
        assert_eq!(serde_json::from_str::<Value>(&f).ok(), serde_json::from_str::<Value>(call).ok());
    }
}
