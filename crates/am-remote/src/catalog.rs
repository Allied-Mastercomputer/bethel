//! The method table of an API and the documents derived from it.

use crate::{
    doc::{Gaps, Group, Owner, Text},
    method::{group_of, is_name, is_shared},
    page::{self, Entry},
    Down, Examples, Kind, MethodFixture, Reply, Request, Scripts, StreamFixture, Up, WireError,
};
use schemars::{generate::SchemaSettings, JsonSchema, Schema, SchemaGenerator};
use serde_json::{json, Map, Value};
use std::collections::BTreeMap;

/// A unary method as the catalog lists it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MethodInfo {
    pub name: &'static str,
    pub kind: Kind,
}

/// A stream method as the catalog lists it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct StreamInfo {
    pub name: &'static str,
}

/// What the `OpenAPI` document says of the API: its title, its version and the URL its method paths are relative to.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ApiInfo<'a> {
    pub title: &'a str,
    pub version: &'a str,
    pub server: &'a str,
}

/// The JSON Schema documents (draft 2020-12) of a catalog: `methods` gives each unary method's params and result
/// and the wire error; `streams` gives each stream's params, item and uplink, and the multiplexer frames.
#[derive(Debug, Clone, PartialEq)]
pub struct JsonSchemas {
    pub methods: Value,
    pub streams: Value,
}

/// Why a fixture does not read back into its method's types.
#[derive(Debug, thiserror::Error)]
#[non_exhaustive]
pub enum FixtureError {
    #[error("no method or stream is named {0}")]
    Unknown(String),
    #[error("the fixture of {name} does not fit its types")]
    Invalid {
        name: String,
        #[source]
        source: serde_json::Error,
    },
}

/// Every method and stream of an API, one type each, kept in name order. A host dispatches by it, and it derives the
/// published documents: [`Catalog::openapi`], [`Catalog::json_schemas`], [`Catalog::fixtures`] and
/// [`Catalog::listing`]. [`Catalog::undocumented`] names what still has no text.
#[derive(Debug, Default)]
pub struct Catalog {
    groups: BTreeMap<&'static str, &'static Group>,
    methods: BTreeMap<&'static str, MethodEntry>,
    streams: BTreeMap<&'static str, StreamEntry>,
}

/// The typed functions of one method, kept as plain function pointers.
#[derive(Debug, Clone, Copy)]
struct MethodEntry {
    info: MethodInfo,
    doc: fn() -> Entry,
    types: fn(&mut SchemaGenerator) -> [Schema; 2],
    envelope: fn(&mut SchemaGenerator) -> [Schema; 2],
    fixture: fn() -> serde_json::Result<Value>,
    reread: fn(Value) -> serde_json::Result<Value>,
}

/// The typed functions of one stream.
#[derive(Debug, Clone, Copy)]
struct StreamEntry {
    info: StreamInfo,
    doc: fn() -> Entry,
    types: fn(&mut SchemaGenerator) -> [Schema; 3],
    fixture: fn() -> serde_json::Result<Value>,
    reread: fn(Value) -> serde_json::Result<Value>,
}

impl Catalog {
    /// An empty catalog.
    #[must_use]
    pub fn new() -> Catalog {
        Catalog::default()
    }

