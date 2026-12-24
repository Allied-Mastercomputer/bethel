//! What a method says of itself beside its types: the group it belongs to, who owns the group and where its code is,
//! the errors it answers with, and its text, read from the doc comment of its type.

use crate::{ErrorCode, WireError};
use schemars::{JsonSchema, SchemaGenerator};
use serde_json::Value;
use std::collections::BTreeSet;

/// The first part of a shared method's name.
pub const SHARED: &str = "harness";

/// Who a group of methods belongs to.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Owner {
    /// Every harness: the group is written once and mounted, and its names start with [`SHARED`].
    Shared,
    /// One harness, by the name its users know.
    Harness(&'static str),
}

impl Owner {
    /// The owner as the documents name it.
    #[must_use]
    pub const fn title(self) -> &'static str {
        match self {
            Owner::Shared => "Shared",
            Owner::Harness(name) => name,
        }
    }
}

/// Where code lives: a repository and a package in it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Place {
    pub repo: &'static str,
    pub package: &'static str,
}

impl Place {
    /// Package `package` of `repo`.
    #[must_use]
    pub const fn new(repo: &'static str, package: &'static str) -> Place {
        Place { repo, package }
    }
}

impl std::fmt::Display for Place {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{} / {}", self.repo, self.package)
    }
}

/// The methods of one namespace: what they are for, whose they are, and where their code is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Group {
    /// A short name for a list of groups.
    pub title: &'static str,
    /// What the group is for, in a sentence or two.
    pub about: &'static str,
    pub owner: Owner,
    /// The types and names a client sees.
    pub contract: Place,
    /// What answers a call.
    pub handlers: Place,
    /// What the handlers stand on.
    pub logic: Place,
}

/// An error a method answers with, and when.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ErrorDoc {
    pub code: ErrorCode,
    pub when: &'static str,
}

impl ErrorDoc {
    /// Error `code`, which comes when `when`.
    #[must_use]
    pub const fn new(code: ErrorCode, when: &'static str) -> ErrorDoc {
        ErrorDoc { code, when }
    }
}

/// The errors any method may answer with, from the wire itself.
pub const WIRE_ERRORS: [ErrorDoc; 5] = [
    ErrorDoc::new(ErrorCode::REQUEST_INVALID, "the body is not JSON, or the arguments do not fit the method"),
    ErrorDoc::new(ErrorCode::METHOD_UNKNOWN, "no method or stream has the name"),
    ErrorDoc::new(ErrorCode::METHOD_UNAVAILABLE, "the method is part of the API, and this host does not serve it"),
    ErrorDoc::new(ErrorCode::PROTOCOL_MISMATCH, "the client speaks another version of the wire"),
    ErrorDoc::new(ErrorCode::INTERNAL, "the host failed in a way the client cannot fix"),
];

/// Whether `error` is one the wire or `listed` names.
pub(crate) fn lists(listed: &[ErrorDoc], error: &WireError) -> bool {
    WIRE_ERRORS.iter().chain(listed).any(|doc| doc.code == error.code)
}

/// The text of a method: the doc comment of its type, a paragraph per line.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Text {
    /// The first sentence.
    pub summary: String,
    /// The whole comment.
    pub description: String,
}

impl Text {
    /// The doc comment of `T`; empty when it has none.
    #[must_use]
    pub fn of<T: JsonSchema>() -> Text {
        let schema = SchemaGenerator::default().into_root_schema_for::<T>();
        let comment = schema.get("description").and_then(Value::as_str).unwrap_or_default();
        let description = comment
            .split("\n\n")
            .map(|paragraph| paragraph.split_whitespace().collect::<Vec<_>>().join(" "))
            .collect::<Vec<_>>()
            .join("\n\n");
        Text { summary: first_sentence(&description).to_owned(), description }
    }
}

/// `text` up to the first full stop that ends a sentence.
fn first_sentence(text: &str) -> &str {
    let paragraph = text.split("\n\n").next().unwrap_or_default();
    paragraph.find(". ").map_or(paragraph, |end| &paragraph[..=end]).trim_end_matches('.')
}

