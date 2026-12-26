//! What the types of a contract are, read from their JSON schemas: the few forms serde gives them.

use super::DartError;
use serde_json::{Map, Value};
use std::collections::{BTreeMap, BTreeSet};

/// Where a definition is referred to.
const DEFS: &str = "#/$defs/";

/// A type as a property has it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) enum Type {
    Text,
    Whole,
    Number,
    Flag,
    /// Any JSON.
    Any,
    List(Box<Type>),
    Map(Box<Type>),
    Nullable(Box<Type>),
    /// A definition, by its name in the contract.
    Named(String),
}

/// A property of an object.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Field {
    pub(super) wire: String,
    pub(super) text: String,
    pub(super) of: Type,
    /// Whether it is always on the wire.
    pub(super) required: bool,
}

/// What a variant of a union carries.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) enum Body {
    /// Its own properties, beside the tag.
    Fields(Vec<Field>),
    /// The properties of another definition, beside the tag.
    Spread(String),
    /// One value, under the word of the variant.
    Under(Type),
    /// Nothing: the word alone.
    Word,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Variant {
    pub(super) wire: String,
    pub(super) text: String,
    pub(super) body: Body,
}

/// A definition.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) enum Shape {
    Object(Vec<Field>),
    /// Words, each with its text.
    Words(Vec<(String, String)>),
    /// A text or a number with a type of its own.
    Own(Type),
    /// Another name of a type.
    Alias(Type),
    /// One of several, told apart by the property `tag`, or without one by the only key there is.
    Union {
        tag: Option<String>,
        variants: Vec<Variant>,
    },
}

/// A definition with its text.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Definition {
    pub(super) text: String,
    pub(super) shape: Shape,
}

fn text(schema: &Value) -> String {
    schema["description"].as_str().unwrap_or_default().to_owned()
}

fn refused<T>(at: &str, schema: &Value) -> Result<T, DartError> {
    Err(DartError::Form { at: at.to_owned(), schema: schema.to_string() })
}

/// The type `schema` is, as a property or an item has it.
pub(super) fn type_of(at: &str, schema: &Value) -> Result<Type, DartError> {
    if let Some(name) = schema["$ref"].as_str().and_then(|to| to.strip_prefix(DEFS)) {
        return Ok(Type::Named(name.to_owned()));
    }
    if let Some([one, other]) = schema["anyOf"].as_array().map(Vec::as_slice) {
        for (some, none) in [(one, other), (other, one)] {
            if none["type"] == "null" {
                return Ok(Type::Nullable(Box::new(type_of(at, some)?)));
            }
        }
    }
    let kind = match &schema["type"] {
        Value::String(kind) => kind.as_str(),
        Value::Array(kinds) => match (kinds.as_slice(), schema.as_object()) {
            ([Value::String(some), Value::String(none)], Some(rest)) if none == "null" => {
                let mut some_of = rest.clone();
                some_of.insert("type".into(), some.as_str().into());
                return Ok(Type::Nullable(Box::new(type_of(at, &Value::Object(some_of))?)));
            }
            _ => return refused(at, schema),
        },
        _ => {
            let says_nothing =
                |fields: &Map<String, Value>| fields.keys().all(|key| key == "description" || key == "default");
            return if schema == &Value::Bool(true) || schema.as_object().is_some_and(says_nothing) {
                Ok(Type::Any)
            } else {
                refused(at, schema)
            };
        }
    };
    match kind {
        "string" => Ok(Type::Text),
        "integer" => Ok(Type::Whole),
        "number" => Ok(Type::Number),
        "boolean" => Ok(Type::Flag),
        // what takes nothing takes null
        "null" => Ok(Type::Any),
        "array" if schema.get("prefixItems").is_none() => {
            Ok(Type::List(Box::new(schema.get("items").map_or(Ok(Type::Any), |of| type_of(at, of))?)))
        }
        "object" if schema.get("properties").is_none() => match &schema["additionalProperties"] {
            Value::Null | Value::Bool(true) => Ok(Type::Map(Box::new(Type::Any))),
            Value::Bool(false) => refused(at, schema),
            of => Ok(Type::Map(Box::new(type_of(at, of)?))),
        },
        _ => refused(at, schema),
    }
}

/// The properties of an object, but for `tag`.
fn fields(at: &str, schema: &Value, tag: Option<&str>) -> Result<Vec<Field>, DartError> {
    let required: BTreeSet<&str> =
        schema["required"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
    let all = schema["properties"].as_object().into_iter().flatten();
    all.filter(|(name, _)| tag != Some(name))
        .map(|(name, of)| {
            Ok(Field {
                wire: name.clone(),
                text: text(of),
                of: type_of(&format!("{at}.{name}"), of)?,
                required: required.contains(name.as_str()),
            })
        })
        .collect()
}

/// The words a schema of a text allows, when it allows only some.
fn words(schema: &Value) -> Option<Vec<(String, String)>> {
    if let Some(word) = schema["const"].as_str() {
        return Some(vec![(word.to_owned(), text(schema))]);
    }
    let words = schema["enum"].as_array()?;
    words.iter().map(|word| Some((word.as_str()?.to_owned(), String::new()))).collect()
}

/// The word `variant` has in the property `tag`.
fn tagged<'a>(variant: &'a Value, tag: &str) -> Option<&'a str> {
    variant["properties"][tag]["const"].as_str()
}

