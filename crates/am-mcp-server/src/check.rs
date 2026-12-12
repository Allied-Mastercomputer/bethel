//! Arguments checked against a tool's full input schema: the object's properties (unknown and missing ones), each
//! value's type, `pattern`, `enum`, `minimum`, `minItems` and `items`, and objects inside, at any depth. A string
//! argument is never blank unless its schema says `minLength: 0`. Each refusal is the tool error's text the calling
//! model reads.

use regex::Regex;
use serde_json::{Map, Value};

/// Why arguments do not fit a tool's schema; the message names the argument and what to give.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[non_exhaustive]
pub enum CheckError {
    /// The arguments are no JSON object.
    #[error("arguments must be an object")]
    NotObject,
    /// The argument names the schema lacks, comma-separated.
    #[error("unknown argument(s): {0}")]
    UnknownArgs(String),
    /// A required argument is not given.
    #[error("missing argument: {0}")]
    Missing(String),
    /// The argument has another JSON type than its schema's `kind`.
    #[error("{key} must be {} {kind}", article(kind))]
    WrongType {
        /// The argument.
        key: String,
        /// The type its schema names.
        kind: String,
    },
    /// A string argument is blank.
    #[error("{0} is empty")]
    Empty(String),
    /// A string argument does not match its pattern.
    #[error("{key} {text:?} does not match {pattern}")]
    NoMatch {
        /// The argument.
        key: String,
        /// What was given.
        text: String,
        /// The pattern.
        pattern: String,
    },
    /// The argument is none of its choices, comma-separated.
    #[error("{key} must be one of {choices}")]
    NotOneOf {
        /// The argument.
        key: String,
        /// The choices.
        choices: String,
    },
    /// A number below its minimum.
    #[error("{key} must be ≥ {min}")]
    Below {
        /// The argument.
        key: String,
        /// The minimum.
        min: i64,
    },
    /// A list with fewer items than its minimum.
    #[error("{key} must have at least {min} item(s)")]
    TooFew {
        /// The argument.
        key: String,
        /// The fewest items.
        min: u64,
    },
    /// The schema's pattern is no regular expression: the tool definition is wrong, not the call.
    #[error("the schema of {key} has a pattern that is no regular expression: {pattern}")]
    BadPattern {
        /// The argument.
        key: String,
        /// The pattern.
        pattern: String,
    },
}

/// The article before a type name in a message.
fn article(kind: &str) -> &'static str {
    if kind.starts_with(['a', 'e', 'i', 'o', 'u']) {
        "an"
    } else {
        "a"
    }
}

/// Checks `args` against a tool's input `schema` and returns them as an object.
pub fn check(schema: &Value, args: &Value) -> Result<Map<String, Value>, CheckError> {
    let Value::Object(map) = args else { return Err(CheckError::NotObject) };
    object(schema, map, "")?;
    Ok(map.clone())
}

/// The name of `key` inside the value at `at` (empty at the top).
fn path(at: &str, key: &str) -> String {
    if at.is_empty() {
        key.to_owned()
    } else {
        format!("{at}.{key}")
    }
}

/// Checks an object's properties against `schema`.
fn object(schema: &Value, args: &Map<String, Value>, at: &str) -> Result<(), CheckError> {
    let none = Map::new();
    let props = schema.get("properties").and_then(Value::as_object).unwrap_or(&none);
    if schema.get("additionalProperties") == Some(&Value::Bool(false)) {
        let mut extra: Vec<String> = args.keys().filter(|k| !props.contains_key(*k)).map(|k| path(at, k)).collect();
        if !extra.is_empty() {
            extra.sort();
            return Err(CheckError::UnknownArgs(extra.join(", ")));
        }
    }
    for key in schema.get("required").and_then(Value::as_array).into_iter().flatten().filter_map(Value::as_str) {
        if !args.contains_key(key) {
            return Err(CheckError::Missing(path(at, key)));
        }
    }
    for (key, value) in args {
        if let Some(rule) = props.get(key) {
            one(rule, value, &path(at, key))?;
        }
    }
    Ok(())
}

/// Whether `value` has the JSON type `kind` (an unknown type name takes any value).
fn has_type(value: &Value, kind: &str) -> bool {
    match kind {
        "string" => value.is_string(),
        "integer" => value.is_i64() || value.is_u64(),
        "number" => value.is_number(),
        "boolean" => value.is_boolean(),
        "array" => value.is_array(),
        "object" => value.is_object(),
        "null" => value.is_null(),
        _ => true,
    }
}