    /// The catalog with method `M`. A name that is not `<group>/<method>`, or `harness/<group>/<method>`, fails the
    /// build.
    ///
    /// # Panics
    /// The catalog already has a method or stream of that name, the group of another method disagrees with `M`'s,
    /// or a `harness/` name does not belong to a shared group (or the reverse).
    #[must_use]
    pub fn method<M: Examples>(mut self) -> Catalog {
        const { assert!(is_name(M::NAME), "a method name is <group>/<method>, or harness/<group>/<method>") };
        self.claim(M::NAME, M::GROUP);
        self.methods.insert(
            M::NAME,
            MethodEntry {
                info: MethodInfo { name: M::NAME, kind: M::KIND },
                doc: || Entry {
                    name: M::NAME,
                    kind: Some(M::KIND),
                    group: M::GROUP,
                    text: Text::of::<M>(),
                    errors: M::ERRORS,
                    replaced_by: M::REPLACED_BY,
                },
                types: |g| [g.subschema_for::<M::Params>(), g.subschema_for::<M::Result>()],
                envelope: |g| [g.subschema_for::<Request<M::Params>>(), g.subschema_for::<Reply<M::Result>>()],
                fixture: || serde_json::to_value(MethodFixture { method: M::NAME.to_owned(), examples: M::examples() }),
                reread: |value| {
                    serde_json::to_value(serde_json::from_value::<MethodFixture<M::Params, M::Result>>(value)?)
                },
            },
        );
        self
    }

    /// The catalog with stream `S`, named as a method is.
    ///
    /// # Panics
    /// As [`Catalog::method`].
    #[must_use]
    pub fn stream<S: Scripts>(mut self) -> Catalog {
        const { assert!(is_name(S::NAME), "a stream name is <group>/<method>, or harness/<group>/<method>") };
        self.claim(S::NAME, S::GROUP);
        self.streams.insert(
            S::NAME,
            StreamEntry {
                info: StreamInfo { name: S::NAME },
                doc: || Entry {
                    name: S::NAME,
                    kind: None,
                    group: S::GROUP,
                    text: Text::of::<S>(),
                    errors: S::ERRORS,
                    replaced_by: S::REPLACED_BY,
                },
                types: |g| {
                    [g.subschema_for::<S::Params>(), g.subschema_for::<S::Item>(), g.subschema_for::<S::Uplink>()]
                },
                fixture: || serde_json::to_value(StreamFixture { stream: S::NAME.to_owned(), scripts: S::scripts() }),
                reread: |value| {
                    serde_json::to_value(serde_json::from_value::<StreamFixture<S::Params, S::Item>>(value)?)
                },
            },
        );
        self
    }

    fn claim(&mut self, name: &'static str, group: &'static Group) {
        assert!(!self.methods.contains_key(name) && !self.streams.contains_key(name), "{name} is in the catalog twice");
        assert!(
            is_shared(name) == (group.owner == Owner::Shared),
            "{name}: the names of a shared group, and only they, start with harness/"
        );
        let known = self.groups.entry(group_of(name)).or_insert(group);
        assert!(*known == group, "{name}: its group is described in two ways");
    }

    /// What the documents say of every method and stream, in name order.
    fn entries(&self) -> Vec<Entry> {
        let methods = self.methods.values().map(|entry| (entry.doc)());
        let mut all: Vec<Entry> = methods.chain(self.streams.values().map(|entry| (entry.doc)())).collect();
        all.sort_by_key(|entry| entry.name);
        all
    }

    /// The groups in the order they are read: the shared ones first, each owner's by name.
    fn sorted_groups(&self) -> Vec<(&'static str, &'static Group)> {
        let mut groups: Vec<_> = self.groups.iter().map(|(name, group)| (*name, *group)).collect();
        groups.sort_by_key(|(name, group)| (group.owner != Owner::Shared, group.owner.title(), *name));
        groups
    }

    /// The page that lists every method and stream by group, the shared ones first, as Markdown.
    #[must_use]
    pub fn listing(&self, title: &str) -> String {
        let entries = self.entries();
        let groups: Vec<_> = self
            .sorted_groups()
            .into_iter()
            .map(|(name, group)| (name, group, entries.iter().filter(|e| group_of(e.name) == name).collect()))
            .collect();
        page::listing(title, &groups)
    }

