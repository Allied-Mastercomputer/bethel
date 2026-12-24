//! The documentation as text: what the `OpenAPI` document says of each method and group in its descriptions, and the
//! page that lists every method.

use crate::doc::{ErrorDoc, Group, Text, WIRE_ERRORS};
use crate::Kind;
use std::fmt::Write;

/// What the documents say of one method or stream.
#[derive(Debug, Clone)]
pub(crate) struct Entry {
    pub name: &'static str,
    /// None for a stream.
    pub kind: Option<Kind>,
    pub group: &'static Group,
    pub text: Text,
    pub errors: &'static [ErrorDoc],
    pub replaced_by: Option<&'static str>,
}

impl Entry {
    /// `query`, `command`, `command, spends` or `stream`.
    pub fn sort(&self) -> String {
        match self.kind {
            None => "stream".to_owned(),
            Some(kind) => match kind.risk() {
                Some(risk) if risk.as_str() != "plain" => format!("{}, {}", kind.as_str(), risk.as_str()),
                _ => kind.as_str().to_owned(),
            },
        }
    }
}

/// Appends formatted text to `out`.
fn push(out: &mut String, text: std::fmt::Arguments<'_>) {
    #[allow(clippy::expect_used, reason = "writing to a String cannot fail")]
    out.write_fmt(text).expect("writing to a String cannot fail");
}

/// The description of a method: its text, whose it is, its errors and where its code is.
pub(crate) fn method(entry: &Entry) -> String {
    let mut out = entry.text.description.clone();
    if let Some(group) = entry.replaced_by {
        push(&mut out, format_args!("\n\n**To be replaced** by the shared group `{group}`."));
    }
    push(&mut out, format_args!("\n\n**{}**, {}.", entry.group.owner.title(), entry.sort()));
    out.push_str("\n\n| Error | When |\n|---|---|\n");
    for error in entry.errors.iter().chain(&WIRE_ERRORS) {
        push(&mut out, format_args!("| `{}` | {} |\n", error.code, error.when));
    }
    push(&mut out, format_args!("\n{}", places(entry.group)));
    out
}

/// Where a group's code is.
fn places(group: &Group) -> String {
    format!(
        "| Code | Where |\n|---|---|\n| contract | `{}` |\n| handlers | `{}` |\n| logic | `{}` |\n",
        group.contract, group.handlers, group.logic
    )
}

/// The description of a group: what it is for, and its streams, which `OpenAPI` has no form for.
pub(crate) fn group(group: &Group, streams: &[&Entry]) -> String {
    let mut out = format!("{}\n\n**{}**.", group.about, group.owner.title());
    if !streams.is_empty() {
        out.push_str("\n\nStreams, opened on the WebSocket `/mux`:\n");
        for stream in streams {
            push(&mut out, format_args!("- `{}`: {}\n", stream.name, stream.text.description));
        }
    }
    out
}

/// The page of every method and stream: the shared groups first, then the harness's own, a table for each group.
pub(crate) fn listing(title: &str, groups: &[(&str, &'static Group, Vec<&Entry>)]) -> String {
    let mut out = format!(
        "# {title}\n\nThis page is generated from the method catalog; do not edit it.\n\n\
         A method named `harness/...` is shared: every harness has it, with the same meaning and types. Any other \
         method is this harness's own. The arguments, results, errors and examples of each are in the `OpenAPI` \
         document.\n"
    );
    let mut owner = None;
    for (name, group, entries) in groups {
        if owner != Some(group.owner) {
            owner = Some(group.owner);
            push(&mut out, format_args!("\n## {}\n", group.owner.title()));
        }
        push(&mut out, format_args!("\n### {} (`{name}`)\n\n{}\n\n", group.title, group.about));
        push(
            &mut out,
            format_args!("Contract `{}`, handlers `{}`, logic `{}`.\n\n", group.contract, group.handlers, group.logic),
        );
        out.push_str("| Method | Kind | What it does |\n|---|---|---|\n");
        for entry in entries {
            let note = entry.replaced_by.map_or_else(String::new, |by| format!(" (to be replaced by `{by}`)"));
            push(&mut out, format_args!("| `{}` | {} | {}{note} |\n", entry.name, entry.sort(), entry.text.summary));
        }
    }
    out
}
