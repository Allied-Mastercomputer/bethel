//! The agent screen's state and drawing: the transcript above, a rule, the composer, a rule, the status line; the
//! approval layer floats over the transcript's foot while a tool call waits.
#![allow(
    clippy::cast_possible_truncation,
    reason = "terminal coordinates: a transcript row in view and a line's cells fit in u16"
)]

use crate::composer::Composer;
use crate::keys::{AgentAction, APPROVAL, CONTEXT};
use crate::text::AgentTexts;
use crate::transcript::{Entry, Tool, ToolStatus, Transcript};
use am_session_proto::{
    CallId, Change, Level, QuestionId, SessionEvent, SessionInput, SessionState, Tokens, TurnOutcome,
};
use am_tui_kit::theme::Theme;
use am_tui_kit::widgets::{
    flow, markdown, put, put_right, spinner, width, Change as KitChange, Diff, DiffLine, Edge, Float, InputBox,
    ToolCard, ToolState,
};
use am_tui_runtime::{Key, RenderCx, Tier};
use ratatui::buffer::Buffer;
use ratatui::layout::{Position, Rect};
use ratatui::style::{Modifier, Style};
use ratatui::text::{Line, Span};
use std::cell::Cell;
use std::collections::VecDeque;

/// A tool call waiting for the author.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Asking {
    call: CallId,
    name: String,
    detail: String,
    reason: Option<String>,
}

/// The agent screen of one session.
#[derive(Debug, Default)]
pub struct AgentView {
    texts: AgentTexts,
    transcript: Transcript,
    composer: Composer,
    state: Option<SessionState>,
    model: Option<String>,
    asking: VecDeque<Asking>,
    question: Option<(QuestionId, Vec<String>)>,
    /// Tokens and cost of the turns that ended, and of the turn in flight.
    spent: (Tokens, u64),
    turn: (Tokens, u64),
    show_thinking: bool,
    /// The first transcript row in view; `None` follows the end.
    scroll: Option<usize>,
    /// The transcript's rows and the rows in view, as last drawn.
    seen: Cell<(usize, usize)>,
}

const COMPOSER_LINES: u16 = 6;

impl AgentView {
    #[must_use]
    pub fn new(texts: AgentTexts) -> AgentView {
        AgentView { texts, ..AgentView::default() }
    }

    #[must_use]
    pub const fn transcript(&self) -> &Transcript {
        &self.transcript
    }

    #[must_use]
    pub const fn composer(&self) -> &Composer {
        &self.composer
    }

    #[must_use]
    pub const fn state(&self) -> Option<SessionState> {
        self.state
    }

    /// Tokens of the whole session so far.
    #[must_use]
    pub const fn tokens(&self) -> Tokens {
        self.spent.0.plus(self.turn.0)
    }