    /// What a reader of the documents would find no text for: a method or stream, a type, a field, or a case of an
    /// enum. A field may lean on the text of its type when no other field beside it has that type. A method that is
    /// to be replaced needs only its own text.
    #[must_use]
    pub fn undocumented(&self) -> Vec<String> {
        let schemas = self.json_schemas();
        let mut found: Vec<String> =
            self.entries().iter().filter(|e| e.text.summary.is_empty()).map(|e| e.name.to_owned()).collect();
        let mut look = |document: &Value, list: &str, parts: &[&str], stays: &dyn Fn(&str) -> bool| {
            let mut gaps = Gaps::new(document);
            for (name, schema) in document[list].as_object().into_iter().flatten().filter(|(name, _)| stays(name)) {
                for part in parts {
                    gaps.walk(&format!("{name} {part}"), &schema[part]);
                }
            }
            found.extend(gaps.found);
        };
        let method_stays = |name: &str| self.methods.get(name).is_some_and(|m| (m.doc)().replaced_by.is_none());
        let stream_stays = |name: &str| self.streams.get(name).is_some_and(|s| (s.doc)().replaced_by.is_none());
        look(&schemas.methods, "methods", &["params", "result"], &method_stays);
        look(&schemas.streams, "streams", &["params", "item", "uplink"], &stream_stays);
        found.sort();
        found.dedup();
        found
    }

    /// The examples a mock host can never answer with, because an earlier one of the method has the same arguments: a
    /// line per example, in name order. A contract's tests want it empty.
    ///
    /// # Errors
    /// An example does not serialise to JSON.
    pub fn repeated_examples(&self) -> serde_json::Result<Vec<String>> {
        let mut found = Vec::new();
        for entry in self.methods.values() {
            let fixture = (entry.fixture)()?;
            let examples = fixture["examples"].as_array().map_or(&[][..], Vec::as_slice);
            for (place, example) in examples.iter().enumerate() {
                if let Some(first) = examples[..place].iter().find(|earlier| earlier["args"] == example["args"]) {
                    let [name, first] = [example, first].map(|e| e["name"].as_str().unwrap_or_default());
                    found.push(format!("{}: {name} has the arguments of {first}", entry.info.name));
                }
            }
        }
        Ok(found)
    }

