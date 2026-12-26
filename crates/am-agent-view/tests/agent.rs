//! The agent screen over scripted sessions: snapshots at the three size tiers, approvals, questions, scrolling.

#![allow(clippy::unwrap_used, reason = "tests")]

use am_agent_view::{AgentAction, AgentView, Entry, ToolStatus, APPROVAL, CONTEXT};
use am_session_proto::fake::{settled, until, Script, Scripted};
use am_session_proto::{
    Attachment, CallId, Change, DiffRow, QuestionId, SessionClient, SessionEvent, SessionInput, SessionState, Tokens,
    ToolOutcome, TurnOutcome,
};
use am_tui_kit::snap;
use am_tui_kit::theme::{Caps, Theme};
use am_tui_runtime::{RenderCx, Tier};
use ratatui::buffer::Buffer;
use ratatui::layout::Rect;
use std::path::PathBuf;

fn theme() -> Theme {
    Theme::resolve(&am_tokens::NEUTRAL, &Caps::text())
}

fn text(s: &str) -> SessionEvent {
    SessionEvent::Text { text: s.into() }
}

fn tool(call: u64, name: &str, detail: &str) -> SessionEvent {
    SessionEvent::ToolCall { call: CallId(call), name: name.into(), detail: detail.into() }
}

fn stream() -> Script {
    let row = |change, s: &str| DiffRow::new(change, s);
    Script::new().turn(vec![
        SessionEvent::Thinking { text: "The author wants the siege earlier.\n".into() },
        SessionEvent::Thinking { text: "Read the outline first.".into() },
        text("I'll read the outline "),
        text("first."),
        tool(1, "Read", "大纲/卷二.md"),
        SessionEvent::ToolOutput {
            call: CallId(1),
            text: "# 卷二\n第23章 剑气长城\n第24章 北门\n第25章 家书\n第26章 出城\n第27章 归途".into(),
        },
        SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: String::new() },
        tool(2, "Edit", "大纲/卷二.md"),
        SessionEvent::Diff {
            call: Some(CallId(2)),
            path: "大纲/卷二.md".into(),
            lines: vec![
                row(Change::Hunk, "@@ -2,3 +2,3 @@"),
                row(Change::Context, "第23章 剑气长城"),
                row(Change::Removed, "第24章 北门"),
                row(Change::Added, "第24章 围城"),
                row(Change::Context, "第25章 家书"),
            ],
        },
        SessionEvent::ToolDone { call: CallId(2), outcome: ToolOutcome::Ok, text: "updated".into() },
        text("Moved the **siege** to chapter 24:\n\n- 24 is now 围城\n- 25 keeps the letter\n"),
        SessionEvent::Usage {
            model: Some("sonnet-5-5".into()),
            tokens: Tokens { input: 12_000, output: 800, cache_read: 30_000, cache_write: 0 },
            cost_micros: Some(41_000),
        },
    ])
}

/// A session on `script`, attached, with the view fed up to the handshake.
fn open(script: Script) -> (Scripted, Attachment, AgentView) {
    let mut host = Scripted::new().with(script).model("sonnet-5-5");
    let id = host.open("chat").unwrap();
    let a = host.attach(&id).unwrap();
    let mut view = AgentView::default();
    for e in until(&a.events, |e| matches!(e, SessionEvent::Attached { .. })) {
        view.apply(e);
    }
    (host, a, view)
}

/// Send `input` and fold what the session answers until it settles.
fn send(a: &Attachment, view: &mut AgentView, input: SessionInput) {
    a.input.send(input).unwrap();
    for e in until(&a.events, settled) {
        view.apply(e);
    }
}

fn prompt(a: &Attachment, view: &mut AgentView, s: &str) {
    for c in s.chars() {
        view.key(am_tui_runtime::Key::char(c));
    }
    let input = view.update(AgentAction::Send).unwrap();
    send(a, view, input);
}

fn draw(view: &AgentView, w: u16, h: u16) -> (Theme, Buffer) {
    let t = theme();
    let area = Rect::new(0, 0, w, h);
    let mut buf = Buffer::empty(area);
    let cx = RenderCx { theme: &t, tick: 0, tier: Tier::of(w, (100, 140)) };
    view.draw(&cx, area, &mut buf, true);
    (t, buf)
}

fn snapshot(name: &str, view: &AgentView, w: u16, h: u16) {
    let (t, buf) = draw(view, w, h);
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/snapshots").join(format!("{name}.txt"));
    snap::check(&path, &snap::dump(&t, &buf));
}

fn screen(view: &AgentView, w: u16, h: u16) -> String {
    let (t, buf) = draw(view, w, h);
    snap::dump(&t, &buf).split("--\n").next().unwrap().to_string()
}

