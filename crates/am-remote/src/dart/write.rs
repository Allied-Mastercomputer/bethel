//! The Dart text of a definition.

use super::{
    names,
    shape::{Body, Definition, Field, Shape, Type, Variant},
    DartError,
};
use std::{
    collections::{BTreeMap, BTreeSet},
    fmt::{self, Write},
};

/// The types of the contract by their names there.
pub(super) type Definitions = BTreeMap<String, Definition>;

/// Text can always be written into a `String`.
macro_rules! put {
    ($out:expr, $($text:tt)*) => {
        let _: fmt::Result = writeln!($out, $($text)*);
    };
}

/// The Dart of one definition, and the names of the definitions it uses.
pub(super) struct Written {
    pub(super) text: String,
    pub(super) uses: BTreeSet<String>,
}

/// Writes types, and keeps which definitions they use.
pub(super) struct Writer<'a> {
    all: &'a Definitions,
    uses: BTreeSet<String>,
}

/// `text` as a doc comment. What stands outside code is no link and no tag.
pub(super) fn comment(out: &mut String, indent: &str, text: &str) {
    let mut in_code = false;
    for line in text.trim().lines() {
        let mut safe = String::new();
        for c in line.trim_end().chars() {
            match c {
                '`' => {
                    in_code = !in_code;
                    safe.push(c);
                }
                '<' if !in_code => safe.push_str("&lt;"),
                '[' | ']' if !in_code => {}
                _ => safe.push(c),
            }
        }
        put!(out, "{}", format!("{indent}/// {safe}").trim_end());
    }
}

/// `text` as a Dart string.
pub(super) fn quoted(text: &str) -> String {
    format!("'{}'", text.replace('\\', "\\\\").replace('\'', "\\'").replace('$', "\\$"))
}

