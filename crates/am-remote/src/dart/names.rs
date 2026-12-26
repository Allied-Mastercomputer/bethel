//! Dart names for the wire's names.

/// The words Dart keeps for itself, and `required`, which reads as two things before a parameter.
const TAKEN: [&str; 35] = [
    "assert", "break", "case", "catch", "class", "const", "continue", "default", "do", "else", "enum", "extends",
    "false", "final", "finally", "for", "if", "in", "is", "new", "null", "rethrow", "return", "super", "switch",
    "this", "throw", "true", "try", "var", "void", "while", "with", "required", "await",
];

/// The members every object has, and those the generated types have.
const MEMBERS: [&str; 7] = ["hashCode", "runtimeType", "toString", "noSuchMethod", "toJson", "fromJson", "json"];

/// The members of an enum that a value cannot be named after.
const ENUM_MEMBERS: [&str; 3] = ["index", "values", "wire"];

/// The parts of `name`, which are apart by anything but a letter or a digit.
fn parts(name: &str) -> impl Iterator<Item = &str> {
    name.split(|c: char| !c.is_ascii_alphanumeric()).filter(|part| !part.is_empty())
}

fn capital(part: &str) -> String {
    let mut chars = part.chars();
    chars.next().map_or_else(String::new, |first| first.to_ascii_uppercase().to_string() + chars.as_str())
}

/// The name of a type: `Page_for_Note` is `PageForNote`, `session-gone` is `SessionGone`.
pub(super) fn class(name: &str) -> String {
    parts(name).map(capital).collect()
}

/// `run_id` as `runId`, `OK` as `ok`; a name that starts with a digit gets an `n` before it.
fn lower_camel(name: &str) -> String {
    let mut out = String::new();
    for part in parts(name) {
        let shouted = part.chars().all(|c| !c.is_ascii_lowercase());
        let part = if shouted { part.to_ascii_lowercase() } else { part.to_owned() };
        if out.is_empty() {
            let mut chars = part.chars();
            out.extend(chars.next().map(|first| first.to_ascii_lowercase()));
            out.push_str(chars.as_str());
        } else {
            out.push_str(&capital(&part));
        }
    }
    if out.starts_with(|c: char| c.is_ascii_digit()) {
        out.insert(0, 'n');
    }
    out
}

fn free(name: String, taken: &[&[&str]]) -> String {
    if taken.iter().any(|words| words.contains(&name.as_str())) {
        name + "_"
    } else {
        name
    }
}

/// The name of a property or a method.
pub(super) fn member(name: &str) -> String {
    free(lower_camel(name), &[&TAKEN, &MEMBERS])
}

/// The name of an enum's value.
pub(super) fn value(name: &str) -> String {
    free(lower_camel(name), &[&TAKEN, &MEMBERS, &ENUM_MEMBERS])
}

/// The file a type is in, without its ending: `RunHead` is in `run_head`.
pub(super) fn file(class: &str) -> String {
    let chars: Vec<char> = class.chars().collect();
    let mut out = String::new();
    for (i, c) in chars.iter().enumerate() {
        let after_lower = i > 0 && !chars[i - 1].is_ascii_uppercase();
        let before_lower = i > 0 && chars.get(i + 1).is_some_and(char::is_ascii_lowercase);
        if c.is_ascii_uppercase() && (after_lower || before_lower) {
            out.push('_');
        }
        out.push(c.to_ascii_lowercase());
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_read_as_dart() {
        assert_eq!(["Page_for_Note", "session-gone", "RunHead"].map(class), ["PageForNote", "SessionGone", "RunHead"]);
        assert_eq!(
            ["run_id", "default", "to_json", "note", "OK", "claude-code", "1m", "x_y"].map(member),
            ["runId", "default_", "toJson_", "note", "ok", "claudeCode", "n1m", "xY"]
        );
        assert_eq!(["index", "new", "ready"].map(value), ["index_", "new_", "ready"]);
        assert_eq!(
            ["RunHead", "PageForNote", "MCPServer", "Tokens"].map(file),
            ["run_head", "page_for_note", "mcp_server", "tokens"]
        );
    }
}