fn union(at: &str, all: &[Value]) -> Result<Shape, DartError> {
    if let Some(words) = all.iter().map(words).collect::<Option<Vec<_>>>() {
        return Ok(Shape::Words(words.concat()));
    }
    let candidates = all.first().and_then(|first| first["properties"].as_object());
    let tag = candidates.into_iter().flat_map(Map::keys).find(|tag| all.iter().all(|one| tagged(one, tag).is_some()));
    let mut variants = Vec::new();
    for schema in all {
        if let Some(tag) = tag {
            let wire = tagged(schema, tag).unwrap_or_default().to_owned();
            let at = format!("{at}.{wire}");
            let body = match type_of(&at, schema) {
                Ok(Type::Named(name)) if fields(&at, schema, Some(tag))?.is_empty() => Body::Spread(name),
                Ok(Type::Named(_)) => return refused(&at, schema),
                _ if joins(schema) => return refused(&at, schema),
                _ => Body::Fields(fields(&at, schema, Some(tag))?),
            };
            variants.push(Variant { wire, text: text(schema), body });
        } else if let Some(words) = words(schema) {
            variants.extend(words.into_iter().map(|(wire, text)| Variant { wire, text, body: Body::Word }));
        } else {
            let mut only = schema["properties"].as_object().into_iter().flatten();
            let (Some((wire, of)), None) = (only.next(), only.next()) else { return refused(at, schema) };
            let body = Body::Under(type_of(&format!("{at}.{wire}"), of)?);
            variants.push(Variant { wire: wire.clone(), text: text(schema), body });
        }
    }
    Ok(Shape::Union { tag: tag.cloned(), variants })
}

/// The union with the properties that `schema` has beside its variants: each variant carries them.
fn beside(name: &str, schema: &Value, union: Shape) -> Result<Shape, DartError> {
    let common = fields(name, schema, None)?;
    if common.is_empty() {
        return Ok(union);
    }
    let Shape::Union { tag, mut variants } = union else { return refused(name, schema) };
    for variant in &mut variants {
        let Body::Fields(own) = &mut variant.body else { return refused(name, schema) };
        own.extend(common.iter().cloned());
    }
    Ok(Shape::Union { tag, variants })
}

/// Whether a schema of an object takes more from other schemas than the properties it lists.
fn joins(schema: &Value) -> bool {
    ["$ref", "oneOf", "anyOf", "allOf"].iter().any(|key| schema.get(key).is_some())
}

/// What the definition `name` is.
pub(super) fn definition(name: &str, schema: &Value) -> Result<Definition, DartError> {
    let shape = if let Some(all) = schema["oneOf"].as_array() {
        beside(name, schema, union(name, all)?)?
    } else if let Some(words) = words(schema) {
        Shape::Words(words)
    } else if schema["type"] == "object" && (schema.get("properties").is_some() || !allows_more(schema)) {
        if joins(schema) {
            return refused(name, schema);
        }
        Shape::Object(fields(name, schema, None)?)
    } else {
        match type_of(name, schema)? {
            of @ (Type::Text | Type::Whole | Type::Number) => Shape::Own(of),
            of => Shape::Alias(of),
        }
    };
    Ok(Definition { text: text(schema), shape })
}

/// Whether an object may hold properties that are not listed, and says so.
fn allows_more(schema: &Value) -> bool {
    matches!(&schema["additionalProperties"], Value::Bool(true) | Value::Object(_))
}

/// The definitions `schema` refers to by name.
pub(super) fn named(schema: &Value, into: &mut BTreeSet<String>) {
    match schema {
        Value::Object(fields) => {
            if let Some(name) = fields.get("$ref").and_then(Value::as_str).and_then(|to| to.strip_prefix(DEFS)) {
                into.insert(name.to_owned());
            }
            fields.values().for_each(|value| named(value, into));
        }
        Value::Array(items) => items.iter().for_each(|item| named(item, into)),
        _ => {}
    }
}

/// The names of the definitions that are in both contracts and the same there, with everything they stand on.
pub(super) fn same(ours: &Map<String, Value>, theirs: &Map<String, Value>) -> BTreeSet<String> {
    let mut same: BTreeSet<String> =
        ours.iter().filter(|(name, schema)| theirs.get(*name) == Some(*schema)).map(|(name, _)| name.clone()).collect();
    let refers: BTreeMap<&String, BTreeSet<String>> = ours
        .iter()
        .map(|(name, schema)| {
            let mut to = BTreeSet::new();
            named(schema, &mut to);
            (name, to)
        })
        .collect();
    loop {
        let before = same.len();
        same = same.iter().filter(|name| refers[name].is_subset(&same)).cloned().collect();
        if same.len() == before {
            return same;
        }
    }
}