impl<'a> Writer<'a> {
    pub(super) fn new(all: &'a Definitions) -> Writer<'a> {
        Writer { all, uses: BTreeSet::new() }
    }

    /// The definitions used since the writer was made.
    pub(super) fn uses(self) -> BTreeSet<String> {
        self.uses
    }

    /// The name of a type in Dart.
    pub(super) fn name(&mut self, of: &Type) -> String {
        match of {
            Type::Text => "String".into(),
            Type::Whole => "int".into(),
            Type::Number => "double".into(),
            Type::Flag => "bool".into(),
            Type::Any => "Object?".into(),
            Type::List(of) => format!("List<{}>", self.name(of)),
            Type::Map(of) => format!("Map<String, {}>", self.name(of)),
            Type::Nullable(of) => nullable(self.name(of)),
            Type::Named(name) => {
                self.uses.insert(name.clone());
                names::class(name)
            }
        }
    }

    /// What reads a type from the wire: a function from JSON.
    pub(super) fn reader(&mut self, of: &Type) -> String {
        match of {
            Type::Text => "readText".into(),
            Type::Whole => "readInt".into(),
            Type::Number => "readDouble".into(),
            Type::Flag => "readBool".into(),
            Type::Any => "readAny".into(),
            Type::List(of) => format!("listOf({})", self.reader(of)),
            Type::Map(of) => format!("mapOf({})", self.reader(of)),
            Type::Nullable(of) => format!("orNull({})", self.reader(of)),
            Type::Named(name) => {
                if let Some(Shape::Alias(of)) = self.all.get(name).map(|definition| &definition.shape) {
                    return self.reader(of);
                }
                self.uses.insert(name.clone());
                format!("{}.fromJson", names::class(name))
            }
        }
    }

    /// The class `class` with `fields`, as a kind of `of`; `tag` is the property and the word it always has.
    fn object(
        &mut self,
        out: &mut String,
        class: &str,
        of: &str,
        fields: &[Field],
        tag: Option<(&str, &str)>,
    ) -> Result<(), DartError> {
        distinct(class, fields.iter().map(|field| names::member(&field.wire)))?;
        put!(out, "final class {class} extends {of} {{");
        let parameters: Vec<String> = fields
            .iter()
            .map(|field| {
                format!("{}this.{}", if field.required { "required " } else { "" }, names::member(&field.wire))
            })
            .collect();
        if parameters.is_empty() {
            put!(out, "  const {class}();\n");
        } else {
            put!(out, "  const {class}({{\n    {},\n  }});\n", parameters.join(",\n    "));
        }
        put!(out, "  factory {class}.fromJson(Object? json) {{");
        if fields.is_empty() {
            put!(out, "    readFields(json);\n    return const {class}();\n  }}");
        } else {
            put!(out, "    final fields = readFields(json);\n    return {class}(");
            for field in fields {
                let (member, reader) = (names::member(&field.wire), self.reader(&field.of));
                // a property that may be absent may be null as well
                let (read, reader) = match (&field.of, field.required) {
                    (_, true) => ("read", reader),
                    (Type::Nullable(of), false) => ("maybe", self.reader(of)),
                    (_, false) => ("maybe", reader),
                };
                put!(out, "      {member}: fields.{read}({}, {reader}),", quoted(&field.wire));
            }
            put!(out, "    );\n  }}");
        }
        for field in fields {
            let name = self.name(&field.of);
            out.push('\n');
            comment(out, "  ", &field.text);
            put!(out, "  final {} {};", if field.required { name } else { nullable(name) }, names::member(&field.wire));
        }
        put!(out, "\n  @override\n  Map<String, Object?> toJson() => {{");
        if let Some((tag, word)) = tag {
            put!(out, "    {}: {},", quoted(tag), quoted(word));
        }
        for field in fields {
            let absent = if field.required { "" } else { "?" };
            put!(out, "    {}: {absent}{},", quoted(&field.wire), names::member(&field.wire));
        }
        put!(out, "  }};\n}}");
        Ok(())
    }

    /// The class `class` with one `value`, as a kind of `of`.
    fn holder(&mut self, out: &mut String, class: &str, of: &str, value: &Type, json: &str, says: &str) {
        let name = self.name(value);
        put!(out, "final class {class} extends {of} {{\n  const {class}(this.value);\n\n  /// {says}\n  final {name} value;\n");
        put!(out, "  @override\n  Object? toJson() => {json};\n}}");
    }

    fn union(
        &mut self,
        out: &mut String,
        name: &str,
        definition: &Definition,
        tag: Option<&str>,
        variants: &[Variant],
    ) -> Result<(), DartError> {
        let union = names::class(name);
        let other = unrecognized(&union);
        let class = |variant: &Variant| variant_class(&union, variant);
        distinct(&union, variants.iter().map(class).chain([other.clone()]))?;
        comment(out, "", &definition.text);
        put!(out, "sealed class {union} extends WireObject {{\n  const {union}();\n\n  factory {union}.fromJson(Object? json) {{");
        if let Some(tag) = tag {
            put!(out, "    return switch (readFields(json).read({}, readText)) {{", quoted(tag));
        } else {
            put!(out, "    final (key, value) = readVariant(json);\n    return switch (key) {{");
        }
        for variant in variants {
            let class = class(variant);
            let read = match &variant.body {
                Body::Fields(_) => format!("{class}.fromJson(json)"),
                Body::Spread(name) => format!("{class}({}(json))", self.reader(&Type::Named(name.clone()))),
                Body::Under(of) => format!("{class}(under(key, value, {}))", self.reader(of)),
                Body::Word => format!("const {class}()"),
            };
            put!(out, "      {} => {read},", quoted(&variant.wire));
        }
        put!(out, "      _ => {other}(json),\n    }};\n  }}\n}}");
        for variant in variants {
            out.push('\n');
            let (class, word) = (class(variant), quoted(&variant.wire));
            comment(out, "", if variant.text.is_empty() { &variant.wire } else { &variant.text });
            match (&variant.body, tag) {
                (Body::Fields(fields), Some(tag)) => {
                    self.object(out, &class, &union, fields, Some((tag, &variant.wire)))?;
                }
                (Body::Spread(name), Some(tag)) => {
                    let json = format!("{{{}: {word}, ...value.toJson()}}", quoted(tag));
                    self.holder(out, &class, &union, &Type::Named(name.clone()), &json, "What it is.");
                }
                (Body::Under(of), _) => {
                    self.holder(out, &class, &union, of, &format!("{{{word}: value}}"), "What it is.");
                }
                _ => {
                    put!(out, "final class {class} extends {union} {{\n  const {class}();\n\n  @override\n  Object? toJson() => {word};\n}}");
                }
            }
        }
        put!(out, "\n/// One that this version does not know: the host is newer. A client passes over it.");
        self.holder(out, &other, &union, &Type::Any, "value", "It as the host sent it.");
        Ok(())
    }
}

/// The class of a variant of `union`.
fn variant_class(union: &str, variant: &Variant) -> String {
    format!("{union}{}", names::class(&variant.wire))
}

/// The class of what a `union` has beside the variants this version knows.
fn unrecognized(union: &str) -> String {
    format!("{union}Unrecognized")
}

/// Every name the Dart of the definition `name` gives to the library: its own, and one per variant.
pub(super) fn classes(name: &str, definition: &Definition) -> Vec<String> {
    let class = names::class(name);
    let mut out = Vec::new();
    if let Shape::Union { variants, .. } = &definition.shape {
        out.extend(variants.iter().map(|variant| variant_class(&class, variant)));
        out.push(unrecognized(&class));
    }
    out.push(class);
    out
}

/// `name` or null.
fn nullable(name: String) -> String {
    if name.ends_with('?') {
        name
    } else {
        name + "?"
    }
}

/// Fails when two of `names` are one.
fn distinct(of: &str, names: impl IntoIterator<Item = String>) -> Result<(), DartError> {
    let mut seen = BTreeSet::new();
    names.into_iter().try_for_each(|name| {
        if seen.contains(&name) {
            return Err(DartError::Twice { of: of.to_owned(), name });
        }
        seen.insert(name);
        Ok(())
    })
}

/// The Dart of the definition `name`.
pub(super) fn definition(name: &str, all: &Definitions) -> Result<Written, DartError> {
    let mut writer = Writer::new(all);
    let definition = &all[name];
    let class = names::class(name);
    let mut out = String::new();
    match &definition.shape {
        Shape::Object(fields) => {
            comment(&mut out, "", &definition.text);
            writer.object(&mut out, &class, "WireObject", fields, None)?;
        }
        Shape::Union { tag, variants } => writer.union(&mut out, name, definition, tag.as_deref(), variants)?,
        Shape::Words(words) => {
            distinct(&class, words.iter().map(|(word, _)| names::value(word)).chain(["unrecognized".to_owned()]))?;
            comment(&mut out, "", &definition.text);
            put!(out, "enum {class} implements WireWord {{");
            for (word, text) in words {
                comment(&mut out, "  ", text);
                put!(out, "  {}({}),", names::value(word), quoted(word));
            }
            put!(
                out,
                "\n  /// One that this version does not know: the host is newer.\n  unrecognized('unrecognized');\n"
            );
            put!(out, "  const {class}(this.wire);\n");
            put!(out, "  factory {class}.fromJson(Object? json) => readWord(json, values, unrecognized);\n");
            put!(out, "  @override\n  final String wire;\n\n  @override\n  String toJson() => wire;\n}}");
        }
        Shape::Own(of) => {
            let (name, reader) = (writer.name(of), writer.reader(of));
            comment(&mut out, "", &definition.text);
            put!(out, "extension type const {class}({name} value) implements Object {{");
            put!(out, "  {class}.fromJson(Object? json) : this({reader}(json));\n}}");
        }
        Shape::Alias(of) => {
            let name = writer.name(of);
            comment(&mut out, "", &definition.text);
            put!(out, "typedef {class} = {name};");
        }
    }
    Ok(Written { text: out, uses: writer.uses() })
}
