//! The fixtures of the `session` namespace: two sessions in the sample workspace, one idle and one in a turn, and a turn
//! that shows every kind of event.

mod drive;
mod follow;
mod manage;
mod tune;

use super::{
    Effort, Mode, QueueId, QueuedPrompt, SessionEntry, SessionRow, SessionSettings, Stamped, UsageTotals, Waiting,
};
use crate::{SessionErrorCode, WorkspaceId};
use am_remote::{Accepted, RequestId, Seq, Timestamp, WireError};
use am_session_proto::{
    CallId, Change, CompactReason, DiffRow, Level, QuestionId, SessionEvent, SessionId, SessionInfo, SessionState,
    Tokens, ToolOutcome, TurnOutcome,
};

/// The idle session: it planned the onboarding guide.
fn planning() -> SessionInfo {
    SessionInfo::new(SessionId("s1".into()), "Plan the onboarding guide").with_model("strong")
}

/// The session in a turn: it edits section 12 and waits for an approval.
fn drafting() -> SessionInfo {
    let mut info = SessionInfo::new(SessionId("s2".into()), "Edit section 12").with_model("fast");
    info.state = SessionState::Waiting;
    info
}

fn usage(input: u64, output: u64, cost_micros: u64) -> UsageTotals {
    UsageTotals {
        tokens: Tokens { input, output, cache_read: input / 2, cache_write: 0 },
        cost_micros: Some(cost_micros),
    }
}

fn planning_row() -> SessionRow {
    SessionRow {
        info: planning(),
        workspace: Some(sample()),
        pinned: true,
        archived: false,
        forked: None,
        updated: "2026-12-08T21:40:00+07:00".into(),
        waiting: None,
        unread: false,
        settings: SessionSettings { model: Some("strong".into()), effort: Some(Effort::High), mode: Some(Mode::Plan) },
        usage: usage(42_000, 3_100, 61_000),
    }
}

fn drafting_row() -> SessionRow {
    SessionRow {
        info: drafting(),
        workspace: Some(sample()),
        pinned: false,
        archived: false,
        forked: None,
        updated: "2026-12-09T19:02:00+07:00".into(),
        waiting: Some(Waiting::Approval),
        unread: false,
        settings: SessionSettings { model: Some("fast".into()), effort: Some(Effort::Medium), mode: Some(Mode::Ask) },
        usage: usage(18_400, 960, 21_000),
    }
}

/// The session whose turn failed: it reviewed section 11 and the user has not seen it since.
fn reviewing() -> SessionInfo {
    SessionInfo::new(SessionId("s5".into()), "Review section 11").with_model("strong")
}

fn reviewing_row() -> SessionRow {
    SessionRow {
        info: reviewing(),
        workspace: Some(sample()),
        pinned: false,
        archived: false,
        forked: None,
        updated: "2026-12-09T18:31:12+07:00".into(),
        waiting: None,
        unread: true,
        settings: SessionSettings {
            model: Some("strong".into()),
            effort: Some(Effort::Medium),
            mode: Some(Mode::Auto),
        },
        usage: usage(27_300, 1_450, 38_000),
    }
}

/// The prompt that waits for the drafting session's turn.
fn queued() -> QueuedPrompt {
    QueuedPrompt { id: QueueId(1), text: "Then look at the start of section 13 too.".into(), attachments: Vec::new() }
}

fn tokens(input: u64, output: u64) -> Tokens {
    Tokens { input, output, cache_read: input * 2 / 3, cache_write: 0 }
}

/// The planning session's finished turn.
fn planned_turn() -> Vec<SessionEvent> {
    vec![
        SessionEvent::Prompt { text: "Split the onboarding guide into three parts; show me the outline first.".into() },
        SessionEvent::Thinking { text: "Read the current guide and its index first, then split it in three.".into() },
        SessionEvent::ToolCall { call: CallId(1), name: "outline".into(), detail: "onboarding guide".into() },
        SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: "12 sections".into() },
        SessionEvent::Text {
            text: "## Onboarding guide\n\n1. **Setup** (sections 1–4): accounts and tools.\n2. **First week** (sections 5–8): the codebase and the review flow.\n3. **On call** (sections 9–12): alerts and hand-offs.\n\nIt replaces [the current outline](unit:outline/onboarding).".into(),
        },
        SessionEvent::Usage { model: Some("strong".into()), tokens: tokens(42_000, 3_100), cost_micros: Some(61_000) },
        SessionEvent::TurnEnd { outcome: TurnOutcome::Done },
    ]
}