    /// The keymap contexts the view wants now, the first winning.
    #[must_use]
    pub fn contexts(&self) -> Vec<&'static str> {
        if self.asking.is_empty() {
            vec![CONTEXT]
        } else {
            vec![APPROVAL, CONTEXT]
        }
    }

    /// Something on screen moves: a turn or a tool runs.
    #[must_use]
    pub fn moving(&self) -> bool {
        self.state == Some(SessionState::Running)
            || self.transcript.entries().iter().any(|e| matches!(e, Entry::Tool(t) if t.status == ToolStatus::Running))
    }

    /// Fold one event of the session into the view.
    pub fn apply(&mut self, event: SessionEvent) {
        let t = &mut self.transcript;
        match event {
            SessionEvent::Attached { info, .. } => {
                t.clear();
                self.asking.clear();
                self.question = None;
                self.spent = (Tokens::default(), 0);
                self.turn = (Tokens::default(), 0);
                self.state = Some(info.state);
                self.model = info.model;
            }
            SessionEvent::State { state } => self.state = Some(state),
            SessionEvent::Prompt { text } => t.push(Entry::Prompt(text)),
            SessionEvent::Text { text } => t.reply(&text),
            SessionEvent::Thinking { text } => t.thinking(&text),
            SessionEvent::ToolCall { call, name, detail } => {
                t.push(Entry::Tool(Tool { call, name, detail, output: Vec::new(), status: ToolStatus::Running }));
            }
            SessionEvent::ToolOutput { call, text } => {
                t.tool(call, |c| c.output.extend(text.lines().map(str::to_string)));
            }
            SessionEvent::ToolDone { call, outcome, text } => t.tool_done(call, outcome, &text),
            SessionEvent::Diff { path, lines, .. } => t.push(Entry::Diff { path, lines }),
            SessionEvent::Approval { call, name, detail, reason, .. } => {
                t.tool(call, |c| c.status = ToolStatus::Asking);
                self.asking.push_back(Asking { call, name, detail, reason });
            }
            SessionEvent::Approved { call, allow } => {
                self.asking.retain(|a| a.call != call);
                if allow {
                    t.tool(call, |c| c.status = ToolStatus::Running);
                }
            }
            SessionEvent::Question { id, text, options } => {
                self.question = Some((id, options.clone()));
                t.push(Entry::Question { id, text, options, answer: None });
            }
            SessionEvent::Answered { id, text } => {
                t.answered(id, &text);
                if self.question.as_ref().is_some_and(|(q, _)| *q == id) {
                    self.question = None;
                }
            }
            SessionEvent::Usage { model, tokens, cost_micros } => {
                self.turn = (tokens, cost_micros.unwrap_or(0));
                if model.is_some() {
                    self.model = model;
                }
            }
            SessionEvent::CompactFailed { error, .. } => {
                let text = format!("The earlier conversation could not be shortened: {error}");
                t.push(Entry::Notice { level: Level::Warn, text });
            }
            SessionEvent::Compacted { before, .. } => {
                let held = before.map_or_else(String::new, |n| format!(" (it held {n} tokens)"));
                let text = format!("The earlier conversation was shortened to fit the model's context{held}.");
                t.push(Entry::Notice { level: Level::Info, text });
            }
            SessionEvent::Notice { level, text } => t.push(Entry::Notice { level, text }),
            SessionEvent::TurnEnd { outcome } => {
                self.spent = (self.spent.0.plus(self.turn.0), self.spent.1 + self.turn.1);
                self.turn = (Tokens::default(), 0);
                self.asking.clear();
                self.question = None;
                if outcome != TurnOutcome::Done {
                    t.push(Entry::Ended(outcome));
                }
            }
            _ => {}
        }
    }

    /// A key no binding took: printable text goes into the composer.
    pub fn key(&mut self, key: Key) -> bool {
        key.text().is_some_and(|c| {
            self.composer.insert(c);
            true
        })
    }

    pub fn paste(&mut self, text: &str) {
        self.composer.insert_str(text);
    }

    /// Scroll by `lines` (negative: up), as the mouse wheel does.
    pub fn scroll_by(&mut self, lines: i32) {
        let (total, room) = self.seen.get();
        let last = total.saturating_sub(room);
        let top = self.scroll.unwrap_or(last);
        let to = top.saturating_add_signed(lines as isize).min(last);
        self.scroll = if to >= last { None } else { Some(to) };
    }

    /// Carry out `action`; what the session must hear, if anything.
    pub fn update(&mut self, action: AgentAction) -> Option<SessionInput> {
        let page = i32::try_from(self.seen.get().1.saturating_sub(2).max(1)).unwrap_or(i32::MAX);
        match action {
            AgentAction::Send => {
                if self.composer.text().trim().is_empty() {
                    return None;
                }
                let text = self.composer.take();
                return Some(match &self.question {
                    Some((question, _)) => SessionInput::Answer { question: *question, text },
                    None => SessionInput::Prompt { text },
                });
            }
            AgentAction::Choose(n) => {
                let (question, options) = self.question.as_ref()?;
                let text = options.get(usize::from(n).checked_sub(1)?)?.clone();
                return Some(SessionInput::Answer { question: *question, text });
            }
            AgentAction::Cancel => {
                return matches!(self.state, Some(SessionState::Running | SessionState::Waiting))
                    .then_some(SessionInput::Cancel);
            }
            AgentAction::Allow | AgentAction::Deny => {
                let a = self.asking.pop_front()?;
                return Some(SessionInput::Approve { call: a.call, allow: action == AgentAction::Allow });
            }
            AgentAction::Newline => self.composer.insert('\n'),
            AgentAction::ScrollUp => self.scroll_by(-3),
            AgentAction::ScrollDown => self.scroll_by(3),
            AgentAction::PageUp => self.scroll_by(-page),
            AgentAction::PageDown => self.scroll_by(page),
            AgentAction::Top => self.scroll = Some(0),
            AgentAction::Bottom => self.scroll = None,
            AgentAction::Thinking => self.show_thinking = !self.show_thinking,
            AgentAction::Left => self.composer.left(),
            AgentAction::Right => self.composer.right(),
            AgentAction::Home => self.composer.home(),
            AgentAction::End => self.composer.end(),
            AgentAction::Backspace => self.composer.backspace(),
            AgentAction::Delete => self.composer.delete(),
        }
        None
    }

    /// Draw into `area`; where the terminal cursor goes when `focused`.
    pub fn draw(&self, cx: &RenderCx<'_>, area: Rect, buf: &mut Buffer, focused: bool) -> Option<Position> {
        let t = cx.theme;
        if area.width < 12 || area.height < 6 {
            return None;
        }
        let inner = Rect { x: area.x + 1, width: area.width - 2, ..area };
        let placeholder = match (&self.question, self.state) {
            (Some(_), _) => &self.texts.answer,
            (None, Some(SessionState::Running)) => &self.texts.busy,
            _ => &self.texts.placeholder,
        };
        let input = InputBox {
            prompt: t.glyph(t.glyphs.prompt),
            text: self.composer.text(),
            cursor: self.composer.cursor(),
            placeholder,
            focused,
            edge: Edge::Bare,
            max_lines: COMPOSER_LINES,
        };
        let input_h = input.height(inner.width).clamp(1, COMPOSER_LINES);
        let foot = input_h + 3;
        let body = Rect { height: area.height - foot, ..inner };
        let rule = |y: u16, buf: &mut Buffer| {
            put(
                buf,
                area.x,
                y,
                area.width,
                vec![Span::styled(t.glyph(t.glyphs.rule).repeat(area.width as usize), t.hue(t.rule))],
            );
        };
        rule(body.bottom(), buf);
        let cursor = input.draw(t, Rect { y: body.bottom() + 1, height: input_h, ..inner }, buf);
        rule(body.bottom() + 1 + input_h, buf);
        self.status(cx, Rect { y: area.bottom() - 1, height: 1, ..inner }, buf);
        self.body(cx, body, buf);
        if let Some(a) = self.asking.front() {
            self.approval(t, a, body, buf);
        }
        cursor
    }

    fn status(&self, cx: &RenderCx<'_>, row: Rect, buf: &mut Buffer) {
        let t = cx.theme;
        let words = &self.texts;
        let (icon, word, hue) = match self.state {
            Some(SessionState::Running) => (spinner(cx.tick * 33, true), &words.working, t.run),
            Some(SessionState::Waiting) => ("?", &words.waiting, t.gold),
            Some(SessionState::Ended) => (t.glyph(t.glyphs.separator_dot), &words.ended, t.t3),
            _ => (t.glyph(t.glyphs.status_waiting), &words.idle, t.t3),
        };
        put(buf, row.x, row.y, row.width, vec![Span::styled(format!("{icon} {word}"), t.hue(hue))]);
        let mut right = Vec::new();
        if let Some(m) = &self.model {
            right.push(m.clone());
        }
        let total = self.tokens().total();
        if total > 0 {
            right.push(format!("{} {}", count(total), words.tokens));
        }
        let cost = self.spent.1 + self.turn.1;
        if cost > 0 {
            right.push(format!("${}.{:02}", cost / 1_000_000, cost % 1_000_000 / 10_000));
        }
        let text = right.join(&format!(" {} ", t.glyph(t.glyphs.separator_dot)));
        let w = width(&text) as u16;
        put_right(buf, row.right(), row.y, w, vec![Span::styled(text, t.caption())]);
    }

    /// The transcript rows in view: only the entries that cross the view are drawn.
    fn body(&self, cx: &RenderCx<'_>, area: Rect, buf: &mut Buffer) {
        let key = (area.width, cx.tier, self.show_thinking);
        let heights = self.transcript.heights(key, |e| self.height(cx, e, area.width));
        let total: usize = heights.iter().map(|h| usize::from(*h)).sum();
        let room = usize::from(area.height);
        self.seen.set((total, room));
        let last = total.saturating_sub(room);
        let top = self.scroll.map_or(last, |s| s.min(last));
        let mut start = 0;
        for (e, h) in self.transcript.entries().iter().zip(heights) {
            let end = start + usize::from(h);
            if end > top && start < top + room {
                if start >= top && end <= top + room {
                    let y = area.y + (start - top) as u16;
                    self.entry(cx, e, Rect { y, height: h, ..area }, buf);
                } else {
                    let mut scratch = Buffer::empty(Rect { x: area.x, y: 0, width: area.width, height: h });
                    self.entry(cx, e, scratch.area, &mut scratch);
                    for row in start.max(top)..end.min(top + room) {
                        let (from, to) = ((row - start) as u16, area.y + (row - top) as u16);
                        for x in area.x..area.right() {
                            buf[(x, to)] = scratch[(x, from)].clone();
                        }
                    }
                }
            }
            if start >= top + room {
                break;
            }
            start = end;
        }
    }

    fn max_output(tier: Tier) -> usize {
        match tier {
            Tier::Narrow => 3,
            Tier::Medium => 5,
            Tier::Wide => 8,
        }
    }

    /// Rows of `e` at `w` cells, the blank row after it included.
    fn height(&self, cx: &RenderCx<'_>, e: &Entry, w: u16) -> u16 {
        let rows = match e {
            Entry::Tool(tool) => {
                let output: Vec<&str> = tool.output.iter().map(String::as_str).collect();
                card(tool, &output, Self::max_output(cx.tier)).height()
            }
            _ => self.lines(cx, e, w).len() as u16,
        };
        rows + 1
    }

    fn entry(&self, cx: &RenderCx<'_>, e: &Entry, area: Rect, buf: &mut Buffer) {
        if let Entry::Tool(tool) = e {
            let frame = spinner(cx.tick * 33, true);
            let output: Vec<&str> = tool.output.iter().map(String::as_str).collect();
            let mut c = card(tool, &output, Self::max_output(cx.tier));
            if let ToolState::Running { .. } = c.state {
                c.state = ToolState::Running { frame };
            }
            c.draw(cx.theme, area, buf);
            return;
        }
        for (i, line) in self.lines(cx, e, area.width).into_iter().enumerate() {
            let y = area.y + i as u16;
            if y >= area.bottom() {
                break;
            }
            put(buf, area.x, y, area.width, line.spans);
        }
    }

    /// The rows of every entry but a tool card.
    fn lines(&self, cx: &RenderCx<'_>, e: &Entry, w: u16) -> Vec<Line<'static>> {
        let t = cx.theme;
        let words = &self.texts;
        let wide = w.saturating_sub(2) as usize;
        let lead = |s: &str, style: Style| [Span::styled(s.to_string(), style)];
        let pad = [Span::raw("  ")];
        match e {
            Entry::Prompt(text) => flow(
                &[Span::styled(text.clone(), t.body())],
                wide + 2,
                &lead(&format!("{} ", t.glyph(t.glyphs.chevron)), t.hue(t.accent)),
                &pad,
            ),
            Entry::Reply(text) => {
                let mut out = markdown(t, text, w.saturating_sub(2));
                for (i, line) in out.iter_mut().enumerate() {
                    let head = if i == 0 {
                        Span::styled(format!("{} ", t.glyph(t.glyphs.dot)), t.body())
                    } else {
                        Span::raw("  ")
                    };
                    line.spans.insert(0, head);
                }
                out
            }
            Entry::Thinking(text) => {
                let style = t.caption().add_modifier(Modifier::ITALIC);
                if self.show_thinking {
                    flow(
                        &[Span::styled(text.trim().to_string(), style)],
                        wide + 2,
                        &lead(&format!("{} ", t.glyph(t.glyphs.thinking)), style),
                        &pad,
                    )
                } else {
                    let n = text.trim().lines().count();
                    let (mark, sep) = (t.glyph(t.glyphs.thinking), t.glyph(t.glyphs.separator_dot));
                    vec![Line::from(vec![Span::styled(
                        format!("{mark} {} {sep} {n} {}", words.thinking, words.lines),
                        style,
                    )])]
                }
            }
            Entry::Diff { path, lines } => diff(t, path, lines, w, Self::max_output(cx.tier) * 3, &words.lines),
            Entry::Question { text, options, answer, .. } => {
                let mut out = flow(&[Span::styled(text.clone(), t.body())], wide + 2, &lead("? ", t.hue(t.gold)), &pad);
                for (i, o) in options.iter().enumerate() {
                    out.push(Line::from(vec![Span::raw("  "), Span::styled(format!("{}. {o}", i + 1), t.label())]));
                }
                match answer {
                    Some(a) => out.push(Line::from(vec![Span::styled(format!("  ↳ {a}"), t.caption())])),
                    None if !options.is_empty() => {
                        out.push(Line::from(vec![Span::styled(format!("  {}", words.choose), t.caption())]));
                    }
                    None => {}
                }
                out
            }
            Entry::Notice { level, text } => {
                let hue = match level {
                    Level::Fail => t.fail,
                    Level::Warn => t.warn,
                    _ => t.info,
                };
                flow(&[Span::styled(text.clone(), t.hue(hue))], wide + 2, &lead("! ", t.hue(hue)), &pad)
            }
            Entry::Ended(outcome) => {
                let (text, hue) = match outcome {
                    TurnOutcome::Failed { reason } => (format!("{}: {reason}", words.failed), t.fail),
                    _ => (words.cancelled.clone(), t.warn),
                };
                vec![Line::from(vec![Span::styled(format!("  ⎿ {text}"), t.hue(hue))])]
            }
            Entry::Tool(_) => Vec::new(),
        }
    }

    fn approval(&self, t: &Theme, a: &Asking, body: Rect, buf: &mut Buffer) {
        let words = &self.texts;
        let rows = if a.reason.is_some() { 6 } else { 5 };
        let area = Rect {
            x: body.x,
            y: body.bottom().saturating_sub(rows),
            width: body.width.min(72),
            height: rows.min(body.height),
        };
        let hints = [("y", words.allow.as_str()), ("n", words.deny.as_str())];
        let inner = Float { title: Some(&words.approval), hints: &hints }.draw(t, area, buf);
        let head = vec![
            Span::styled("? ", t.hue(t.gold)),
            Span::styled(a.name.clone(), t.title()),
            Span::styled(format!(" {}", a.detail), t.label()),
        ];
        put(buf, inner.x, inner.y, inner.width, head);
        if let Some(r) = &a.reason {
            put(buf, inner.x, inner.y + 1, inner.width, vec![Span::styled(r.clone(), t.caption())]);
        }
    }
}