/// What has no text in the schema of a method or stream, walked from its types into every definition they use.
pub(crate) struct Gaps<'a> {
    definitions: &'a Value,
    seen: BTreeSet<String>,
    pub found: BTreeSet<String>,
}

impl<'a> Gaps<'a> {
    /// A walk over schemas whose references point into `document`'s `$defs`.
    pub fn new(document: &'a Value) -> Gaps<'a> {
        Gaps { definitions: &document["$defs"], seen: BTreeSet::new(), found: BTreeSet::new() }
    }

    /// Looks at `schema`, named `at` in the report.
    pub fn walk(&mut self, at: &str, schema: &Value) {
        if let Some(name) = schema["$ref"].as_str().and_then(|r| r.strip_prefix("#/$defs/")) {
            if self.seen.insert(name.to_owned()) {
                let definition = &self.definitions[name];
                if !described(definition) {
                    self.found.insert(name.to_owned());
                }
                self.walk(name, definition);
            }
            return;
        }
        self.fields(at, schema);
        if schema["enum"].as_array().is_some_and(|values| values.len() > 1) {
            self.found.insert(format!("{at} (its values)"));
        }
        for key in ["oneOf", "anyOf", "allOf"] {
            let several = schema[key].as_array().filter(|_| key == "oneOf");
            for (i, case) in schema[key].as_array().into_iter().flatten().enumerate() {
                let label = variant(case).unwrap_or_else(|| i.to_string());
                let bare = case.get("$ref").is_none() && case["type"] != "null";
                if several.is_some() && bare && !described(case) {
                    self.found.insert(format!("{at}::{label}"));
                }
                self.walk(&if key == "oneOf" { format!("{at}::{label}") } else { at.to_owned() }, case);
            }
        }
        self.walk_if(at, &schema["items"]);
        self.walk_if(at, &schema["additionalProperties"]);
        for item in schema["prefixItems"].as_array().into_iter().flatten() {
            self.walk(at, item);
        }
    }

    fn walk_if(&mut self, at: &str, schema: &Value) {
        if schema.is_object() {
            self.walk(at, schema);
        }
    }

    /// Each field needs a text of its own, unless its type has one and no other field here is of that type.
    fn fields(&mut self, at: &str, schema: &Value) {
        let Some(fields) = schema["properties"].as_object() else { return };
        let types: Vec<Option<&str>> = fields.values().map(reference).collect();
        for ((name, field), kind) in fields.iter().zip(&types) {
            let tag = field.get("const").is_some();
            let told = kind.is_some_and(|k| {
                described(&self.definitions[k]) && types.iter().filter(|other| **other == Some(k)).count() == 1
            });
            if !tag && !told && !described(field) {
                self.found.insert(format!("{at}.{name}"));
            }
            self.walk(&format!("{at}.{name}"), field);
        }
    }
}

fn described(schema: &Value) -> bool {
    schema["description"].as_str().is_some_and(|text| !text.trim().is_empty())
}

/// The definition a field is of, directly, optionally or as a list.
fn reference(field: &Value) -> Option<&str> {
    field["$ref"]
        .as_str()
        .or_else(|| field["items"]["$ref"].as_str())
        .or_else(|| field["anyOf"].as_array()?.iter().find_map(|case| case["$ref"].as_str()))
        .and_then(|r| r.strip_prefix("#/$defs/"))
}

/// The name of an enum's case: its constant, its tag, or its only field.
fn variant(case: &Value) -> Option<String> {
    let text = |value: &Value| value.as_str().map(str::to_owned);
    if let Some(name) = case.get("const").and_then(text) {
        return Some(name);
    }
    let fields = case["properties"].as_object()?;
    fields.values().find_map(|field| field.get("const").and_then(text)).or_else(|| fields.keys().next().cloned())
}

#[cfg(test)]
mod tests {
    use super::first_sentence;

    #[test]
    fn a_summary_is_the_first_sentence() {
        assert_eq!(first_sentence("Lists the notes. Newest first."), "Lists the notes");
        assert_eq!(first_sentence("Lists the notes (see a.b)."), "Lists the notes (see a.b)");
        assert_eq!(first_sentence("One.\n\nTwo."), "One");
    }
}
