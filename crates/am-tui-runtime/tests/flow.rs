//! A toy app driven by a scripted run of messages: chords and which-key, an effect and its outcome, the command
//! line, a profile switch, the mouse (focus, wheel, divider drag, selection copied), motion frames and the confirm.

#![allow(clippy::expect_used, reason = "a test: a failed setup fails the test")]

use am_tui_kit::theme::{Caps, Theme};
use am_tui_kit::widgets::put;
use am_tui_runtime::{
    App, CommandSpec, Commands, Divider, FocusRing, Inline, Key, KeyCode, Keymap, Mouse, MouseKind, Msg, Pointer,
    Profile, Region, Regions, RenderCx, Row, Runtime, UpdateCx,
};
use ratatui::backend::TestBackend;
use ratatui::layout::Rect;
use ratatui::text::Span;
use ratatui::{Frame, Terminal};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Pane {
    Left,
    Centre,
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum Act {
    Focus(Pane),
    Load,
    Open,
    Submit,
    Close,
    Keys(String),
    Quit,
}

enum Effect {
    Fetch(u32),
}

enum Outcome {
    Fetched(Vec<String>),
}

struct Toy {
    focus: FocusRing<Pane>,
    lines: Vec<String>,
    scroll: i16,
    split: u16,
    input: Option<String>,
    said: Option<String>,
    frames: u32,
}

impl App for Toy {
    type Action = Act;
    type Effect = Effect;
    type Outcome = Outcome;
    type Focus = Pane;

    fn contexts(&self) -> Vec<&'static str> {
        if self.input.is_some() {
            vec!["input"]
        } else {
            vec!["global"]
        }
    }

    fn update(&mut self, action: Act, cx: &mut UpdateCx<'_, Self>) {
        match action {
            Act::Focus(p) => {
                self.focus.set(p);
            }
            Act::Load => cx.effect(Effect::Fetch(3)),
            Act::Open => self.input = Some(String::new()),
            Act::Close => self.input = None,
            Act::Submit => {
                let line = self.input.take().unwrap_or_default();
                if let Err(e) = cx.command(&line) {
                    self.said = Some(e.to_string());
                }
            }
            Act::Keys(p) => cx.set_profile(&p),
            Act::Quit => cx.quit(),
        }
    }

    fn receive(&mut self, outcome: Outcome, _cx: &mut UpdateCx<'_, Self>) {
        let Outcome::Fetched(lines) = outcome;
        self.lines = lines;
    }

    fn key(&mut self, key: Key, _cx: &mut UpdateCx<'_, Self>) {
        if let (Some(input), Some(c)) = (&mut self.input, key.text()) {
            input.push(c);
        }
    }

    fn paste(&mut self, text: String, _cx: &mut UpdateCx<'_, Self>) {
        if let Some(input) = &mut self.input {
            input.push_str(&text);
        }
    }

    fn pointer(&mut self, p: Pointer<Pane>, cx: &mut UpdateCx<'_, Self>) {
        match p {
            Pointer::Click { target, .. } => cx.dispatch(Act::Focus(target)),
            Pointer::Wheel { lines, .. } => self.scroll += lines,
            Pointer::Resize { x, .. } => self.split = x,
        }
    }

    fn regions(&self, area: Rect) -> Regions<Pane> {
        Regions {
            regions: vec![
                Region { area: Rect { width: self.split, ..area }, target: Pane::Left, selectable: false },
                Region {
                    area: Rect { x: self.split + 1, width: area.width - self.split - 1, ..area },
                    target: Pane::Centre,
                    selectable: true,
                },
            ],
            dividers: vec![Divider { id: 0, x: self.split, top: 0, bottom: area.height }],
        }
    }

    fn confirm(&self, action: &Act) -> Option<String> {
        (*action == Act::Quit).then(|| "Quit the toy?".to_string())
    }

    fn moving(&self) -> bool {
        self.frames < 2
    }

    fn frame(&mut self) {
        self.frames += 1;
    }

    fn render(&self, f: &mut Frame<'_>, cx: &RenderCx<'_>) {
        let area = f.area();
        let buf = f.buffer_mut();
        let mark = |p| if self.focus.is(p) { "*" } else { " " };
        put(buf, 0, 0, self.split, vec![Span::raw(format!("{}left", mark(Pane::Left)))]);
        put(buf, 0, 1, self.split, vec![Span::raw(format!("s{} t{}", self.scroll, cx.tick))]);
        let x = self.split + 1;
        put(buf, x, 0, area.width - x, vec![Span::raw(format!("{}centre", mark(Pane::Centre)))]);
        for (i, l) in self.lines.iter().enumerate() {
            put(buf, x, 1 + u16::try_from(i).expect("few lines"), area.width - x, vec![Span::raw(l.clone())]);
        }
        let bottom = self.input.as_ref().map(|i| format!(":{i}")).or_else(|| self.said.clone()).unwrap_or_default();
        put(buf, 0, area.height - 1, area.width, vec![Span::raw(bottom)]);
    }
}

