//! The runtime on a real terminal: raw mode and the alternate screen, bracketed paste, mouse capture when asked,
//! an input thread feeding the loop's channel, and the terminal put back on the way out (a panic included).

use std::io::{stdout, Write as _};

use crossterm::event::{
    self, DisableBracketedPaste, DisableMouseCapture, EnableBracketedPaste, EnableMouseCapture, Event, KeyEventKind,
};
use crossterm::terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen};
use crossterm::ExecutableCommand;
use ratatui::backend::CrosstermBackend;
use ratatui::Terminal;

use crate::effect::Executor;
use crate::key::Key;
use crate::mouse::Mouse;
use crate::runtime::{App, Msg, Runtime};

fn restore(mouse: bool) {
    let mut out = stdout();
    if mouse {
        let _ = out.execute(DisableMouseCapture);
    }
    let _ = out.execute(DisableBracketedPaste);
    let _ = disable_raw_mode();
    let _ = out.execute(LeaveAlternateScreen);
}

/// A crossterm event as a message; `None` for what the loop ignores (key releases, focus changes, other buttons).
#[must_use]
pub fn message<O>(ev: &Event) -> Option<Msg<O>> {
    match ev {
        Event::Key(k) if k.kind != KeyEventKind::Release => Key::from_crossterm(k).map(Msg::Key),
        Event::Mouse(m) => Mouse::from_crossterm(m).map(Msg::Mouse),
        Event::Paste(text) => Some(Msg::Paste(text.clone())),
        Event::Resize(w, h) => Some(Msg::Resize(*w, *h)),
        _ => None,
    }
}

/// Run `rt` until the app quits; the app comes back.
///
/// # Errors
/// The terminal cannot be set up or drawn to.
pub fn run<A, X>(mut rt: Runtime<A, X>) -> std::io::Result<A>
where
    A: App,
    A::Outcome: Send + 'static,
    X: Executor<A::Effect, A::Outcome>,
{
    let mouse = rt.opts().mouse;
    enable_raw_mode()?;
    let mut out = stdout();
    out.execute(EnterAlternateScreen)?;
    let _ = out.execute(EnableBracketedPaste);
    if mouse {
        let _ = out.execute(EnableMouseCapture);
    }
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        restore(mouse);
        prev(info);
    }));
    let tx = rt.sender();
    std::thread::spawn(move || {
        while let Ok(ev) = event::read() {
            if let Some(msg) = message(&ev) {
                if tx.send(msg).is_err() {
                    break;
                }
            }
        }
    });
    let result = (|| -> std::io::Result<()> {
        let mut term = Terminal::new(CrosstermBackend::new(stdout()))?;
        let size = term.size()?;
        rt.step(Msg::Resize(size.width, size.height));
        loop {
            if rt.dirty() {
                rt.draw(&mut term)?;
            }
            let copy = rt.clipboard_sequences();
            if !copy.is_empty() {
                let mut out = stdout();
                out.write_all(copy.as_bytes())?;
                out.flush()?;
            }
            if rt.quitting() {
                return Ok(());
            }
            rt.wait();
        }
    })();
    restore(mouse);
    result.map(|()| rt.into_app())
}
