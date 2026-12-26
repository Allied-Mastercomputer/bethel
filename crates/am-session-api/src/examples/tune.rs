//! The fixtures of a session's settings, commands and usage.

use super::{
    drafting, drafting_row, not_found, numbered, planned_stamped, planning, request, sample, tokens, unknown_session,
    usage,
};
use crate::{
    Choices, Commands, Configure, ContextMeter, Effort, Mode, ModelChoice, SessionChoices, SessionChoicesParams,
    SessionCommandsParams, SessionConfigureParams, SessionSettings, SessionUsage, SessionUsageParams, SlashCommand,
    TurnUsage, Usage,
};
use am_remote::{Example, Examples, Seq};
use am_session_proto::SessionEvent;

impl Examples for Configure {
    fn examples() -> Vec<Example<SessionConfigureParams, SessionSettings>> {
        let settings =
            SessionSettings { model: Some("strong".into()), effort: Some(Effort::High), mode: Some(Mode::Ask) };
        let params = SessionConfigureParams {
            request_id: request("r-configure"),
            session: drafting().id,
            settings: settings.clone(),
        };
        vec![Example::ok("configured", params, settings)]
    }
}

impl Examples for Choices {
    fn examples() -> Vec<Example<SessionChoicesParams, SessionChoices>> {
        let model = |name: &str, backend: &str, summary: &str| ModelChoice {
            name: name.into(),
            backend: backend.into(),
            summary: Some(summary.into()),
        };
        let choices = SessionChoices {
            models: vec![
                model("strong", "api", "Planning and review"),
                model("fast", "api", "Drafting and small edits"),
                model("local", "relay", "Offline drafts"),
            ],
            efforts: vec![Effort::Low, Effort::Medium, Effort::High],
            modes: vec![Mode::Ask, Mode::Plan, Mode::Auto],
            defaults: SessionSettings {
                model: Some("strong".into()),
                effort: Some(Effort::Medium),
                mode: Some(Mode::Ask),
            },
        };
        vec![
            Example::ok(
                "every-choice",
                SessionChoicesParams { session: Some(drafting().id), workspace: None },
                choices.clone(),
            ),
            Example::ok("new-session", SessionChoicesParams { session: None, workspace: Some(sample()) }, choices),
        ]
    }
}

impl Examples for Commands {
    fn examples() -> Vec<Example<SessionCommandsParams, Vec<SlashCommand>>> {
        let command = |name: &str, summary: &str, args: Option<&str>| SlashCommand {
            name: name.into(),
            summary: summary.into(),
            args: args.map(Into::into),
        };
        let commands = vec![
            command("focus", "Point the agent at sections", Some("<from>-<to>")),
            command("idea", "Hand the studio an idea", Some("<text>")),
            command("review", "Review sections", Some("<from>-<to>")),
            command("clear", "Start the conversation over", None),
        ];
        vec![Example::ok("commands", SessionCommandsParams { session: drafting().id }, commands)]
    }
}

impl Examples for Usage {
    fn examples() -> Vec<Example<SessionUsageParams, SessionUsage>> {
        let seq = numbered(planned_stamped())
            .find_map(|(seq, stamped)| matches!(stamped.event, SessionEvent::Usage { .. }).then_some(seq))
            .unwrap_or(Seq::FIRST);
        let report = SessionUsage {
            turns: vec![TurnUsage {
                seq,
                model: Some("strong".into()),
                tokens: tokens(42_000, 3_100),
                cost_micros: Some(61_000),
            }],
            total: usage(42_000, 3_100, 61_000),
            context: Some(ContextMeter { used: 45_100, limit: 200_000 }),
            compacted: 0,
        };
        vec![
            Example::ok("one-turn", SessionUsageParams { session: planning().id }, report),
            Example::ok(
                "drafting",
                SessionUsageParams { session: drafting().id },
                SessionUsage { turns: Vec::new(), total: drafting_row().usage, context: None, compacted: 1 },
            ),
            Example::error("unknown-session", SessionUsageParams { session: unknown_session() }, not_found()),
        ]
    }
}