    /// The unary methods, in name order.
    pub fn methods(&self) -> impl Iterator<Item = MethodInfo> + '_ {
        self.methods.values().map(|entry| entry.info)
    }

    /// The streams, in name order.
    pub fn streams(&self) -> impl Iterator<Item = StreamInfo> + '_ {
        self.streams.values().map(|entry| entry.info)
    }

    /// The `OpenAPI` 3.1 document of the unary methods: `POST <server>/<name>` with a [`Request`] body and a [`Reply`]
    /// answer, each with its text, errors and examples, tagged by group. `x-kind` and `x-risk` carry the method's
    /// [`Kind`], `x-owner` whose it is and `x-code` where its code is; `x-tagGroups` puts the shared groups apart
    /// from the harness's own. The streams are named in the text of their group; [`Catalog::json_schemas`] describes
    /// them.
    #[must_use]
    pub fn openapi(&self, info: &ApiInfo<'_>) -> Value {
        let mut generator =
            SchemaSettings::draft2020_12().with(|s| s.definitions_path = "/components/schemas".into()).into_generator();
        let paths: Map<String, Value> = self
            .methods
            .values()
            .map(|entry| {
                let [request, reply] = (entry.envelope)(&mut generator);
                let examples = (entry.fixture)().unwrap_or_default();
                let doc = (entry.doc)();
                (format!("/{}", entry.info.name), json!({ "post": operation(&doc, request, reply, &examples) }))
            })
            .collect();
        json!({
            "openapi": "3.1.0",
            "info": { "title": info.title, "version": info.version },
            "servers": [{ "url": info.server }],
            "tags": self.tags(),
            "x-tagGroups": self.tag_groups(),
            "paths": paths,
            "components": { "schemas": generator.take_definitions(true) },
        })
    }

    /// Each group as a tag, with its text.
    fn tags(&self) -> Vec<Value> {
        let entries = self.entries();
        let tag = |(name, group): (&'static str, &'static Group)| {
            let streams: Vec<&Entry> =
                entries.iter().filter(|e| e.kind.is_none() && group_of(e.name) == name).collect();
            json!({ "name": name, "x-displayName": group.title, "description": page::group(group, &streams) })
        };
        self.sorted_groups().into_iter().map(tag).collect()
    }

    /// The groups by owner, the shared ones first.
    fn tag_groups(&self) -> Vec<Value> {
        let mut out: Vec<(&str, Vec<&str>)> = Vec::new();
        for (name, group) in self.sorted_groups() {
            match out.last_mut() {
                Some((owner, tags)) if *owner == group.owner.title() => tags.push(name),
                _ => out.push((group.owner.title(), vec![name])),
            }
        }
        out.into_iter().map(|(owner, tags)| json!({ "name": owner, "tags": tags })).collect()
    }

    /// The JSON Schema documents of the methods and of the streams.
    #[must_use]
    pub fn json_schemas(&self) -> JsonSchemas {
        let mut generator = SchemaSettings::draft2020_12().into_generator();
        let methods: Map<String, Value> = self
            .methods
            .values()
            .map(|entry| {
                let [params, result] = (entry.types)(&mut generator);
                let mut method = kind_fields(entry.info.kind, "kind", "risk");
                method.insert("params".to_owned(), params.to_value());
                method.insert("result".to_owned(), result.to_value());
                (entry.info.name.to_owned(), Value::Object(method))
            })
            .collect();
        let error = generator.subschema_for::<WireError>();
        let methods = document(generator, "methods", json!({ "methods": methods, "error": error.to_value() }));

        let mut generator = SchemaSettings::draft2020_12().into_generator();
        let streams: Map<String, Value> = self
            .streams
            .values()
            .map(|entry| {
                let [params, item, uplink] = (entry.types)(&mut generator);
                let stream =
                    json!({ "params": params.to_value(), "item": item.to_value(), "uplink": uplink.to_value() });
                (entry.info.name.to_owned(), stream)
            })
            .collect();
        let frames = json!({
            "up": subschema::<Up<Value, Value>>(&mut generator),
            "down": subschema::<Down<Value>>(&mut generator),
        });
        let streams = document(generator, "streams", json!({ "streams": streams, "frames": frames }));

        JsonSchemas { methods, streams }
    }

    /// What a client needs of the contract: every method and stream with its text and types, and the definitions they use.
    #[cfg(feature = "ts")]
    pub(crate) fn surface(&self) -> crate::dart::Surface {
        let mut generator = SchemaSettings::draft2020_12().into_generator();
        let mut calls = Vec::new();
        for entry in self.methods.values() {
            let types = (entry.types)(&mut generator).map(Schema::to_value);
            calls.push(((entry.doc)(), types.to_vec()));
        }
        for entry in self.streams.values() {
            let types = (entry.types)(&mut generator).map(Schema::to_value);
            calls.push(((entry.doc)(), types.to_vec()));
        }
        calls.sort_by_key(|(entry, _)| entry.name);
        crate::dart::Surface { definitions: generator.take_definitions(true), calls }
    }

    /// The fixture of every method ([`MethodFixture`]) and stream ([`StreamFixture`]), by name.
    ///
    /// # Errors
    /// An example does not serialise to JSON (a map with keys that are not strings).
    pub fn fixtures(&self) -> serde_json::Result<BTreeMap<&'static str, Value>> {
        let methods = self.methods.values().map(|entry| Ok((entry.info.name, (entry.fixture)()?)));
        let streams = self.streams.values().map(|entry| Ok((entry.info.name, (entry.fixture)()?)));
        methods.chain(streams).collect()
    }

    /// The fixture of `name` read into its types and written back, which equals the input when the fixture fits.
    ///
    /// # Errors
    /// No method or stream is named `name`, or the fixture does not fit its types.
    pub fn reread(&self, name: &str, fixture: Value) -> Result<Value, FixtureError> {
        let reread = match (self.methods.get(name), self.streams.get(name)) {
            (Some(entry), _) => entry.reread,
            (None, Some(entry)) => entry.reread,
            (None, None) => return Err(FixtureError::Unknown(name.to_owned())),
        };
        reread(fixture).map_err(|source| FixtureError::Invalid { name: name.to_owned(), source })
    }
}

