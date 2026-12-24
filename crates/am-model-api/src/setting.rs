//! One setting of a runner: what it takes, and the value a layer gives it.

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Which text of a layer's file a client read. A write sends it back, so a change made in between is never lost.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct SettingRevision(pub String);

/// What a setting takes, for the field that edits it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum RunnerSettingShape {
    /// A text.
    Text,
    /// The path of a file on the host's machine.
    Path,
    /// The name of an environment variable of the host, never its value.
    Variable,
    /// Yes or no.
    Flag,
    /// A list of texts.
    List,
    /// One of the words.
    OneOf {
        /// The words to pick from.
        words: Vec<String>,
    },
}

/// One setting a kind of runner takes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerSettingInfo {
    /// The key, as the file writes it.
    pub key: String,
    /// What it does and what holds without it, to show beside the field.
    pub about: String,
    /// What it takes.
    pub shape: RunnerSettingShape,
    /// A runner of the kind does not work without it.
    pub required: bool,
    /// Whether `harness/model/set-runner` may change it. A setting that makes the host start a program is changed in
    /// the file only, so that nobody who reaches the API can run a program of their choice.
    pub writable: bool,
    /// The host reads it from a project's own files only when the person trusts that project.
    pub needs_trust: bool,
}

/// The value of a setting.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum RunnerSettingContent {
    /// A text, a path, a variable's name or one of a setting's words.
    Text {
        /// The text.
        text: String,
    },
    /// Yes or no.
    Flag {
        /// Yes.
        on: bool,
    },
    /// A list of texts.
    List {
        /// The texts, in order.
        items: Vec<String>,
    },
}

/// A setting a runner holds, with the layer that set it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunnerSetting {
    /// The key, as the file writes it.
    pub key: String,
    /// Its value.
    pub value: RunnerSettingContent,
    /// The layer the value comes from.
    pub layer: String,
}
