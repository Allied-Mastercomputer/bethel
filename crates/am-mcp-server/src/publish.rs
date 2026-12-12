//! A tool definition as clients see it: the schema cut to the portable subset and the annotations of its effect.

use serde_json::{json, Value};

use crate::Effect;

/// Moves the keywords outside the subset the strictest clients accept (type, oneOf, properties, required, boolean
/// additionalProperties, items, enum, const and annotations) into the property's description as words. Such a client
/// turns a whole schema with any of them into `unknown`, and the session then guesses parameter names. The server
/// still checks arguments against the full schema ([`crate::check`]).
pub fn portable(node: &mut Value) {
    let Some(obj) = node.as_object_mut() else { return };
    let mut said = Vec::new();
    for (key, word) in
        [("pattern", "pattern"), ("minLength", "min length"), ("minimum", "≥"), ("minItems", "min items")]
    {
        if let Some(v) = obj.remove(key) {
            let v = v.as_str().map_or_else(|| v.to_string(), str::to_owned);
            said.push(match (key, v.as_str()) {
                ("minLength", "1") => "not empty".to_owned(),
                ("minItems", "1") => "at least one".to_owned(),
                _ => format!("{word} {v}"),
            });
        }
    }
    if !said.is_empty() {
        let extra = format!("({})", said.join(", "));
        let desc =
            obj.get("description").and_then(Value::as_str).map_or_else(|| extra.clone(), |d| format!("{d} {extra}"));
        obj.insert("description".into(), Value::from(desc));
    }
    if let Some(Value::Object(props)) = obj.get_mut("properties") {
        props.values_mut().for_each(portable);
    }
    if let Some(items) = obj.get_mut("items") {
        portable(items);
    }
}

/// The tool `def` (name, description, input schema) as `tools/list` publishes it: its schema cut by [`portable`] and
/// the annotations of `effect` added when there are any.
#[must_use]
pub fn publish(def: &Value, effect: Effect) -> Value {
    let mut tool = def.clone();
    if let Some(schema) = tool.get_mut("inputSchema") {
        portable(schema);
    }
    let hints = effect.annotations();
    if let (Some(obj), false) = (tool.as_object_mut(), hints.is_empty()) {
        obj.insert("annotations".into(), Value::Object(hints));
    }
    tool
}

/// The bytes of a tool a model reads (name, description, input schema), for a byte budget of the tool list.
#[must_use]
pub fn seen_bytes(tool: &Value) -> usize {
    json!({"name": tool["name"], "description": tool["description"], "inputSchema": tool["inputSchema"]})
        .to_string()
        .len()
}

/// `{"jsonrpc": "2.0", "id": …, "result": {"tools": …}}`, the `tools/list` reply.
#[must_use]
pub fn tools_list_reply(id: &Value, tools: &[Value]) -> Value {
    json!({"jsonrpc": "2.0", "id": id, "result": {"tools": tools}})
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The keywords a published schema may hold.
    const ALLOWED: [&str; 12] = [
        "type",
        "oneOf",
        "properties",
        "required",
        "additionalProperties",
        "items",
        "enum",
        "const",
        "description",
        "title",
        "default",
        "examples",
    ];

    fn walk(node: &Value, path: &str) {
        let Some(obj) = node.as_object() else { return };
        for k in obj.keys() {
            assert!(ALLOWED.contains(&k.as_str()), "{path}.{k}");
        }
        for (name, child) in obj.get("properties").and_then(Value::as_object).into_iter().flatten() {
            walk(child, &format!("{path}.{name}"));
        }
        if let Some(items) = obj.get("items") {
            walk(items, &format!("{path}[]"));
        }
    }

    fn def() -> Value {
        json!({"name": "show", "description": "The text of a page.", "inputSchema": {"type": "object", "properties": {
            "id": {"type": "string", "pattern": "^[a-z]+$", "description": "a run"},
            "depth": {"type": "integer", "minimum": 0},
            "pages": {"type": "array", "minItems": 1, "items": {"type": "string", "minLength": 1}}},
            "required": ["id"], "additionalProperties": false}})
    }

    #[test]
    fn the_cut_keeps_the_constraints_as_words() {
        let tool = publish(&def(), Effect::Reads);
        walk(&tool["inputSchema"], "show");
        let props = &tool["inputSchema"]["properties"];
        assert_eq!(props["id"]["description"], "a run (pattern ^[a-z]+$)");
        assert_eq!(props["depth"]["description"], "(≥ 0)");
        assert_eq!(props["pages"]["description"], "(at least one)");
        assert_eq!(props["pages"]["items"]["description"], "(not empty)");
        assert_eq!(tool["annotations"], json!({"readOnlyHint": true, "openWorldHint": false}));
        assert!(publish(&def(), Effect::Spends { destructive: true }).get("annotations").is_none());
    }

    #[test]
    fn the_budget_counts_what_a_model_reads() {
        let tool = publish(&def(), Effect::Reads);
        let seen = seen_bytes(&tool);
        assert!(seen < tool.to_string().len(), "annotations are not read by the model");
        assert_eq!(tools_list_reply(&json!(1), &[tool])["result"]["tools"][0]["name"], "show");
    }
}