/// The steady dot of a running tool, as the terminal draws it.
fn dot() -> &'static str {
    let t = am_tui_kit::theme::theme();
    t.glyph(t.glyphs.dot)
}

fn card<'a>(tool: &'a Tool, output: &'a [&'a str], max_output: usize) -> ToolCard<'a> {
    let state = match tool.status {
        ToolStatus::Asking => ToolState::Asking,
        ToolStatus::Running => ToolState::Running { frame: dot() },
        ToolStatus::Done => ToolState::Done,
        ToolStatus::Failed => ToolState::Failed,
        ToolStatus::Denied => ToolState::Denied,
    };
    ToolCard { state, name: &tool.name, detail: &tool.detail, elapsed: None, output, max_output, selected: false }
}

/// A diff entry: the path, then at most `max` rows of the diff indented under it.
fn diff(
    t: &Theme,
    path: &str,
    rows: &[am_session_proto::DiffRow],
    w: u16,
    max: usize,
    lines: &str,
) -> Vec<Line<'static>> {
    let kit: Vec<DiffLine<'_>> = rows
        .iter()
        .map(|r| DiffLine {
            change: match r.change {
                Change::Added => KitChange::Added,
                Change::Removed => KitChange::Removed,
                Change::Hunk => KitChange::Hunk,
                _ => KitChange::Context,
            },
            old: r.old,
            new: r.new,
            text: &r.text,
            words: &[],
        })
        .collect();
    let numbers = rows.iter().any(|r| r.old.is_some() || r.new.is_some());
    let mut body = Diff { lines: &kit, numbers, top: 0 }.rows(t, w.saturating_sub(4));
    let hidden = body.len().saturating_sub(max);
    body.truncate(max);
    let mut out =
        vec![Line::from(vec![Span::styled("✎ ", t.hue(t.accent)), Span::styled(path.to_string(), t.label())])];
    for mut line in body {
        line.spans.insert(0, Span::raw("    "));
        out.push(line);
    }
    if hidden > 0 {
        out.push(Line::from(vec![Span::styled(
            format!("    {} {hidden} {lines}", t.glyph(t.glyphs.ellipsis)),
            t.caption(),
        )]));
    }
    out
}

/// `n` in short: 950, 12.3k, 4.1M.
fn count(n: u64) -> String {
    match n {
        0..=999 => n.to_string(),
        1_000..=999_999 => format!("{}.{}k", n / 1_000, n % 1_000 / 100),
        _ => format!("{}.{}M", n / 1_000_000, n % 1_000_000 / 100_000),
    }
}