/// Checks one value against its `rule`; `key` names it in the messages.
fn one(rule: &Value, value: &Value, key: &str) -> Result<(), CheckError> {
    if let Some(kind) = rule.get("type").and_then(Value::as_str) {
        if !has_type(value, kind) {
            return Err(CheckError::WrongType { key: key.to_owned(), kind: kind.to_owned() });
        }
    }
    if let Some(choices) = rule.get("enum").and_then(Value::as_array) {
        if !choices.contains(value) {
            let names: Vec<String> =
                choices.iter().map(|c| c.as_str().map_or_else(|| c.to_string(), str::to_owned)).collect();
            return Err(CheckError::NotOneOf { key: key.to_owned(), choices: names.join(", ") });
        }
    }
    match value {
        Value::String(text) => string(rule, text, key),
        Value::Number(n) => match (rule.get("minimum").and_then(Value::as_i64), n.as_i64()) {
            (Some(min), Some(v)) if v < min => Err(CheckError::Below { key: key.to_owned(), min }),
            _ => Ok(()),
        },
        Value::Array(items) => {
            if let Some(min) = rule.get("minItems").and_then(Value::as_u64) {
                if u64::try_from(items.len()).unwrap_or(u64::MAX) < min {
                    return Err(CheckError::TooFew { key: key.to_owned(), min });
                }
            }
            match rule.get("items") {
                Some(item_rule) => {
                    items.iter().enumerate().try_for_each(|(i, item)| one(item_rule, item, &format!("{key}[{i}]")))
                }
                None => Ok(()),
            }
        }
        Value::Object(map) if rule.get("properties").is_some() => object(rule, map, key),
        _ => Ok(()),
    }
}

/// Checks a string: not blank (unless the rule allows it with `minLength: 0`), and matching its pattern.
fn string(rule: &Value, text: &str, key: &str) -> Result<(), CheckError> {
    let may_be_blank = rule.get("minLength").and_then(Value::as_u64) == Some(0);
    if !may_be_blank && text.trim().is_empty() {
        return Err(CheckError::Empty(key.to_owned()));
    }
    if let Some(pattern) = rule.get("pattern").and_then(Value::as_str) {
        let re = Regex::new(pattern)
            .map_err(|_| CheckError::BadPattern { key: key.to_owned(), pattern: pattern.to_owned() })?;
        if !re.is_match(text) {
            return Err(CheckError::NoMatch {
                key: key.to_owned(),
                text: text.to_owned(),
                pattern: pattern.to_owned(),
            });
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn schema() -> Value {
        json!({"type": "object", "properties": {
            "id": {"type": "string", "pattern": "^[a-z]+-[0-9]+$"},
            "answer": {"type": "string", "enum": ["accept", "reject"]},
            "depth": {"type": "integer", "minimum": 1},
            "pages": {"type": "array", "items": {"type": "string"}, "minItems": 1},
            "edits": {"type": "array", "items": {"type": "object", "properties": {
                "file": {"type": "string"}, "why": {"type": "string"}}, "required": ["file"], "additionalProperties": false}},
            "dry": {"type": "boolean"}},
            "required": ["id"], "additionalProperties": false})
    }

    fn refused(args: &Value) -> String {
        check(&schema(), args).map_or_else(|e| e.to_string(), |_| "OK".into())
    }

    #[test]
    fn good_arguments_come_back_as_an_object() {
        let args = json!({"id": "run-1", "answer": "accept", "depth": 2, "pages": ["a/"], "edits": [{"file": "f"}], "dry": true});
        assert_eq!(check(&schema(), &args).map(Value::Object), Ok(args));
    }

    #[test]
    fn each_refusal_names_the_argument() {
        assert_eq!(check(&schema(), &json!([1])), Err(CheckError::NotObject));
        assert_eq!(refused(&json!({"id": "run-1", "zeta": 1, "alpha": 2})), "unknown argument(s): alpha, zeta");
        assert_eq!(refused(&json!({})), "missing argument: id");
        assert_eq!(refused(&json!({"id": 3})), "id must be a string");
        assert_eq!(refused(&json!({"id": "run-1", "depth": "x"})), "depth must be an integer");
        assert_eq!(refused(&json!({"id": "  "})), "id is empty");
        assert_eq!(refused(&json!({"id": "Run 1"})), r#"id "Run 1" does not match ^[a-z]+-[0-9]+$"#);
        assert_eq!(refused(&json!({"id": "run-1", "answer": "maybe"})), "answer must be one of accept, reject");
        assert_eq!(refused(&json!({"id": "run-1", "depth": 0})), "depth must be ≥ 1");
        assert_eq!(refused(&json!({"id": "run-1", "pages": []})), "pages must have at least 1 item(s)");
        assert_eq!(refused(&json!({"id": "run-1", "pages": ["a", ""]})), "pages[1] is empty");
        assert_eq!(refused(&json!({"id": "run-1", "edits": [{"why": "w"}]})), "missing argument: edits[0].file");
        assert_eq!(
            refused(&json!({"id": "run-1", "edits": [{"file": "f", "x": 1}]})),
            "unknown argument(s): edits[0].x"
        );
    }

    #[test]
    fn min_length_zero_allows_a_blank_string() {
        let schema = json!({"properties": {"new": {"type": "string", "minLength": 0}, "old": {"type": "string"}}});
        assert!(check(&schema, &json!({"new": "", "old": "x"})).is_ok());
        assert_eq!(check(&schema, &json!({"old": ""})), Err(CheckError::Empty("old".into())));
    }

    #[test]
    fn a_wrong_pattern_is_the_schemas_fault() {
        let schema = json!({"properties": {"a": {"type": "string", "pattern": "("}}});
        assert!(matches!(check(&schema, &json!({"a": "x"})), Err(CheckError::BadPattern { .. })));
    }
}
