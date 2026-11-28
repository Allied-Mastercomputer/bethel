//! The loop's core: messages in, the app's update, effects out, and the frame. It holds the keymap, the command
//! registry, the confirm gate, the mouse and the theme; the app holds its own state and never reaches past
//! [`UpdateCx`] and [`RenderCx`]. [`crate::terminal::run`] drives it on a real terminal; tests drive it with
//! [`Runtime::step`] and draw on ratatui's `TestBackend`.

use std::sync::mpsc::{channel, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, Instant};

use am_tui_kit::theme::Theme;
use am_tui_kit::widgets::{centred, width, Float, KeyHint, WhichKey};
use ratatui::backend::Backend;
use ratatui::buffer::Buffer;
use ratatui::layout::{Position, Rect};
use ratatui::text::Span;
use ratatui::{Frame, Terminal};

use crate::command::{CommandError, Commands};
use crate::effect::{Done, Executor};
use crate::key::{Key, KeyCode};
use crate::keymap::{Feed, Keymap};
use crate::mouse::{osc52, Mouse, MouseState, Pointer, Regions, Selection, Step};

/// What reaches the loop.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Msg<O> {
    Key(Key),
    Paste(String),
    Mouse(Mouse),
    Resize(u16, u16),
    /// A motion frame.
    Tick,
    /// An effect's outcome, or anything the app's own producers send (a file watcher, a subscription).
    Done(O),
}

/// The width tiers a layout picks from.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Tier {
    Narrow,
    Medium,
    Wide,
}

impl Tier {
    /// The tier of `width` with `(medium, wide)` as the lowest widths of the upper two.
    #[must_use]
    pub fn of(width: u16, (medium, wide): (u16, u16)) -> Tier {
        if width >= wide {
            Tier::Wide
        } else if width >= medium {
            Tier::Medium
        } else {
            Tier::Narrow
        }
    }
}

/// How the runtime behaves.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Options {
    /// Capture the mouse; off leaves it to the terminal.
    pub mouse: bool,
    /// The time between motion frames while the app moves.
    pub frame: Duration,
    /// The lowest widths of the medium and wide tiers.
    pub tiers: (u16, u16),
}

impl Default for Options {
    fn default() -> Options {
        Options { mouse: true, frame: Duration::from_millis(33), tiers: (100, 140) }
    }
}

/// The runtime's own words; the app may replace them (its language, its terms).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Texts {
    pub confirm: &'static str,
    pub yes: &'static str,
    pub no: &'static str,
}

impl Default for Texts {
    fn default() -> Texts {
        Texts { confirm: "Confirm", yes: "yes", no: "no" }
    }
}

/// What every view may read while it draws.
#[derive(Debug, Clone, Copy)]
pub struct RenderCx<'a> {
    pub theme: &'a Theme,
    /// Motion frames so far.
    pub tick: u64,
    pub tier: Tier,
}

/// What `update` may ask of the runtime: effects, more actions, a command line, a quit, a new theme or key profile.
pub struct UpdateCx<'a, A: App + ?Sized> {
    commands: &'a Commands<A::Action>,
    effects: Vec<A::Effect>,
    actions: Vec<A::Action>,
    theme: Option<Theme>,
    profile: Option<String>,
    quit: bool,
}

