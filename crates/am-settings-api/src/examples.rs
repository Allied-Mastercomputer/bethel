//! The fixtures of the settings: a harness for notes with a person's own file and a project's, and a setting of every
//! shape.

use crate::{
    ChangeSettings, ReadSettings, SettingChange, SettingChoice, SettingCounts, SettingGroup, SettingLayer,
    SettingRevision, SettingRow, SettingShape, SettingSource, SettingValue, SettingsChangeParams, SettingsChanged,
    SettingsErrorCode, SettingsReadParams, SettingsView,
};
use am_remote::{Example, Examples, RequestId};
use am_session_api::WorkspaceId;

const USER: &str = "user";
const PROJECT: &str = "project";

fn text(s: &str) -> String {
    s.into()
}

fn words(all: &[&str]) -> Vec<String> {
    all.iter().map(|s| text(s)).collect()
}

fn plain(s: &str) -> SettingValue {
    SettingValue::Text { text: text(s) }
}

fn choices(all: &[(&str, &str)]) -> Vec<SettingChoice> {
    all.iter().map(|(value, label)| SettingChoice { value: text(value), label: text(label) }).collect()
}

fn layer(id: &str, title: &str, path: Option<&str>, revision: &str) -> SettingLayer {
    SettingLayer {
        id: text(id),
        title: text(title),
        path: path.map(text),
        writable: path.is_some(),
        trusted: true,
        note: path.is_none().then(|| text("Built into the harness")),
        revision: SettingRevision(text(revision)),
    }
}

/// A setting both files may set, which nothing sets.
fn row(key: &str, title: &str, about: &str, shape: SettingShape) -> SettingRow {
    SettingRow {
        key: text(key),
        title: text(title),
        about: text(about),
        shape,
        without: None,
        layers: words(&[USER, PROJECT]),
        writable: true,
        note: None,
        needs_trust: false,
        counts: SettingCounts::NextRun,
        block: None,
        default: None,
        value: None,
        layer: None,
        problem: None,
        sources: Vec::new(),
    }
}

impl SettingRow {
    fn or(mut self, default: SettingValue) -> SettingRow {
        self.value = Some(default.clone());
        self.default = Some(default);
        self
    }

    /// The same with `value` said by `layer` over what was there.
    fn said(mut self, layer: &str, value: SettingValue, written: &str) -> SettingRow {
        self.sources.push(SettingSource {
            layer: text(layer),
            value: Some(value.clone()),
            written: text(written),
            skipped: false,
        });
        self.value = Some(value);
        self.layer = Some(text(layer));
        self
    }
}

fn runs() -> SettingGroup {
    let cap = SettingShape::Number { min: Some(0.0), max: None, unit: Some(text("USD")) };
    let tries = SettingShape::Whole { min: Some(0), max: Some(9), unit: Some(text("times")) };
    let when = SettingShape::OneOf { choices: choices(&[("ask", "Ask me"), ("fail", "Fail the run")]) };
    let mut cost = row("runs.max_cost_usd", "Most a run may cost", "At or over it the run stops and can go on.", cap);
    cost.without = Some(text("no limit"));
    let mut notify = row("notify.command", "Notify command", "Runs when a run stops or ends.", SettingShape::Text)
        .said(USER, plain("notify-send notes"), "\"notify-send notes\"");
    notify.writable = false;
    notify.note = Some(text("It starts a program, so it is changed in the file only"));
    notify.needs_trust = true;
    SettingGroup {
        id: text("runs"),
        title: text("Runs"),
        about: text("How far a run goes by itself."),
        settings: vec![
            cost,
            row("runs.retries", "Tries", "How often a failed step is tried again.", tries)
                .or(SettingValue::Whole { number: 2 })
                .said(USER, SettingValue::Whole { number: 3 }, "3")
                .said(PROJECT, SettingValue::Whole { number: 5 }, "5"),
            row("runs.on_failure", "When tries run out", "What the run does then.", when).or(plain("ask")),
            notify,
        ],
    }
}

