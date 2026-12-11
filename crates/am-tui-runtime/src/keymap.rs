//! The keymap engine: tables of bindings per profile (vim, standard, …), chords through a small pending state, and
//! the hints the which-key panel and the help read from the same table, so they cannot drift from behaviour.
//!
//! Bindings belong to a context (`"global"`, `"reader"`, `"input"`, …). The app names the contexts that are
//! active, first the one that wins; a chord is looked up context by context.

use std::fmt;

use crate::key::{Key, KeyError};

/// One row of a key table, as written in the app's data.
#[derive(Debug, Clone)]
pub struct Row<A> {
    pub context: &'static str,
    pub chord: &'static str,
    pub action: A,
    pub help: &'static str,
}

impl<A> Row<A> {
    #[must_use]
    pub const fn new(context: &'static str, chord: &'static str, action: A, help: &'static str) -> Row<A> {
        Row { context, chord, action, help }
    }
}

/// A table the engine refuses at start.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TableError {
    Key(KeyError),
    /// The same chord twice in one context.
    Twice {
        context: &'static str,
        chord: String,
    },
    /// A chord that is also the start of a longer one in its context: it could never fire.
    Shadowed {
        context: &'static str,
        chord: String,
    },
}

impl fmt::Display for TableError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TableError::Key(e) => e.fmt(f),
            TableError::Twice { context, chord } => write!(f, "{chord} is bound twice in {context}"),
            TableError::Shadowed { context, chord } => {
                write!(f, "{chord} in {context} is also the start of a longer chord")
            }
        }
    }
}

impl std::error::Error for TableError {}

impl From<KeyError> for TableError {
    fn from(e: KeyError) -> TableError {
        TableError::Key(e)
    }
}

#[derive(Debug, Clone)]
struct Binding<A> {
    context: &'static str,
    chord: Vec<Key>,
    action: A,
    help: &'static str,
}

/// One key profile: its bindings and the labels of its chord prefixes (`Space` → "leader").
#[derive(Debug, Clone)]
pub struct Profile<A> {
    name: String,
    bindings: Vec<Binding<A>>,
    groups: Vec<(Vec<Key>, &'static str)>,
}

impl<A: Clone> Profile<A> {
    /// A profile from key tables; a bad key, a chord bound twice or a shadowed chord is an error.
    pub fn new(name: &str, rows: &[Row<A>]) -> Result<Profile<A>, TableError> {
        let mut p = Profile { name: name.to_string(), bindings: Vec::new(), groups: Vec::new() };
        p.extend(rows)?;
        Ok(p)
    }

    /// More rows (a table shared by every profile, say).
    pub fn extend(&mut self, rows: &[Row<A>]) -> Result<(), TableError> {
        for r in rows {
            let chord = Key::chord(r.chord)?;
            for b in self.bindings.iter().filter(|b| b.context == r.context) {
                let shown = || Key::show(&chord);
                if b.chord == chord {
                    return Err(TableError::Twice { context: r.context, chord: shown() });
                }
                if b.chord.starts_with(&chord) {
                    return Err(TableError::Shadowed { context: r.context, chord: shown() });
                }
                if chord.starts_with(&b.chord) {
                    return Err(TableError::Shadowed { context: r.context, chord: Key::show(&b.chord) });
                }
            }
            self.bindings.push(Binding { context: r.context, chord, action: r.action.clone(), help: r.help });
        }
        Ok(())
    }

    /// The label the which-key panel shows for the keys after `prefix`.
    pub fn group(mut self, prefix: &str, label: &'static str) -> Result<Profile<A>, TableError> {
        self.groups.push((Key::chord(prefix)?, label));
        Ok(self)
    }

    #[must_use]
    pub fn name(&self) -> &str {
        &self.name
    }
}

/// What a key did.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Feed<A> {
    /// A chord completed.
    Action(A),
    /// The start of a chord: waiting for the next key.
    Pending,
    /// A chord broken off (Esc, or a key that continues nothing); the key is used up.
    Cancelled,
    /// No binding starts with this key: the app may take it as typing.
    Unbound(Key),
}

/// A line of which-key or help: the key(s), what it does, and whether more keys follow.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Hint {
    pub key: String,
    pub label: &'static str,
    pub group: bool,
}

/// The profiles and the chord typed so far.
#[derive(Debug, Clone)]
pub struct Keymap<A> {
    profiles: Vec<Profile<A>>,
    active: usize,
    pending: Vec<Key>,
}

impl<A: Clone> Keymap<A> {
    /// A keymap with `first` in use.
    #[must_use]
    pub fn new(first: Profile<A>) -> Keymap<A> {
        Keymap { profiles: vec![first], active: 0, pending: Vec::new() }
    }

