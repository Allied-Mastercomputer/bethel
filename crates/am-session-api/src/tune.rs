//! What a session runs with and what it costs: its settings and their choices, its slash commands, and its usage.

use super::row::{Effort, Mode, SessionSettings, UsageTotals};
use crate::error::{DRIVEN_ELSEWHERE, NOT_FOUND};
use crate::workspace::WorkspaceId;
use crate::SESSIONS;
use am_remote::{ErrorDoc, Group, Kind, Method, RequestId, Risk, Seq};
use am_session_proto::{SessionId, Tokens};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Sets what the next turns of a session run with. The settings replace the current ones whole: a field left at none
/// goes back to the default. A model the session may not pick is refused with `request/invalid`.
#[derive(JsonSchema)]
pub struct Configure;

/// The arguments of `harness/session/configure`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionConfigureParams {
    pub request_id: RequestId,
    pub session: SessionId,
    pub settings: SessionSettings,
}

impl Method for Configure {
    const NAME: &'static str = "harness/session/configure";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, DRIVEN_ELSEWHERE];
    type Params = SessionConfigureParams;
    type Result = SessionSettings;
}

/// Lists the models, efforts and modes a session may pick, for the pickers of the composer, and what holds when none is
/// picked. Before a session is there, it answers for the workspace it would work in, or for a session without one when
/// neither is named. An unknown workspace, or a session and a workspace at once, is refused with `request/invalid`.
#[derive(JsonSchema)]
pub struct Choices;

/// The arguments of `harness/session/choices`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionChoicesParams {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub session: Option<SessionId>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

/// A model a session may run on, with the backend that serves it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ModelChoice {
    /// The name to send back in the session's settings.
    pub name: String,
    /// What runs the model, as the host names it; empty when the host does not tell.
    pub backend: String,
    /// A line about the model, when the host has one.
    pub summary: Option<String>,
}

/// What `harness/session/choices` offers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionChoices {
    pub models: Vec<ModelChoice>,
    pub efforts: Vec<Effort>,
    pub modes: Vec<Mode>,
    /// What a session runs with where it picks nothing; none for what the host does not tell.
    pub defaults: SessionSettings,
}

impl Method for Choices {
    const NAME: &'static str = "harness/session/choices";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionChoicesParams;
    type Result = SessionChoices;
}

/// Lists the slash commands the composer offers in a session.
#[derive(JsonSchema)]
pub struct Commands;

/// The arguments of `harness/session/commands`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionCommandsParams {
    pub session: SessionId,
}

/// A slash command: its name without the slash, what it does, and the shape of its arguments when it takes any.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SlashCommand {
    /// The command without its slash.
    pub name: String,
    /// What it does.
    pub summary: String,
    /// The shape of its arguments, such as `[title]`; none when it takes none.
    pub args: Option<String>,
}

impl Method for Commands {
    const NAME: &'static str = "harness/session/commands";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = SessionCommandsParams;
    type Result = Vec<SlashCommand>;
}

/// Reads what a session has used: tokens and cost for each turn and in total, and how full the model's context is.
#[derive(JsonSchema)]
pub struct Usage;

/// The arguments of `harness/session/usage`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionUsageParams {
    pub session: SessionId,
}

/// One turn's usage; `seq` is the place of its `usage` event.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct TurnUsage {
    pub seq: Seq,
    /// The model that ran the turn, when the host knows it.
    pub model: Option<String>,
    pub tokens: Tokens,
    /// The cost in millionths of the account's currency; none when the host has no price for the model, as on a
    /// subscription.
    pub cost_micros: Option<u64>,
}

/// How many tokens the next turn starts from, against the model's window.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ContextMeter {
    /// Tokens the last request sent.
    pub used: u64,
    /// Tokens the model's window holds.
    pub limit: u64,
}

/// What `harness/session/usage` reports.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionUsage {
    pub turns: Vec<TurnUsage>,
    pub total: UsageTotals,
    pub context: Option<ContextMeter>,
    /// How many times the conversation was compacted.
    pub compacted: u32,
}

impl Method for Usage {
    const NAME: &'static str = "harness/session/usage";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SESSIONS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = SessionUsageParams;
    type Result = SessionUsage;
}