const COMMON: &[Row<Act>] = &[
    Row::new("global", "Ctrl-q", Act::Quit, "quit"),
    Row::new("global", ":", Act::Open, "command"),
    Row::new("input", "Enter", Act::Submit, "run"),
    Row::new("input", "Esc", Act::Close, "close"),
];

const VIM: &[Row<Act>] = &[
    Row::new("global", "Space l", Act::Load, "load"),
    Row::new("global", "Space w l", Act::Focus(Pane::Centre), "centre"),
    Row::new("global", "Ctrl-h", Act::Focus(Pane::Left), "focus left"),
];

const STANDARD: &[Row<Act>] = &[Row::new("global", "Ctrl-r", Act::Load, "load")];

fn commands() -> Commands<Act> {
    let mut c = Commands::new();
    c.extend(&[
        CommandSpec { name: "load", aliases: &[], usage: "", help: "load", parse: |_| Some(Act::Load), complete: None },
        CommandSpec {
            name: "keys",
            aliases: &[],
            usage: "<profile>",
            help: "key profile",
            parse: |a| (!a.is_empty()).then(|| Act::Keys(a.to_string())),
            complete: None,
        },
    ])
    .expect("commands");
    c
}

fn runtime() -> Runtime<Toy, Inline<impl FnMut(Effect) -> Outcome>> {
    let mut vim = Profile::new("vim", VIM).expect("vim").group("Space w", "window").expect("group");
    vim.extend(COMMON).expect("common");
    let mut standard = Profile::new("standard", STANDARD).expect("standard");
    standard.extend(COMMON).expect("common");
    let toy = Toy {
        focus: FocusRing::new(Pane::Centre, &[Pane::Left, Pane::Centre]),
        lines: Vec::new(),
        scroll: 0,
        split: 10,
        input: None,
        said: None,
        frames: 0,
    };
    let exec = Inline::new(|Effect::Fetch(n)| Outcome::Fetched((1..=n).map(|i| format!("line {i}")).collect()));
    let theme = Theme::resolve(&am_tokens::NEUTRAL, &Caps::text());
    Runtime::new(toy, exec, Keymap::new(vim).with(standard), commands(), theme)
}

fn screen(term: &Terminal<TestBackend>) -> String {
    let buf = term.backend().buffer();
    (0..buf.area.height)
        .map(|y| (0..buf.area.width).map(|x| buf[(x, y)].symbol()).collect::<String>().trim_end().to_string())
        .collect::<Vec<_>>()
        .join("\n")
}

fn keys<A: App, X: am_tui_runtime::Executor<A::Effect, A::Outcome>>(rt: &mut Runtime<A, X>, chord: &str) {
    for k in Key::chord(chord).expect("chord") {
        rt.step(Msg::Key(k));
    }
    rt.pump();
}

fn typed<A: App, X: am_tui_runtime::Executor<A::Effect, A::Outcome>>(rt: &mut Runtime<A, X>, text: &str) {
    for c in text.chars() {
        rt.step(Msg::Key(Key::char(c)));
    }
}