    /// Another profile the app may switch to.
    #[must_use]
    pub fn with(mut self, profile: Profile<A>) -> Keymap<A> {
        self.profiles.push(profile);
        self
    }

    /// Use the profile named `name`; false when there is none.
    pub fn select(&mut self, name: &str) -> bool {
        match self.profiles.iter().position(|p| p.name == name) {
            Some(i) => {
                self.active = i;
                self.pending.clear();
                true
            }
            None => false,
        }
    }

    #[must_use]
    pub fn profile(&self) -> &str {
        &self.profiles[self.active].name
    }

    #[must_use]
    pub fn profiles(&self) -> Vec<&str> {
        self.profiles.iter().map(|p| p.name.as_str()).collect()
    }

    /// The chord typed so far.
    #[must_use]
    pub fn pending(&self) -> &[Key] {
        &self.pending
    }

    pub fn reset(&mut self) {
        self.pending.clear();
    }

    fn bindings<'a>(&'a self, contexts: &'a [&'static str]) -> impl Iterator<Item = &'a Binding<A>> + 'a {
        let p = &self.profiles[self.active];
        contexts.iter().flat_map(move |c| p.bindings.iter().filter(move |b| b.context == *c))
    }

    /// One key, with `contexts` active (the first wins).
    pub fn feed(&mut self, contexts: &[&'static str], key: Key) -> Feed<A> {
        let mut chord = self.pending.clone();
        chord.push(key);
        let p = &self.profiles[self.active];
        for c in contexts {
            let mut hit = p.bindings.iter().filter(|b| b.context == *c && b.chord.starts_with(&chord)).peekable();
            let Some(first) = hit.peek() else { continue };
            if first.chord.len() == chord.len() {
                let action = first.action.clone();
                self.pending.clear();
                return Feed::Action(action);
            }
            self.pending = chord;
            return Feed::Pending;
        }
        if self.pending.is_empty() {
            Feed::Unbound(key)
        } else {
            self.pending.clear();
            Feed::Cancelled
        }
    }

    /// The keys that may follow the pending chord, for the which-key panel.
    #[must_use]
    pub fn hints(&self, contexts: &[&'static str]) -> Vec<Hint> {
        let n = self.pending.len();
        let groups = &self.profiles[self.active].groups;
        let mut out: Vec<Hint> = Vec::new();
        for b in self.bindings(contexts) {
            if b.chord.len() <= n || !b.chord.starts_with(&self.pending) {
                continue;
            }
            let key = b.chord[n].to_string();
            if out.iter().any(|h| h.key == key) {
                continue;
            }
            let group = b.chord.len() > n + 1;
            let label = if group {
                groups.iter().find(|(g, _)| *g == b.chord[..=n]).map_or_else(
                    || {
                        let t = am_tui_kit::theme::theme();
                        t.glyph(t.glyphs.ellipsis)
                    },
                    |(_, l)| l,
                )
            } else {
                b.help
            };
            out.push(Hint { key, label, group });
        }
        out
    }

    /// Every binding of `contexts`, the winning one per chord, for the help screen.
    #[must_use]
    pub fn help(&self, contexts: &[&'static str]) -> Vec<Hint> {
        let mut out: Vec<Hint> = Vec::new();
        for b in self.bindings(contexts) {
            let key = Key::show(&b.chord);
            if !out.iter().any(|h| h.key == key) {
                out.push(Hint { key, label: b.help, group: false });
            }
        }
        out
    }

    /// The chord bound to `action` in `contexts`, for a hint line that shows it.
    #[must_use]
    pub fn chord_of(&self, contexts: &[&'static str], action: &A) -> Option<String>
    where
        A: PartialEq,
    {
        self.bindings(contexts).find(|b| b.action == *action).map(|b| Key::show(&b.chord))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::key::KeyCode;

    const ESC: Key = Key::plain(KeyCode::Esc);

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    enum Act {
        Find,
        Zen,
        Left,
        Quit,
        Next,
        Accept,
        Save,
    }

    const COMMON: &[Row<Act>] = &[Row::new("global", "Ctrl-c", Act::Quit, "quit")];
    const VIM: &[Row<Act>] = &[
        Row::new("global", "Space f", Act::Find, "find"),
        Row::new("global", "Space z", Act::Zen, "zen"),
        Row::new("global", "Space g s", Act::Save, "save"),
        Row::new("global", "Ctrl-h", Act::Left, "focus left"),
        Row::new("reader", "]]", Act::Next, "next chapter"),
        Row::new("reader", "ga", Act::Accept, "accept"),
    ];
    const STANDARD: &[Row<Act>] =
        &[Row::new("global", "Ctrl-p", Act::Find, "find"), Row::new("global", "Alt-z", Act::Zen, "zen")];

    fn keymap() -> Keymap<Act> {
        let mut vim = Profile::new("vim", VIM).unwrap().group("Space", "leader").unwrap();
        vim.extend(COMMON).unwrap();
        let mut std = Profile::new("standard", STANDARD).unwrap();
        std.extend(COMMON).unwrap();
        Keymap::new(vim).with(std)
    }

    fn feed(k: &mut Keymap<Act>, ctx: &[&'static str], chord: &str) -> Vec<Feed<Act>> {
        Key::chord(chord).unwrap().into_iter().map(|key| k.feed(ctx, key)).collect()
    }

    #[test]
    fn a_chord_waits_then_fires() {
        let mut k = keymap();
        assert_eq!(feed(&mut k, &["global"], "Space f"), vec![Feed::Pending, Feed::Action(Act::Find)]);
        assert_eq!(feed(&mut k, &["global"], "Space g s"), vec![Feed::Pending, Feed::Pending, Feed::Action(Act::Save)]);
        assert_eq!(feed(&mut k, &["global"], "Ctrl-h"), vec![Feed::Action(Act::Left)]);
        assert_eq!(k.pending(), []);
    }

    #[test]
    fn a_broken_chord_is_cancelled_and_a_lone_key_is_unbound() {
        let mut k = keymap();
        assert_eq!(feed(&mut k, &["global"], "Space x"), vec![Feed::Pending, Feed::Cancelled]);
        assert_eq!(feed(&mut k, &["global"], "Space Esc"), vec![Feed::Pending, Feed::Cancelled]);
        assert_eq!(feed(&mut k, &["global"], "x"), vec![Feed::Unbound(Key::char('x'))]);
        assert_eq!(k.feed(&["global"], ESC), Feed::Unbound(ESC));
    }

    #[test]
    fn contexts_decide_and_the_first_wins() {
        let mut k = keymap();
        assert_eq!(feed(&mut k, &["global"], "]]"), vec![Feed::Unbound(Key::char(']')), Feed::Unbound(Key::char(']'))]);
        assert_eq!(feed(&mut k, &["reader", "global"], "]]"), vec![Feed::Pending, Feed::Action(Act::Next)]);
        assert_eq!(feed(&mut k, &["reader", "global"], "ga"), vec![Feed::Pending, Feed::Action(Act::Accept)]);
    }

    #[test]
    fn profiles_switch_the_whole_table() {
        let mut k = keymap();
        assert!(k.select("standard"));
        assert_eq!(k.profile(), "standard");
        assert_eq!(feed(&mut k, &["global"], "Ctrl-p"), vec![Feed::Action(Act::Find)]);
        assert_eq!(feed(&mut k, &["global"], "Space"), vec![Feed::Unbound(Key::char(' '))]);
        assert_eq!(feed(&mut k, &["global"], "Ctrl-c"), vec![Feed::Action(Act::Quit)]);
        assert!(!k.select("emacs"));
        assert_eq!(k.profiles(), vec!["vim", "standard"]);
    }

    #[test]
    fn which_key_and_help_read_the_table() {
        let mut k = keymap();
        k.feed(&["global"], Key::char(' '));
        let hints = k.hints(&["global"]);
        let got: Vec<(&str, &str, bool)> = hints.iter().map(|h| (h.key.as_str(), h.label, h.group)).collect();
        assert_eq!(got, vec![("f", "find", false), ("z", "zen", false), ("g", "…", true)]);
        k.reset();
        let help = k.help(&["reader", "global"]);
        assert_eq!(help[0], Hint { key: "] ]".into(), label: "next chapter", group: false });
        assert_eq!(k.chord_of(&["global"], &Act::Zen).as_deref(), Some("Space z"));
    }

    #[test]
    fn bad_tables_are_refused() {
        let twice = [Row::new("g", "x", Act::Zen, ""), Row::new("g", "x", Act::Find, "")];
        assert!(matches!(Profile::new("p", &twice), Err(TableError::Twice { .. })));
        let shadow = [Row::new("g", "g", Act::Zen, ""), Row::new("g", "ga", Act::Find, "")];
        assert!(matches!(Profile::new("p", &shadow), Err(TableError::Shadowed { .. })));
        let shadow2 = [Row::new("g", "ga", Act::Zen, ""), Row::new("g", "g", Act::Find, "")];
        assert!(matches!(Profile::new("p", &shadow2), Err(TableError::Shadowed { .. })));
        assert!(matches!(Profile::new("p", &[Row::new("g", "Hyper-q", Act::Zen, "")]), Err(TableError::Key(_))));
        let other_context = [Row::new("a", "g", Act::Zen, ""), Row::new("b", "ga", Act::Find, "")];
        assert!(Profile::new("p", &other_context).is_ok());
    }
}
