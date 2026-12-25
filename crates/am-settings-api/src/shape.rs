//! What a setting takes, and the value it holds.

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// One of the values a setting offers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SettingChoice {
    /// The value, as the file writes it.
    pub value: String,
    /// Its name for people.
    pub label: String,
}

/// What a setting takes, for the field that edits it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SettingShape {
    /// A text.
    Text,
    /// A path on the host's machine, as the file writes it.
    Path,
    /// The name of an environment variable of the host, never its value.
    Variable,
    /// Yes or no.
    Flag,
    /// A whole number.
    Whole {
        /// The least it may be.
        min: Option<i64>,
        /// The most it may be.
        max: Option<i64>,
        /// What it counts, to show after the field (`seconds`).
        unit: Option<String>,
    },
    /// A number.
    Number {
        /// The least it may be.
        min: Option<f64>,
        /// The most it may be.
        max: Option<f64>,
        /// What it measures, to show after the field (`USD`).
        unit: Option<String>,
    },
    /// A list of texts.
    List,
    /// One of the choices.
    OneOf {
        /// What to pick from.
        choices: Vec<SettingChoice>,
    },
    /// Any of the choices, none included.
    SomeOf {
        /// What to pick from.
        choices: Vec<SettingChoice>,
    },
}

/// The value of a setting.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SettingValue {
    /// A text, a path, a variable's name or the value of a choice.
    Text {
        /// The text.
        text: String,
    },
    /// Yes or no.
    Flag {
        /// Yes.
        on: bool,
    },
    /// A whole number.
    Whole {
        /// The number.
        number: i64,
    },
    /// A number.
    Number {
        /// The number.
        number: f64,
    },
    /// A list of texts, or the values of the choices taken.
    List {
        /// The texts, in order.
        items: Vec<String>,
    },
}