#[test]
fn a_streamed_turn_at_the_three_tiers() {
    let (_host, a, mut view) = open(stream());
    prompt(&a, &mut view, "move the siege to 24");
    assert_eq!(view.state(), Some(SessionState::Idle));
    assert_eq!(view.tokens().total(), 42_800);
    let kinds: Vec<&str> = view
        .transcript()
        .entries()
        .iter()
        .map(|e| match e {
            Entry::Prompt(_) => "prompt",
            Entry::Thinking(_) => "thinking",
            Entry::Reply(_) => "reply",
            Entry::Tool(_) => "tool",
            Entry::Diff { .. } => "diff",
            _ => "other",
        })
        .collect();
    assert_eq!(kinds, ["prompt", "thinking", "reply", "tool", "tool", "diff", "reply"]);
    snapshot("stream_narrow", &view, 80, 24);
    snapshot("stream_medium", &view, 120, 30);
    snapshot("stream_wide", &view, 160, 40);
    view.update(AgentAction::Thinking);
    assert!(screen(&view, 160, 40).contains("✻ The author wants the siege earlier."));
}

#[test]
fn a_tool_call_waits_on_the_approval_layer() {
    let script = Script::new().turn(vec![
        text("Running the checks."),
        tool(1, "Bash", "cargo test"),
        SessionEvent::Approval {
            call: CallId(1),
            name: "Bash".into(),
            detail: "cargo test".into(),
            reason: Some("it calls a model".into()),
            always: false,
        },
        SessionEvent::ToolOutput { call: CallId(1), text: "3 findings".into() },
        SessionEvent::ToolDone { call: CallId(1), outcome: ToolOutcome::Ok, text: String::new() },
    ]);
    let (_host, a, mut view) = open(script);
    prompt(&a, &mut view, "check 023");
    assert_eq!(view.state(), Some(SessionState::Waiting));
    assert_eq!(view.contexts(), [APPROVAL, CONTEXT]);
    snapshot("approval", &view, 120, 30);

    let input = view.update(AgentAction::Allow).unwrap();
    assert_eq!(input, SessionInput::Approve { call: CallId(1), allow: true });
    assert_eq!(view.contexts(), [CONTEXT]);
    send(&a, &mut view, input);
    let Some(Entry::Tool(t)) = view.transcript().entries().last() else { panic!("a tool card last") };
    assert_eq!((t.status, t.output.as_slice()), (ToolStatus::Done, ["3 findings".to_string()].as_slice()));
}

#[test]
fn a_question_is_answered_by_choice_and_a_failed_turn_shows() {
    let script = Script::new()
        .turn(vec![SessionEvent::Question {
            id: QuestionId(7),
            text: "Should 宁姚 know his name in 023?".into(),
            options: vec!["yes, she guesses".into(), "no, keep it for 025".into()],
        }])
        .turn(vec![
            SessionEvent::Notice { level: am_session_proto::Level::Warn, text: "the budget is at 90%".into() },
            SessionEvent::TurnEnd { outcome: TurnOutcome::Failed { reason: "exit 1".into() } },
        ]);
    let (_host, a, mut view) = open(script);
    prompt(&a, &mut view, "plan 023");
    snapshot("question", &view, 120, 30);
    assert_eq!(view.update(AgentAction::Choose(3)), None);
    let input = view.update(AgentAction::Choose(2)).unwrap();
    assert_eq!(input, SessionInput::Answer { question: QuestionId(7), text: "no, keep it for 025".into() });
    send(&a, &mut view, input);
    prompt(&a, &mut view, "go on");
    let s = screen(&view, 120, 30);
    assert!(s.contains("↳ no, keep it for 025"), "{s}");
    assert!(s.contains("! the budget is at 90%"), "{s}");
    assert!(s.contains("⎿ failed: exit 1"), "{s}");
    assert_eq!(view.update(AgentAction::Cancel), None, "nothing runs");
}

#[test]
fn a_long_transcript_scrolls_and_follows_the_end() {
    let mut view = AgentView::default();
    for i in 0..300 {
        view.apply(SessionEvent::Prompt { text: format!("prompt {i}") });
    }
    let s = screen(&view, 80, 20);
    assert!(s.contains("prompt 299") && !s.contains("prompt 290"), "{s}");
    view.update(AgentAction::Top);
    assert!(screen(&view, 80, 20).contains("› prompt 0\n"));
    view.update(AgentAction::PageDown);
    let s = screen(&view, 80, 20);
    assert!(s.contains("prompt 7") && !s.contains("prompt 0\n"), "{s}");
    view.scroll_by(-1000);
    view.update(AgentAction::Bottom);
    view.apply(SessionEvent::Prompt { text: "new".into() });
    assert!(screen(&view, 80, 20).contains("› new"));
}

#[test]
fn the_composer_sends_prompts_and_ignores_blank_ones() {
    let mut view = AgentView::default();
    assert_eq!(view.update(AgentAction::Send), None);
    view.paste("a\r\nb");
    view.update(AgentAction::Left);
    view.update(AgentAction::Backspace);
    assert_eq!(view.composer().text(), "ab");
    assert_eq!(view.update(AgentAction::Send), Some(SessionInput::Prompt { text: "ab".into() }));
    view.apply(SessionEvent::State { state: SessionState::Running });
    assert!(view.moving());
    assert_eq!(view.update(AgentAction::Cancel), Some(SessionInput::Cancel));
}
