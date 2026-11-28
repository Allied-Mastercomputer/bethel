//! Keys as the keymap sees them: a code and the modifiers, written in a short notation (`Ctrl-h`, `Alt-[`,
//! `Space`, `F1`, `g`) so key tables are data. A chord is keys in a row: `Space f`, `]]`, `ga`.

use std::fmt;

/// The modifiers that matter to a binding. Shift is kept only for keys that have no shifted character
/// (`Shift-Tab`, `Shift-Up`); a shifted letter is its capital.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub struct Mods {
    pub ctrl: bool,
    pub alt: bool,
    pub shift: bool,
}

impl Mods {
    pub const NONE: Mods = Mods { ctrl: false, alt: false, shift: false };
    pub const CTRL: Mods = Mods { ctrl: true, alt: false, shift: false };
    pub const ALT: Mods = Mods { ctrl: false, alt: true, shift: false };
}

/// A key without its modifiers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum KeyCode {
    Char(char),
    Enter,
    Esc,
    Tab,
    Backspace,
    Delete,
    Insert,
    Up,
    Down,
    Left,
    Right,
    Home,
    End,
    PageUp,
    PageDown,
    F(u8),
}

/// One key press.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Key {
    pub code: KeyCode,
    pub mods: Mods,
}

/// A key or chord the notation does not know.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct KeyError {
    pub text: String,
}

impl fmt::Display for KeyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "unknown key {:?}", self.text)
    }
}

impl std::error::Error for KeyError {}

const NAMES: &[(&str, KeyCode)] = &[
    ("Space", KeyCode::Char(' ')),
    ("Enter", KeyCode::Enter),
    ("Esc", KeyCode::Esc),
    ("Tab", KeyCode::Tab),
    ("Backspace", KeyCode::Backspace),
    ("Del", KeyCode::Delete),
    ("Ins", KeyCode::Insert),
    ("Up", KeyCode::Up),
    ("Down", KeyCode::Down),
    ("Left", KeyCode::Left),
    ("Right", KeyCode::Right),
    ("Home", KeyCode::Home),
    ("End", KeyCode::End),
    ("PgUp", KeyCode::PageUp),
    ("PgDn", KeyCode::PageDown),
];

impl Key {
    #[must_use]
    pub const fn new(code: KeyCode, mods: Mods) -> Key {
        Key { code, mods }
    }

    /// A plain character.
    #[must_use]
    pub const fn char(c: char) -> Key {
        Key { code: KeyCode::Char(c), mods: Mods::NONE }
    }

    /// `c` with Ctrl.
    #[must_use]
    pub const fn ctrl(c: char) -> Key {
        Key { code: KeyCode::Char(c), mods: Mods::CTRL }
    }

    /// A named key with no modifier.
    #[must_use]
    pub const fn plain(code: KeyCode) -> Key {
        Key { code, mods: Mods::NONE }
    }

    /// One key in the notation: `[Ctrl-][Alt-][Shift-]<name or one character>`.
    pub fn parse(text: &str) -> Result<Key, KeyError> {
        let err = || KeyError { text: text.to_string() };
        let mut mods = Mods::NONE;
        let mut rest = text;
        loop {
            if let Some(r) = rest.strip_prefix("Ctrl-").filter(|r| !r.is_empty()) {
                mods.ctrl = true;
                rest = r;
            } else if let Some(r) = rest.strip_prefix("Alt-").filter(|r| !r.is_empty()) {
                mods.alt = true;
                rest = r;
            } else if let Some(r) = rest.strip_prefix("Shift-").filter(|r| !r.is_empty()) {
                mods.shift = true;
                rest = r;
            } else {
                break;
            }
        }
        let code = if let Some((_, c)) = NAMES.iter().find(|(n, _)| *n == rest) {
            *c
        } else if let Some(n) =
            rest.strip_prefix('F').and_then(|n| n.parse::<u8>().ok()).filter(|n| (1..=24).contains(n))
        {
            KeyCode::F(n)
        } else {
            let mut chars = rest.chars();
            match (chars.next(), chars.next()) {
                (Some(c), None) => KeyCode::Char(c),
                _ => return Err(err()),
            }
        };
        Ok(Key { code, mods }.normal())
    }

    /// A chord: keys split by spaces; a token of plain characters with no name (`ga`, `]]`) is one key per character.
    pub fn chord(text: &str) -> Result<Vec<Key>, KeyError> {
        let mut keys = Vec::new();
        for token in text.split_whitespace() {
            let named = token.contains('-') && token.chars().count() > 1
                || NAMES.iter().any(|(n, _)| *n == token)
                || Key::parse(token).is_ok_and(|k| matches!(k.code, KeyCode::F(_)));
            if named || token.chars().count() == 1 {
                keys.push(Key::parse(token)?);
            } else {
                keys.extend(token.chars().map(Key::char));
            }
        }
        if keys.is_empty() {
            return Err(KeyError { text: text.to_string() });
        }
        Ok(keys)
    }