/// The drafting session's turn up to the approval it waits for: every kind of event a turn shows.
fn drafting_turn() -> Vec<SessionEvent> {
    let mut removed = DiffRow::new(Change::Removed, "Before you start, make sure you have read the previous section.");
    removed.old = Some(3);
    let mut added = DiffRow::new(Change::Added, "Run `make setup` from the repository root.");
    added.new = Some(3);
    let mut context = DiffRow::new(Change::Context, "It installs the toolchain and the commit hooks.");
    context.old = Some(4);
    context.new = Some(4);
    vec![
        SessionEvent::Prompt { text: "Make the start of section 12 tighter.".into() },
        SessionEvent::State { state: SessionState::Running },
        SessionEvent::Thinking {
            text: "The two opening paragraphs repeat the previous section; start from the first command.".into(),
        },
        SessionEvent::ToolCall { call: CallId(1), name: "section".into(), detail: "12".into() },
        SessionEvent::ToolOutput {
            call: CallId(1),
            text: "## 12. Local setup\nBefore you start, make sure you have read the previous section.".into(),
        },
        SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: String::new() },
        SessionEvent::Notice { level: Level::Info, text: "The model was busy; retried after 2 s.".into() },
        SessionEvent::Compacting { reason: CompactReason::Manual },
        SessionEvent::CompactFailed { reason: CompactReason::Manual, error: "the model did not answer in time".into() },
        SessionEvent::Compacting { reason: CompactReason::Auto },
        SessionEvent::Compacted {
            reason: CompactReason::Auto,
            before: Some(188_000),
            summary: Some(
                "Section 12 is being tightened: its two opening paragraphs repeat the section before it.".into(),
            ),
        },
        SessionEvent::Text {
            text: "I dropped the two repeated paragraphs; the section now starts from the first command:".into(),
        },
        SessionEvent::Diff {
            call: Some(CallId(2)),
            path: "guide/12-local-setup.md".into(),
            lines: vec![removed, added, context],
        },
        SessionEvent::Question {
            id: QuestionId(4),
            text: "Should this section name the support channel?".into(),
            options: vec!["Name it".into(), "Leave it out".into()],
        },
        SessionEvent::Answered { id: QuestionId(4), text: "Leave it out".into() },
        SessionEvent::Approval {
            call: CallId(2),
            name: "change".into(),
            detail: "guide/12-local-setup.md: 3 lines".into(),
            reason: Some("writes a section".into()),
            always: false,
        },
        SessionEvent::State { state: SessionState::Waiting },
        SessionEvent::Usage { model: Some("fast".into()), tokens: tokens(18_400, 960), cost_micros: Some(21_000) },
    ]
}

/// The reviewing session's turn: several groups of tool calls around an intermediate reply, then a failed tool and
/// a failed turn.
fn reviewed_turn() -> Vec<SessionEvent> {
    vec![
        SessionEvent::Prompt { text: "Review section 11: are its terms and its steps consistent?".into() },
        SessionEvent::State { state: SessionState::Running },
        SessionEvent::Thinking {
            text: "Read section 11, then check it against the glossary and the steps before it.".into(),
        },
        SessionEvent::ToolCall { call: CallId(1), name: "section".into(), detail: "11".into() },
        SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: "3 412 characters".into() },
        SessionEvent::ToolCall { call: CallId(2), name: "glossary".into(), detail: "handbook".into() },
        SessionEvent::ToolDone { call: CallId(2), outcome: ToolOutcome::Ok, text: "48 terms".into() },
        SessionEvent::ToolCall { call: CallId(3), name: "search".into(), detail: "deploy".into() },
        SessionEvent::ToolDone { call: CallId(3), outcome: ToolOutcome::Ok, text: "7 hits".into() },
        SessionEvent::Text { text: "The terms are consistent. Checking the steps next.".into() },
        SessionEvent::ToolCall { call: CallId(4), name: "steps".into(), detail: "sections 9–11".into() },
        SessionEvent::ToolDone { call: CallId(4), outcome: ToolOutcome::Ok, text: "14 steps".into() },
        SessionEvent::ToolCall { call: CallId(5), name: "review".into(), detail: "11".into() },
        SessionEvent::ToolDone {
            call: CallId(5),
            outcome: ToolOutcome::Failed,
            text: "the review model timed out".into(),
        },
        SessionEvent::Usage { model: Some("strong".into()), tokens: tokens(27_300, 1_450), cost_micros: Some(38_000) },
        SessionEvent::TurnEnd { outcome: TurnOutcome::Failed { reason: "the review model timed out".into() } },
        SessionEvent::State { state: SessionState::Idle },
    ]
}

/// The moment of the `index`-th event of a turn that starts at `hour:minute`, seven seconds apart.
fn moment(hour: u32, minute: u32, index: usize) -> Timestamp {
    let seconds = u32::try_from(index).unwrap_or(0) * 7;
    let minute = minute + seconds / 60;
    Timestamp(format!("2026-12-09T{hour:02}:{minute:02}:{:02}+07:00", seconds % 60))
}

/// A turn's events, each with its moment, from `hour:minute`.
fn stamped(hour: u32, minute: u32, events: Vec<SessionEvent>) -> Vec<Stamped> {
    events.into_iter().enumerate().map(|(i, event)| Stamped { at: moment(hour, minute, i), event }).collect()
}

/// The planning session's turn, stamped.
fn planned_stamped() -> Vec<Stamped> {
    stamped(21, 38, planned_turn())
}

/// The drafting session's turn so far, stamped.
fn drafting_stamped() -> Vec<Stamped> {
    stamped(19, 0, drafting_turn())
}

/// The reviewing session's turn, stamped.
fn reviewed_stamped() -> Vec<Stamped> {
    stamped(18, 29, reviewed_turn())
}

/// The events of a turn with their places, from `seq` 1.
fn numbered(events: Vec<Stamped>) -> impl Iterator<Item = (Seq, Stamped)> {
    std::iter::successors(Some(Seq::FIRST), |seq| Some(seq.next())).zip(events)
}

/// The drafting session's history: its turn so far, numbered.
fn drafted_entries() -> Vec<SessionEntry> {
    numbered(drafting_stamped()).map(|(seq, Stamped { at, event })| SessionEntry { seq, at, event }).collect()
}

fn request(id: &str) -> RequestId {
    RequestId(id.into())
}

fn accepted(id: &str) -> Accepted {
    Accepted { request_id: request(id) }
}

fn unknown_session() -> SessionId {
    SessionId("s9".into())
}

fn not_found() -> WireError {
    SessionErrorCode::SessionNotFound.error("no session named s9")
}

fn busy() -> WireError {
    SessionErrorCode::SessionBusy.error("session s2 is in a turn")
}
/// The sample workspace every fixture works in.
fn sample() -> WorkspaceId {
    WorkspaceId("handbook".into())
}