impl<'a, A: App + ?Sized> UpdateCx<'a, A> {
    fn new(commands: &'a Commands<A::Action>) -> UpdateCx<'a, A> {
        UpdateCx { commands, effects: Vec::new(), actions: Vec::new(), theme: None, profile: None, quit: false }
    }

    /// Run `effect` off the loop; its outcome comes back to [`App::receive`].
    pub fn effect(&mut self, effect: A::Effect) {
        self.effects.push(effect);
    }

    /// Another action, after this one (through the confirm gate like any other).
    pub fn dispatch(&mut self, action: A::Action) {
        self.actions.push(action);
    }

    /// A command line from the app's input, resolved through the registry and dispatched.
    pub fn command(&mut self, line: &str) -> Result<(), CommandError> {
        let action = self.commands.resolve(line)?;
        self.actions.push(action);
        Ok(())
    }

    /// The registry, for completion lists.
    #[must_use]
    pub fn commands(&self) -> &Commands<A::Action> {
        self.commands
    }

    pub fn quit(&mut self) {
        self.quit = true;
    }

    /// Draw with `theme` from the next frame on.
    pub fn set_theme(&mut self, theme: Theme) {
        self.theme = Some(theme);
    }

    /// Use the key profile named `name` (an unknown name is ignored).
    pub fn set_profile(&mut self, name: &str) {
        self.profile = Some(name.to_string());
    }
}

/// The app the runtime drives.
pub trait App {
    /// What the author meant, after the keymap: typed and testable without keys.
    type Action: Clone;
    /// What update asks the outside world to do.
    type Effect;
    /// An effect's result, or a message from the app's own producers.
    type Outcome: Send + 'static;
    /// What the mouse can focus.
    type Focus: Copy;

    /// The keymap contexts active now, the one that wins first.
    fn contexts(&self) -> Vec<&'static str>;