/// The `OpenAPI` operation of one method; `fixture` holds its examples.
fn operation(doc: &Entry, request: Schema, reply: Schema, fixture: &Value) -> Value {
    let mut operation = doc.kind.map_or_default(|kind| kind_fields(kind, "x-kind", "x-risk"));
    operation.insert("operationId".to_owned(), json!(doc.name));
    operation.insert("tags".to_owned(), json!([group_of(doc.name)]));
    operation.insert("summary".to_owned(), json!(doc.text.summary));
    operation.insert("description".to_owned(), json!(page::method(doc)));
    if doc.replaced_by.is_some() {
        operation.insert("deprecated".to_owned(), json!(true));
    }
    operation.insert("x-owner".to_owned(), json!(doc.group.owner.title()));
    let place = |place: crate::Place| json!({ "repo": place.repo, "package": place.package });
    operation.insert(
        "x-code".to_owned(),
        json!({
            "contract": place(doc.group.contract),
            "handlers": place(doc.group.handlers),
            "logic": place(doc.group.logic),
        }),
    );
    let codes: Vec<&str> = doc.errors.iter().map(|error| error.code.as_str()).collect();
    operation.insert("x-errors".to_owned(), json!(codes));
    let examples = |body: &dyn Fn(&Value) -> Value| -> Map<String, Value> {
        let all = fixture["examples"].as_array().into_iter().flatten();
        all.filter_map(|e| Some((e["name"].as_str()?.to_owned(), json!({ "value": body(e) })))).collect()
    };
    let requests = examples(&|e| json!({ "rpc_id": "1", "args": e["args"] }));
    let replies = examples(&|e| json!({ "rpc_id": "1", "result": e["result"] }));
    operation.insert(
        "requestBody".to_owned(),
        json!({
            "required": true,
            "content": { "application/json": { "schema": request.to_value(), "examples": requests } },
        }),
    );
    operation.insert(
        "responses".to_owned(),
        json!({ "200": {
            "description": "The reply: the result or a wire error.",
            "content": { "application/json": { "schema": reply.to_value(), "examples": replies } },
        } }),
    );
    Value::Object(operation)
}

/// A method's kind and, for a command, its risk, under the given keys.
fn kind_fields(kind: Kind, kind_key: &str, risk_key: &str) -> Map<String, Value> {
    let mut fields = Map::new();
    fields.insert(kind_key.to_owned(), json!(kind.as_str()));
    if let Some(risk) = kind.risk() {
        fields.insert(risk_key.to_owned(), json!(risk.as_str()));
    }
    fields
}

/// The schema of `T`, or a reference to its definition.
fn subschema<T: JsonSchema>(generator: &mut SchemaGenerator) -> Value {
    generator.subschema_for::<T>().to_value()
}

/// A root schema document: the meta-schema, `title`, the fields of `body` and the definitions it refers to.
fn document(mut generator: SchemaGenerator, title: &str, body: Value) -> Value {
    let mut root = Map::new();
    if let Some(meta) = &generator.settings().meta_schema {
        root.insert("$schema".to_owned(), json!(meta));
    }
    root.insert("title".to_owned(), json!(title));
    if let Value::Object(fields) = body {
        root.extend(fields);
    }
    root.insert("$defs".to_owned(), Value::Object(generator.take_definitions(true)));
    Value::Object(root)
}