#[test]
fn a_scripted_session_through_the_runtime() {
    let mut rt = runtime();
    let mut term = Terminal::new(TestBackend::new(40, 8)).expect("terminal");
    rt.step(Msg::Resize(40, 8));

    keys(&mut rt, "Space");
    rt.draw(&mut term).expect("draw");
    let s = screen(&term);
    assert!(s.contains("Space") && s.contains("load") && s.contains("+window"), "which-key:\n{s}");

    keys(&mut rt, "l");
    rt.draw(&mut term).expect("draw");
    let s = screen(&term);
    assert!(s.contains("line 3") && !s.contains("+window"), "loaded:\n{s}");

    keys(&mut rt, "Ctrl-h");
    assert!(rt.app().focus.is(Pane::Left));
    keys(&mut rt, "Space w l");
    assert!(rt.app().focus.is(Pane::Centre));

    rt.step(Msg::Mouse(Mouse::new(MouseKind::Down, 2, 3)));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Up, 2, 3)));
    assert!(rt.app().focus.is(Pane::Left));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Wheel(1), 20, 3)));
    assert_eq!(rt.app().scroll, 3);
    let shifted = Mouse { shift: true, ..Mouse::new(MouseKind::Wheel(1), 20, 3) };
    rt.step(Msg::Mouse(shifted));
    assert_eq!(rt.app().scroll, 3, "Shift leaves the mouse to the terminal");

    rt.step(Msg::Mouse(Mouse::new(MouseKind::Down, 10, 2)));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Drag, 12, 2)));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Up, 12, 2)));
    assert_eq!(rt.app().split, 12);

    rt.draw(&mut term).expect("draw");
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Down, 13, 1)));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Drag, 18, 2)));
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Up, 18, 2)));
    assert!(rt.app().focus.is(Pane::Centre));
    assert_eq!(rt.take_clipboard(), vec!["line 1\nline 2".to_string()]);
    rt.draw(&mut term).expect("draw");
    let band = term.backend().buffer()[(15, 1)].bg;
    assert_eq!(band, Theme::resolve(&am_tokens::NEUTRAL, &Caps::text()).bg3, "the selection shows");

    keys(&mut rt, ":");
    typed(&mut rt, "lod");
    rt.draw(&mut term).expect("draw");
    assert!(screen(&term).ends_with(":lod"));
    keys(&mut rt, "Enter");
    assert_eq!(rt.app().said.as_deref(), Some("unknown command lod; did you mean load?"));

    keys(&mut rt, ":");
    typed(&mut rt, "keys standard");
    keys(&mut rt, "Enter");
    assert_eq!(rt.keymap().profile(), "standard");
    rt.app_mut().lines.clear();
    keys(&mut rt, "Space");
    assert!(rt.keymap().pending().is_empty(), "Space is no prefix in the standard profile");
    keys(&mut rt, "Ctrl-r");
    assert_eq!(rt.app().lines.len(), 3);

    assert!(rt.app().moving());
    rt.step(Msg::Tick);
    rt.step(Msg::Tick);
    assert!(!rt.app().moving());
    rt.draw(&mut term).expect("draw");
    assert!(screen(&term).contains("t2"));

    keys(&mut rt, "Ctrl-q");
    rt.draw(&mut term).expect("draw");
    let s = screen(&term);
    assert!(s.contains("Quit the toy?") && s.contains("Confirm"), "confirm:\n{s}");
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Down, 2, 3)));
    assert!(rt.app().focus.is(Pane::Centre), "the confirm takes the mouse too");
    keys(&mut rt, "x");
    assert_eq!(rt.confirming(), Some("Quit the toy?"));
    keys(&mut rt, "n");
    assert!(rt.confirming().is_none() && !rt.quitting());
    rt.step(Msg::Key(Key::plain(KeyCode::Char(':'))));
    typed(&mut rt, "load");
    keys(&mut rt, "Esc");
    assert!(rt.app().input.is_none());
    keys(&mut rt, "Ctrl-q y");
    assert!(rt.quitting());
}

#[test]
fn a_paste_and_an_outcome_from_outside_reach_the_app() {
    let mut rt = runtime();
    let tx = rt.sender();
    tx.send(Msg::Done(Outcome::Fetched(vec!["watched".into()]))).expect("send");
    assert_eq!(rt.pump(), 1);
    assert_eq!(rt.app().lines, vec!["watched".to_string()]);
    keys(&mut rt, ":");
    rt.step(Msg::Paste("keys\nstandard".into()));
    assert_eq!(rt.app().input.as_deref(), Some("keys\nstandard"), "a paste arrives whole, nothing submitted");
    let mouse_off = runtime().options(am_tui_runtime::Options { mouse: false, ..am_tui_runtime::Options::default() });
    let mut rt = mouse_off;
    rt.step(Msg::Mouse(Mouse::new(MouseKind::Wheel(1), 20, 3)));
    assert_eq!(rt.app().scroll, 0);
}