    fn update(&mut self, action: Self::Action, cx: &mut UpdateCx<'_, Self>);

    fn receive(&mut self, outcome: Self::Outcome, cx: &mut UpdateCx<'_, Self>);

    fn render(&self, frame: &mut Frame<'_>, cx: &RenderCx<'_>);

    /// A key no binding took: typing, when an input has focus.
    fn key(&mut self, _key: Key, _cx: &mut UpdateCx<'_, Self>) {}

    fn paste(&mut self, _text: String, _cx: &mut UpdateCx<'_, Self>) {}

    fn pointer(&mut self, _pointer: Pointer<Self::Focus>, _cx: &mut UpdateCx<'_, Self>) {}

    /// Where the panes and dividers are on a screen of `area`, from the layout `render` uses.
    fn regions(&self, _area: Rect) -> Regions<Self::Focus> {
        Regions::default()
    }

    /// The confirm rule: the question to ask before `action` runs, or `None` to run it. Keys, commands, clicks
    /// and actions dispatched from update all pass here.
    fn confirm(&self, _action: &Self::Action) -> Option<String> {
        None
    }

    /// Something on screen moves: draw motion frames.
    fn moving(&self) -> bool {
        false
    }

    /// A motion frame passed.
    fn frame(&mut self) {}
}

/// The runtime over app `A` with executor `X`.
pub struct Runtime<A: App, X> {
    app: A,
    exec: X,
    keymap: Keymap<A::Action>,
    commands: Commands<A::Action>,
    theme: Theme,
    opts: Options,
    texts: Texts,
    tx: Sender<Msg<A::Outcome>>,
    rx: Receiver<Msg<A::Outcome>>,
    confirm: Option<(A::Action, String)>,
    mouse: MouseState,
    selection: Option<Selection>,
    clipboard: Vec<String>,
    size: (u16, u16),
    tick: u64,
    last_tick: Instant,
    last: Buffer,
    dirty: bool,
    quit: bool,
}

impl<A: App, X: Executor<A::Effect, A::Outcome>> Runtime<A, X> {
    #[must_use]
    pub fn new(
        app: A,
        exec: X,
        keymap: Keymap<A::Action>,
        commands: Commands<A::Action>,
        theme: Theme,
    ) -> Runtime<A, X> {
        let (tx, rx) = channel();
        Runtime {
            app,
            exec,
            keymap,
            commands,
            theme,
            opts: Options::default(),
            texts: Texts::default(),
            tx,
            rx,
            confirm: None,
            mouse: MouseState::default(),
            selection: None,
            clipboard: Vec::new(),
            size: (80, 24),
            tick: 0,
            last_tick: Instant::now(),
            last: Buffer::empty(Rect::ZERO),
            dirty: true,
            quit: false,
        }
    }

    #[must_use]
    pub fn options(mut self, opts: Options) -> Runtime<A, X> {
        self.opts = opts;
        self
    }

    #[must_use]
    pub fn texts(mut self, texts: Texts) -> Runtime<A, X> {
        self.texts = texts;
        self
    }

    /// A sender into the loop, for the app's own producers (a file watcher, a subscription, a worker it starts).
    #[must_use]
    pub fn sender(&self) -> Sender<Msg<A::Outcome>> {
        self.tx.clone()
    }

    #[must_use]
    pub fn app(&self) -> &A {
        &self.app
    }

    pub fn app_mut(&mut self) -> &mut A {
        &mut self.app
    }

    /// The app, once the loop is over.
    pub fn into_app(self) -> A {
        self.app
    }

    #[must_use]
    pub fn keymap(&self) -> &Keymap<A::Action> {
        &self.keymap
    }

    #[must_use]
    pub fn opts(&self) -> Options {
        self.opts
    }

    /// The question of the confirm waiting for y or n.
    #[must_use]
    pub fn confirming(&self) -> Option<&str> {
        self.confirm.as_ref().map(|(_, q)| q.as_str())
    }

    #[must_use]
    pub fn quitting(&self) -> bool {
        self.quit
    }

    #[must_use]
    pub fn dirty(&self) -> bool {
        self.dirty
    }

    /// Text copied by a mouse selection since the last call, for the terminal's clipboard.
    pub fn take_clipboard(&mut self) -> Vec<String> {
        std::mem::take(&mut self.clipboard)
    }

    /// One message.
    pub fn step(&mut self, msg: Msg<A::Outcome>) {
        self.dirty = true;
        match msg {
            Msg::Key(k) => self.on_key(k),
            Msg::Paste(text) => self.with_cx(|app, cx| app.paste(text, cx)),
            Msg::Mouse(m) => self.on_mouse(m),
            Msg::Resize(w, h) => self.size = (w, h),
            Msg::Tick => {
                self.tick += 1;
                self.last_tick = Instant::now();
                self.app.frame();
            }
            Msg::Done(o) => self.with_cx(|app, cx| app.receive(o, cx)),
        }
    }

    /// Every message already waiting; how many there were.
    pub fn pump(&mut self) -> usize {
        let mut n = 0;
        while let Ok(msg) = self.rx.try_recv() {
            self.step(msg);
            n += 1;
        }
        n
    }

    /// Wait for the next message, or for the next motion frame while the app moves, then take it and the rest
    /// already waiting.
    pub fn wait(&mut self) {
        let msg = if self.app.moving() {
            let left = self.opts.frame.saturating_sub(self.last_tick.elapsed());
            match self.rx.recv_timeout(left) {
                Ok(m) => Some(m),
                Err(RecvTimeoutError::Timeout) => Some(Msg::Tick),
                Err(RecvTimeoutError::Disconnected) => None,
            }
        } else {
            self.rx.recv().ok()
        };
        if let Some(m) = msg {
            self.step(m);
        }
        self.pump();
        if self.app.moving() && self.last_tick.elapsed() >= self.opts.frame {
            self.step(Msg::Tick);
        }
    }

    fn on_key(&mut self, k: Key) {
        self.selection = None;
        if let Some((action, q)) = self.confirm.take() {
            match k.code {
                KeyCode::Char('y' | 'Y') | KeyCode::Enter => self.run(action, true),
                KeyCode::Char('n' | 'N') | KeyCode::Esc => {}
                _ => self.confirm = Some((action, q)),
            }
            return;
        }
        let contexts = self.app.contexts();
        match self.keymap.feed(&contexts, k) {
            Feed::Action(a) => self.run(a, false),
            Feed::Pending | Feed::Cancelled => {}
            Feed::Unbound(k) => self.with_cx(|app, cx| app.key(k, cx)),
        }
    }

    fn on_mouse(&mut self, m: Mouse) {
        if !self.opts.mouse || m.shift || self.confirm.is_some() {
            return;
        }
        let regions = self.app.regions(self.area());
        let (step, click) = self.mouse.step(m, &regions);
        if click.is_some() {
            self.selection = None;
        }
        for p in click.into_iter().chain(match step {
            Step::Pointer(p) => Some(p),
            _ => None,
        }) {
            self.with_cx(|app, cx| app.pointer(p, cx));
        }
        match step {
            Step::Selecting => self.selection = self.mouse.selecting(),
            Step::Copy(sel) => {
                self.selection = Some(sel);
                let text = sel.text(&self.last);
                if !text.is_empty() {
                    self.clipboard.push(text);
                }
            }
            Step::Nothing | Step::Pointer(_) => {}
        }
    }

    /// `action` through the confirm gate, then update.
    fn run(&mut self, action: A::Action, confirmed: bool) {
        if !confirmed {
            if let Some(q) = self.app.confirm(&action) {
                self.confirm = Some((action, q));
                return;
            }
        }
        self.with_cx(|app, cx| app.update(action, cx));
    }

    fn with_cx(&mut self, f: impl FnOnce(&mut A, &mut UpdateCx<'_, A>)) {
        let mut cx = UpdateCx::new(&self.commands);
        f(&mut self.app, &mut cx);
        let UpdateCx { effects, actions, theme, profile, quit, .. } = cx;
        if let Some(t) = theme {
            self.theme = t;
        }
        if let Some(p) = profile {
            self.keymap.select(&p);
        }
        self.quit |= quit;
        for e in effects {
            self.exec.run(e, Done::new(self.tx.clone()));
        }
        for a in actions {
            if self.confirm.is_some() {
                break;
            }
            self.run(a, false);
        }
    }

    fn area(&self) -> Rect {
        Rect::new(0, 0, self.size.0, self.size.1)
    }

    /// Draw the app and the runtime's own layers (the selection, which-key, the confirm).
    pub fn draw<B: Backend>(&mut self, term: &mut Terminal<B>) -> Result<(), B::Error> {
        let cx = RenderCx { theme: &self.theme, tick: self.tick, tier: Tier::of(self.size.0, self.opts.tiers) };
        let contexts = self.app.contexts();
        let hints = if self.keymap.pending().is_empty() { Vec::new() } else { self.keymap.hints(&contexts) };
        let prefix = Key::show(self.keymap.pending());
        let (app, selection, confirm, texts) = (&self.app, self.selection, &self.confirm, self.texts);
        let done = term.draw(|f| {
            app.render(f, &cx);
            let area = f.area();
            let buf = f.buffer_mut();
            if let Some(sel) = selection {
                for (x, y) in sel.cells() {
                    if let Some(cell) = buf.cell_mut(Position { x, y }) {
                        cell.set_style(cx.theme.selected());
                    }
                }
            }
            if !hints.is_empty() {
                let keys: Vec<KeyHint<'_>> =
                    hints.iter().map(|h| KeyHint { key: &h.key, label: h.label, group: h.group }).collect();
                WhichKey { prefix: &prefix, keys: &keys }.draw(cx.theme, area, buf);
            }
            if let Some((_, q)) = confirm {
                draw_confirm(cx.theme, texts, q, area, buf);
            }
        })?;
        self.last = done.buffer.clone();
        self.size = (done.area.width, done.area.height);
        self.dirty = false;
        Ok(())
    }

    /// The OSC 52 sequences for the text copied since the last call.
    pub fn clipboard_sequences(&mut self) -> String {
        self.take_clipboard().iter().map(|t| osc52(t)).collect()
    }
}

fn draw_confirm(t: &Theme, texts: Texts, question: &str, area: Rect, buf: &mut Buffer) {
    let w = u16::try_from(width(question) + 6).unwrap_or(u16::MAX).max(32);
    let rect = centred(area, w, 5);
    let hints = [("y", texts.yes), ("n", texts.no)];
    let inner = Float { title: Some(texts.confirm), hints: &hints }.draw(t, rect, buf);
    am_tui_kit::widgets::put(buf, inner.x, inner.y, inner.width, vec![Span::styled(question.to_string(), t.body())]);
}
