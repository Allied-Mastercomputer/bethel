//! The mouse: the left button and the wheel, over the regions and column dividers the app lays out. A click
//! focuses and selects, the wheel scrolls, a drag on a divider resizes a column, and a drag inside a selectable
//! region selects text, copied through OSC 52 when the button is let go. Shift held hands the mouse to the
//! terminal's own selection.

use ratatui::buffer::Buffer;
use ratatui::layout::{Position, Rect};
use unicode_width::UnicodeWidthStr;

/// A mouse event the runtime acts on.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MouseKind {
    Down,
    Up,
    Drag,
    /// Lines, negative up.
    Wheel(i8),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Mouse {
    pub kind: MouseKind,
    pub x: u16,
    pub y: u16,
    pub shift: bool,
}

impl Mouse {
    #[must_use]
    pub const fn new(kind: MouseKind, x: u16, y: u16) -> Mouse {
        Mouse { kind, x, y, shift: false }
    }

    /// A crossterm mouse event; `None` for the other buttons and plain moves.
    #[must_use]
    pub fn from_crossterm(m: &crossterm::event::MouseEvent) -> Option<Mouse> {
        use crossterm::event::{KeyModifiers, MouseButton as B, MouseEventKind as K};
        let kind = match m.kind {
            K::Down(B::Left) => MouseKind::Down,
            K::Up(B::Left) => MouseKind::Up,
            K::Drag(B::Left) => MouseKind::Drag,
            K::ScrollUp => MouseKind::Wheel(-1),
            K::ScrollDown => MouseKind::Wheel(1),
            _ => return None,
        };
        Some(Mouse { kind, x: m.column, y: m.row, shift: m.modifiers.contains(KeyModifiers::SHIFT) })
    }
}

/// A pane the mouse can reach.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Region<F> {
    pub area: Rect,
    pub target: F,
    /// A drag inside selects text.
    pub selectable: bool,
}

/// A column edge a drag moves: the cell column it sits on and its rows.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Divider {
    pub id: usize,
    pub x: u16,
    pub top: u16,
    pub bottom: u16,
}

/// What the app lays out for the mouse, from the same layout it draws (topmost region last).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Regions<F> {
    pub regions: Vec<Region<F>>,
    pub dividers: Vec<Divider>,
}

impl<F> Default for Regions<F> {
    fn default() -> Regions<F> {
        Regions { regions: Vec::new(), dividers: Vec::new() }
    }
}

impl<F: Copy> Regions<F> {
    fn at(&self, x: u16, y: u16) -> Option<&Region<F>> {
        self.regions.iter().rev().find(|r| r.area.contains(Position { x, y }))
    }

    fn divider(&self, x: u16, y: u16) -> Option<&Divider> {
        self.dividers.iter().find(|d| d.x == x && (d.top..d.bottom).contains(&y))
    }
}

/// What the app hears from the mouse.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Pointer<F> {
    Click {
        target: F,
        x: u16,
        y: u16,
    },
    Wheel {
        target: F,
        lines: i16,
    },
    /// Divider `divider` dragged to column `x`.
    Resize {
        divider: usize,
        x: u16,
    },
}

/// A text selection: from where the drag began to where it is, in reading order inside `area`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Selection {
    pub area: Rect,
    pub anchor: (u16, u16),
    pub head: (u16, u16),
}

impl Selection {
    /// (start, end) in reading order, both inclusive.
    fn span(&self) -> ((u16, u16), (u16, u16)) {
        let (a, h) = (self.anchor, self.head);
        if (a.1, a.0) <= (h.1, h.0) {
            (a, h)
        } else {
            (h, a)
        }
    }

    /// The columns selected on row `y`.
    fn cols(&self, y: u16) -> Option<(u16, u16)> {
        let ((x0, y0), (x1, y1)) = self.span();
        if y < y0 || y > y1 {
            return None;
        }
        let from = if y == y0 { x0 } else { self.area.x };
        let to = if y == y1 { x1 } else { self.area.right().saturating_sub(1) };
        Some((from, to))
    }

