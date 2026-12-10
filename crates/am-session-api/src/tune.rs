//! What a session runs with and what it costs: its settings and their choices, its slash commands, and its usage.

use super::row::{Effort, Mode, SessionSettings, UsageTotals};
use am_remote::{Kind, Method, RequestId, Risk, Seq};
use am_session_proto::{SessionId, Tokens};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// `session/configure`: the settings the session's next turns run with; they replace the current ones whole, and a
/// field set to none falls back to the host's default.
pub struct Configure;

/// The arguments of `session/configure`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionConfigureParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub settings: SessionSettings,
}

impl Method for Configure {
    const NAME: &'static str = "session/configure";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    type Params = SessionConfigureParams;
    type Result = SessionSettings;
}

/// `session/choices`: the models, efforts and modes a session may pick.
pub struct Choices;

/// The arguments of `session/choices`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionChoicesParams {
    pub session: SessionId,
}

/// A model a session may run on, with the backend that serves it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelChoice {
    pub name: String,
    pub backend: String,
    pub summary: Option<String>,
}

/// What `session/choices` offers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionChoices {
    pub models: Vec<ModelChoice>,
    pub efforts: Vec<Effort>,
    pub modes: Vec<Mode>,
}

impl Method for Choices {
    const NAME: &'static str = "session/choices";
    const KIND: Kind = Kind::Query;
    type Params = SessionChoicesParams;
    type Result = SessionChoices;
}

/// `session/commands`: the slash commands the composer offers in a session.
pub struct Commands;

/// The arguments of `session/commands`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionCommandsParams {
    pub session: SessionId,
}

/// A slash command: its name without the slash, what it does, and the shape of its arguments when it takes any.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SlashCommand {
    pub name: String,
    pub summary: String,
    pub args: Option<String>,
}

impl Method for Commands {
    const NAME: &'static str = "session/commands";
    const KIND: Kind = Kind::Query;
    type Params = SessionCommandsParams;
    type Result = Vec<SlashCommand>;
}

/// `session/usage`: tokens and cost per turn and in total, and how full the context is.
pub struct Usage;

/// The arguments of `session/usage`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionUsageParams {
    pub session: SessionId,
}

/// One turn's usage; `seq` is the place of its `usage` event.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct TurnUsage {
    pub seq: Seq,
    pub model: Option<String>,
    pub tokens: Tokens,
    pub cost_micros: Option<u64>,
}

/// How many tokens the next turn starts from, against the model's window.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ContextMeter {
    pub used: u64,
    pub limit: u64,
}

/// What `session/usage` reports.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionUsage {
    pub turns: Vec<TurnUsage>,
    pub total: UsageTotals,
    pub context: Option<ContextMeter>,
}

impl Method for Usage {
    const NAME: &'static str = "session/usage";
    const KIND: Kind = Kind::Query;
    type Params = SessionUsageParams;
    type Result = SessionUsage;
}