fn notes() -> SettingGroup {
    let kinds = choices(&[("add", "Add a note"), ("merge", "Merge two notes"), ("remove", "Remove a note")]);
    let mut ask = row(
        "notes.ask_first",
        "Ask me first",
        "These changes wait for your answer; the others are made at once.",
        SettingShape::SomeOf { choices: kinds },
    )
    .or(SettingValue::List { items: words(&["remove"]) });
    ask.layers = words(&[PROJECT]);
    ask.counts = SettingCounts::Now;
    let server = |key, title, about| {
        let mut row = row(key, title, about, SettingShape::Text);
        row.block = Some(text("search"));
        row.counts = SettingCounts::Restart;
        row.without = Some(text("search by words only"));
        row
    };
    SettingGroup {
        id: text("notes"),
        title: text("Notes"),
        about: text("How notes are kept and found."),
        settings: vec![
            ask,
            row("notes.skip", "Skip", "Folders that are never read.", SettingShape::List)
                .or(SettingValue::List { items: Vec::new() }),
            row("notes.links", "Link notes", "Suggest links between notes.", SettingShape::Flag)
                .or(SettingValue::Flag { on: true }),
            row("notes.folder", "Folder", "Where new notes go.", SettingShape::Path).or(plain("inbox")),
            server("search.url", "Search server", "The server that finds notes by meaning."),
            server("search.model", "Search model", "The model that server uses."),
            row("search.key_env", "Search key", "The variable that holds the server's key.", SettingShape::Variable),
        ],
    }
}

fn change(revision: &str, changes: Vec<SettingChange>) -> SettingsChangeParams {
    SettingsChangeParams {
        request_id: RequestId(text("r-1")),
        workspace: None,
        layer: text(USER),
        revision: SettingRevision(text(revision)),
        changes,
    }
}

fn set(key: &str, value: SettingValue) -> SettingChange {
    SettingChange { key: text(key), value: Some(value) }
}

impl Examples for ReadSettings {
    fn examples() -> Vec<Example<SettingsReadParams, SettingsView>> {
        let view = SettingsView {
            layers: vec![
                layer("defaults", "Defaults", None, "e3b0c44298fc1c14"),
                layer(USER, "This machine", Some("/home/ada/.config/notes/config.toml"), "4f1c2a9be07d3356"),
                layer(PROJECT, "Project", Some("/home/ada/garden/notes.toml"), "9b0d77e1c2f4a865"),
            ],
            groups: vec![runs(), notes()],
            problems: Vec::new(),
        };
        vec![
            Example::ok("two-files", SettingsReadParams::default(), view),
            Example::error(
                "unreadable",
                SettingsReadParams { workspace: Some(WorkspaceId(text("draft"))) },
                SettingsErrorCode::Refused.error("/home/ada/draft/notes.toml: expected a value at line 4"),
            ),
        ]
    }
}

impl Examples for ChangeSettings {
    fn examples() -> Vec<Example<SettingsChangeParams, SettingsChanged>> {
        let cost = |number| set("runs.max_cost_usd", SettingValue::Number { number });
        let written = |revision: &str| SettingsChanged {
            layer: text(USER),
            revision: SettingRevision(text(revision)),
            problems: Vec::new(),
        };
        let reset = SettingChange { key: text("runs.retries"), value: None };
        let both = vec![set("search.url", plain("http://127.0.0.1:8100")), set("search.model", plain("embed-small"))];
        let program = set("notify.command", plain("anything"));
        vec![
            Example::ok("set", change("4f1c2a9be07d3356", vec![cost(2.5)]), written("0a6e51c7d29b8f40")),
            Example::ok("reset", change("4f1c2a9be07d3356", vec![reset]), written("c8127be5a3f06d91")),
            Example::ok("together", change("4f1c2a9be07d3356", both), written("71d9e4b20c5f8a36")),
            Example::error(
                "stale",
                change("0000000000000000", vec![cost(2.5)]),
                SettingsErrorCode::Stale.error("the user layer changed since it was read; read it again"),
            ),
            Example::error(
                "in-the-file-only",
                change("4f1c2a9be07d3356", vec![program]),
                SettingsErrorCode::Refused
                    .error("notify.command starts a program; change it in /home/ada/.config/notes/config.toml"),
            ),
        ]
    }
}