    /// Every selected cell.
    pub(crate) fn cells(&self) -> impl Iterator<Item = (u16, u16)> + '_ {
        let ((_, y0), (_, y1)) = self.span();
        (y0..=y1).flat_map(move |y| self.cols(y).map(|(a, b)| (a..=b).map(move |x| (x, y))).into_iter().flatten())
    }

    /// The selected text in `buf`: rows joined by newlines, trailing blanks dropped, wide characters once.
    #[must_use]
    pub fn text(&self, buf: &Buffer) -> String {
        let ((_, y0), (_, y1)) = self.span();
        let mut rows = Vec::new();
        for y in y0..=y1 {
            let Some((a, b)) = self.cols(y) else { continue };
            let mut row = String::new();
            let mut skip = 0;
            for x in a..=b {
                if skip > 0 {
                    skip -= 1;
                    continue;
                }
                let Some(cell) = buf.cell(Position { x, y }) else { continue };
                row.push_str(cell.symbol());
                skip = cell.symbol().width().saturating_sub(1);
            }
            rows.push(row.trim_end().to_string());
        }
        rows.join("\n")
    }
}

/// The drag in progress.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Drag {
    Divider(usize),
    Select(Selection),
}

/// What one mouse event comes to.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Step<F> {
    Nothing,
    Pointer(Pointer<F>),
    /// The selection changed (redraw).
    Selecting,
    /// The button went up over a selection: copy it.
    Copy(Selection),
}

/// The mouse between events.
#[derive(Debug, Clone, Default)]
pub(crate) struct MouseState {
    pub drag: Option<Drag>,
}

impl MouseState {
    /// One event over the app's regions; the click's pointer, if any, comes back with the step.
    pub fn step<F: Copy>(&mut self, m: Mouse, regions: &Regions<F>) -> (Step<F>, Option<Pointer<F>>) {
        match m.kind {
            MouseKind::Down => {
                self.drag = None;
                if let Some(d) = regions.divider(m.x, m.y) {
                    self.drag = Some(Drag::Divider(d.id));
                    return (Step::Nothing, None);
                }
                let Some(r) = regions.at(m.x, m.y) else { return (Step::Nothing, None) };
                if r.selectable {
                    let sel = Selection { area: r.area, anchor: (m.x, m.y), head: (m.x, m.y) };
                    self.drag = Some(Drag::Select(sel));
                }
                (Step::Nothing, Some(Pointer::Click { target: r.target, x: m.x, y: m.y }))
            }
            MouseKind::Drag => match &mut self.drag {
                Some(Drag::Divider(id)) => (Step::Pointer(Pointer::Resize { divider: *id, x: m.x }), None),
                Some(Drag::Select(sel)) => {
                    let a = sel.area;
                    sel.head =
                        (m.x.clamp(a.x, a.right().saturating_sub(1)), m.y.clamp(a.y, a.bottom().saturating_sub(1)));
                    (Step::Selecting, None)
                }
                None => (Step::Nothing, None),
            },
            MouseKind::Up => match self.drag.take() {
                Some(Drag::Select(sel)) if sel.anchor != sel.head => (Step::Copy(sel), None),
                _ => (Step::Nothing, None),
            },
            MouseKind::Wheel(d) => match regions.at(m.x, m.y) {
                Some(r) => (Step::Pointer(Pointer::Wheel { target: r.target, lines: i16::from(d) * 3 }), None),
                None => (Step::Nothing, None),
            },
        }
    }

    /// The selection being dragged.
    pub fn selecting(&self) -> Option<Selection> {
        match self.drag {
            Some(Drag::Select(s)) if s.anchor != s.head => Some(s),
            _ => None,
        }
    }
}