    /// The same key with Shift folded into the character, so `G` matches whatever the terminal reported with it.
    #[must_use]
    pub fn normal(mut self) -> Key {
        if let KeyCode::Char(c) = self.code {
            if self.mods.shift && !self.mods.ctrl && !self.mods.alt {
                self.mods.shift = false;
                self.code = KeyCode::Char(c.to_uppercase().next().unwrap_or(c));
            } else if !c.is_alphabetic() || c.is_uppercase() {
                self.mods.shift = false;
            }
        }
        self
    }

    /// A printable character typed without Ctrl or Alt.
    #[must_use]
    pub fn text(&self) -> Option<char> {
        match self.code {
            KeyCode::Char(c) if !self.mods.ctrl && !self.mods.alt => Some(c),
            _ => None,
        }
    }

    /// A chord in the notation.
    #[must_use]
    pub fn show(chord: &[Key]) -> String {
        chord.iter().map(ToString::to_string).collect::<Vec<_>>().join(" ")
    }
}

impl fmt::Display for Key {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.mods.ctrl {
            f.write_str("Ctrl-")?;
        }
        if self.mods.alt {
            f.write_str("Alt-")?;
        }
        if self.mods.shift {
            f.write_str("Shift-")?;
        }
        if let Some((n, _)) = NAMES.iter().find(|(_, c)| *c == self.code) {
            return f.write_str(n);
        }
        match self.code {
            KeyCode::Char(c) => write!(f, "{c}"),
            KeyCode::F(n) => write!(f, "F{n}"),
            _ => Ok(()),
        }
    }
}

impl Key {
    /// A crossterm key press; `None` for a key the notation has no name for.
    #[must_use]
    pub fn from_crossterm(k: &crossterm::event::KeyEvent) -> Option<Key> {
        use crossterm::event::{KeyCode as C, KeyModifiers as M};
        let mut mods = Mods {
            ctrl: k.modifiers.contains(M::CONTROL),
            alt: k.modifiers.contains(M::ALT),
            shift: k.modifiers.contains(M::SHIFT),
        };
        let code = match k.code {
            C::Char(c) => KeyCode::Char(c),
            C::Enter => KeyCode::Enter,
            C::Esc => KeyCode::Esc,
            C::Tab => KeyCode::Tab,
            C::BackTab => {
                mods.shift = true;
                KeyCode::Tab
            }
            C::Backspace => KeyCode::Backspace,
            C::Delete => KeyCode::Delete,
            C::Insert => KeyCode::Insert,
            C::Up => KeyCode::Up,
            C::Down => KeyCode::Down,
            C::Left => KeyCode::Left,
            C::Right => KeyCode::Right,
            C::Home => KeyCode::Home,
            C::End => KeyCode::End,
            C::PageUp => KeyCode::PageUp,
            C::PageDown => KeyCode::PageDown,
            C::F(n) => KeyCode::F(n),
            _ => return None,
        };
        Some(Key { code, mods }.normal())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_notation_reads_and_writes_back() {
        for s in ["Ctrl-h", "Alt-[", "Space", "F1", "g", "G", "Shift-Tab", "Ctrl-^", "Esc", "-", "Alt--"] {
            let k = Key::parse(s).unwrap();
            assert_eq!(k.to_string(), s, "{s}");
        }
        assert_eq!(Key::parse("Ctrl-h").unwrap(), Key::ctrl('h'));
        assert!(Key::parse("Hyper-x").is_err());
        assert!(Key::parse("").is_err());
    }

    #[test]
    fn chords_split_on_spaces_and_plain_runs() {
        assert_eq!(Key::chord("Space f").unwrap(), vec![Key::char(' '), Key::char('f')]);
        assert_eq!(Key::chord("ga").unwrap(), vec![Key::char('g'), Key::char('a')]);
        assert_eq!(Key::chord("]]").unwrap(), vec![Key::char(']'), Key::char(']')]);
        assert_eq!(Key::chord("Ctrl-w l").unwrap(), vec![Key::ctrl('w'), Key::char('l')]);
        assert_eq!(Key::chord("F12").unwrap(), vec![Key::plain(KeyCode::F(12))]);
        assert!(Key::chord("  ").is_err());
    }

    #[test]
    fn shift_folds_into_the_character() {
        assert_eq!(Key::new(KeyCode::Char('g'), Mods { shift: true, ..Mods::NONE }).normal(), Key::char('G'));
        assert_eq!(Key::new(KeyCode::Char('?'), Mods { shift: true, ..Mods::NONE }).normal(), Key::char('?'));
        let back =
            crossterm::event::KeyEvent::new(crossterm::event::KeyCode::BackTab, crossterm::event::KeyModifiers::SHIFT);
        assert_eq!(Key::from_crossterm(&back).unwrap().to_string(), "Shift-Tab");
    }
}
