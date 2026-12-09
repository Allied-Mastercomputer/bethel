//! The method table of an API and the documents derived from it.

use crate::{
    method::is_name, Down, Examples, Kind, MethodFixture, Reply, Request, Scripts, StreamFixture, Up, WireError,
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
/// published documents: [`Catalog::openapi`], [`Catalog::json_schemas`] and [`Catalog::fixtures`].
#[derive(Debug, Default)]
pub struct Catalog {
    methods: BTreeMap<&'static str, MethodEntry>,
    streams: BTreeMap<&'static str, StreamEntry>,
}

/// The typed functions of one method, kept as plain function pointers.
#[derive(Debug, Clone, Copy)]
struct MethodEntry {
    info: MethodInfo,
    types: fn(&mut SchemaGenerator) -> [Schema; 2],
    envelope: fn(&mut SchemaGenerator) -> [Schema; 2],
    fixture: fn() -> serde_json::Result<Value>,
    reread: fn(Value) -> serde_json::Result<Value>,
}

/// The typed functions of one stream.
#[derive(Debug, Clone, Copy)]
struct StreamEntry {
    info: StreamInfo,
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

    /// The catalog with method `M`. A name that is not `<namespace>/<method>` fails the build.
    ///
    /// # Panics
    /// The catalog already has a method or stream of that name.
    #[must_use]
    pub fn method<M: Examples>(mut self) -> Catalog {
        const { assert!(is_name(M::NAME), "a method name is <namespace>/<method>, each part lower kebab case") };
        self.claim(M::NAME);
        self.methods.insert(
            M::NAME,
            MethodEntry {
                info: MethodInfo { name: M::NAME, kind: M::KIND },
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

    /// The catalog with stream `S`. A name that is not `<namespace>/<method>` fails the build.
    ///
    /// # Panics
    /// The catalog already has a method or stream of that name.
    #[must_use]
    pub fn stream<S: Scripts>(mut self) -> Catalog {
        const { assert!(is_name(S::NAME), "a stream name is <namespace>/<method>, each part lower kebab case") };
        self.claim(S::NAME);
        self.streams.insert(
            S::NAME,
            StreamEntry {
                info: StreamInfo { name: S::NAME },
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

    fn claim(&self, name: &str) {
        assert!(!self.methods.contains_key(name) && !self.streams.contains_key(name), "{name} is in the catalog twice");
    }

    /// The unary methods, in name order.
    pub fn methods(&self) -> impl Iterator<Item = MethodInfo> + '_ {
        self.methods.values().map(|entry| entry.info)
    }

    /// The streams, in name order.
    pub fn streams(&self) -> impl Iterator<Item = StreamInfo> + '_ {
        self.streams.values().map(|entry| entry.info)
    }

    /// The `OpenAPI` 3.1 document of the unary methods: `POST <server>/<namespace>/<method>` with a [`Request`] body
    /// and a [`Reply`] answer, tagged by namespace; `x-kind` and `x-risk` carry each method's [`Kind`]. The
    /// streams are not in it; [`Catalog::json_schemas`] describes them.
    #[must_use]
    pub fn openapi(&self, info: &ApiInfo<'_>) -> Value {
        let mut generator =
            SchemaSettings::draft2020_12().with(|s| s.definitions_path = "/components/schemas".into()).into_generator();
        let paths: Map<String, Value> = self
            .methods
            .values()
            .map(|entry| {
                let [request, reply] = (entry.envelope)(&mut generator);
                (format!("/{}", entry.info.name), json!({ "post": operation(entry.info, request, reply) }))
            })
            .collect();
        json!({
            "openapi": "3.1.0",
            "info": { "title": info.title, "version": info.version },
            "servers": [{ "url": info.server }],
            "paths": paths,
            "components": { "schemas": generator.take_definitions(true) },
        })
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

/// The `OpenAPI` operation of one method.
fn operation(info: MethodInfo, request: Schema, reply: Schema) -> Value {
    let namespace = info.name.split_once('/').map_or(info.name, |(namespace, _)| namespace);
    let mut operation = kind_fields(info.kind, "x-kind", "x-risk");
    operation.insert("operationId".to_owned(), json!(info.name));
    operation.insert("tags".to_owned(), json!([namespace]));
    operation.insert(
        "requestBody".to_owned(),
        json!({ "required": true, "content": { "application/json": { "schema": request.to_value() } } }),
    );
    operation.insert(
        "responses".to_owned(),
        json!({ "200": {
            "description": "The reply: the result or a wire error.",
            "content": { "application/json": { "schema": reply.to_value() } },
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