/// The OSC 52 sequence that puts `text` on the system clipboard (through ssh and tmux too).
#[must_use]
pub fn osc52(text: &str) -> String {
    format!("\x1b]52;c;{}\x07", base64(text.as_bytes()))
}

fn base64(bytes: &[u8]) -> String {
    const ABC: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = chunk.iter().enumerate().fold(0u32, |n, (i, b)| n | u32::from(*b) << (16 - 8 * i));
        for i in 0..4 {
            if i <= chunk.len() {
                out.push(char::from(ABC[(n >> (18 - 6 * i) & 63) as usize]));
            } else {
                out.push('=');
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    enum P {
        Left,
        Centre,
    }

    fn regions() -> Regions<P> {
        Regions {
            regions: vec![
                Region { area: Rect::new(0, 0, 10, 5), target: P::Left, selectable: false },
                Region { area: Rect::new(11, 0, 20, 5), target: P::Centre, selectable: true },
            ],
            dividers: vec![Divider { id: 0, x: 10, top: 0, bottom: 5 }],
        }
    }

    #[test]
    fn clicks_and_wheel_reach_their_pane() {
        let mut m = MouseState::default();
        let r = regions();
        assert_eq!(
            m.step(Mouse::new(MouseKind::Down, 3, 2), &r).1,
            Some(Pointer::Click { target: P::Left, x: 3, y: 2 })
        );
        assert_eq!(m.step(Mouse::new(MouseKind::Up, 3, 2), &r).0, Step::Nothing);
        assert_eq!(
            m.step(Mouse::new(MouseKind::Wheel(1), 15, 1), &r).0,
            Step::Pointer(Pointer::Wheel { target: P::Centre, lines: 3 })
        );
        assert_eq!(m.step(Mouse::new(MouseKind::Wheel(-1), 50, 1), &r).0, Step::Nothing);
    }

    #[test]
    fn a_divider_drag_resizes() {
        let mut m = MouseState::default();
        let r = regions();
        assert_eq!(m.step(Mouse::new(MouseKind::Down, 10, 1), &r), (Step::Nothing, None));
        assert_eq!(
            m.step(Mouse::new(MouseKind::Drag, 14, 1), &r).0,
            Step::Pointer(Pointer::Resize { divider: 0, x: 14 })
        );
        m.step(Mouse::new(MouseKind::Up, 14, 1), &r);
        assert_eq!(m.step(Mouse::new(MouseKind::Drag, 16, 1), &r).0, Step::Nothing);
    }

    #[test]
    fn a_drag_selects_text_in_reading_order() {
        let mut buf = Buffer::empty(Rect::new(0, 0, 31, 5));
        buf.set_string(11, 1, "hello world", ratatui::style::Style::new());
        buf.set_string(11, 2, "書 next", ratatui::style::Style::new());
        let mut m = MouseState::default();
        let r = regions();
        m.step(Mouse::new(MouseKind::Down, 17, 1), &r);
        assert_eq!(m.step(Mouse::new(MouseKind::Drag, 14, 2), &r).0, Step::Selecting);
        let sel = m.selecting().unwrap();
        assert_eq!(sel.text(&buf), "world\n書 n");
        assert_eq!(sel.cells().count(), 14 + 4);
        let Step::Copy(done) = m.step(Mouse::new(MouseKind::Up, 14, 2), &r).0 else { panic!("no copy") };
        assert_eq!(done, sel);
        m.step(Mouse::new(MouseKind::Down, 12, 1), &r);
        m.step(Mouse::new(MouseKind::Drag, 99, 99), &r);
        assert_eq!(m.selecting().unwrap().head, (30, 4));
    }

    #[test]
    fn osc52_carries_base64() {
        assert_eq!(base64(b"Man"), "TWFu");
        assert_eq!(base64(b"Ma"), "TWE=");
        assert_eq!(base64(b"M"), "TQ==");
        assert_eq!(osc52("hi"), "\x1b]52;c;aGk=\x07");
    }
}
