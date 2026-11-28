//! What the author can do on the agent screen, and the key rows an app adds to its tables for it.

use am_tui_runtime::Row;

/// The keymap context of the agent screen.
pub const CONTEXT: &str = "agent";
/// The keymap context while a tool call waits for approval; it comes before [`CONTEXT`].
pub const APPROVAL: &str = "agent.approval";

/// An action on the agent screen.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AgentAction {
    /// Send the composer: a prompt, or the answer to the question that waits.
    Send,
    Newline,
    /// Stop the turn in flight.
    Cancel,
    Allow,
    Deny,
    /// Answer the waiting question with its option `n` (from 1).
    Choose(u8),
    ScrollUp,
    ScrollDown,
    PageUp,
    PageDown,
    Top,
    /// Back to the end, following new output.
    Bottom,
    /// Unfold or fold the thinking.
    Thinking,
    Left,
    Right,
    Home,
    End,
    Backspace,
    Delete,
}

const TABLE: &[(&str, &str, AgentAction, &str)] = &[
    (APPROVAL, "y", AgentAction::Allow, "allow the tool call"),
    (APPROVAL, "n", AgentAction::Deny, "deny the tool call"),
    (APPROVAL, "Esc", AgentAction::Deny, "deny the tool call"),
    (CONTEXT, "Enter", AgentAction::Send, "send"),
    (CONTEXT, "Alt-Enter", AgentAction::Newline, "new line"),
    (CONTEXT, "Ctrl-c", AgentAction::Cancel, "cancel the turn"),
    (CONTEXT, "Alt-1", AgentAction::Choose(1), "choose option 1"),
    (CONTEXT, "Alt-2", AgentAction::Choose(2), "choose option 2"),
    (CONTEXT, "Alt-3", AgentAction::Choose(3), "choose option 3"),
    (CONTEXT, "Alt-4", AgentAction::Choose(4), "choose option 4"),
    (CONTEXT, "Alt-5", AgentAction::Choose(5), "choose option 5"),
    (CONTEXT, "Alt-6", AgentAction::Choose(6), "choose option 6"),
    (CONTEXT, "Alt-7", AgentAction::Choose(7), "choose option 7"),
    (CONTEXT, "Alt-8", AgentAction::Choose(8), "choose option 8"),
    (CONTEXT, "Alt-9", AgentAction::Choose(9), "choose option 9"),
    (CONTEXT, "Ctrl-Up", AgentAction::ScrollUp, "scroll up"),
    (CONTEXT, "Ctrl-Down", AgentAction::ScrollDown, "scroll down"),
    (CONTEXT, "PgUp", AgentAction::PageUp, "page up"),
    (CONTEXT, "PgDn", AgentAction::PageDown, "page down"),
    (CONTEXT, "Ctrl-Home", AgentAction::Top, "to the start"),
    (CONTEXT, "Ctrl-End", AgentAction::Bottom, "to the end"),
    (CONTEXT, "Ctrl-t", AgentAction::Thinking, "show or hide thinking"),
    (CONTEXT, "Left", AgentAction::Left, "cursor left"),
    (CONTEXT, "Right", AgentAction::Right, "cursor right"),
    (CONTEXT, "Home", AgentAction::Home, "line start"),
    (CONTEXT, "End", AgentAction::End, "line end"),
    (CONTEXT, "Backspace", AgentAction::Backspace, "delete back"),
    (CONTEXT, "Del", AgentAction::Delete, "delete"),
];

/// The agent screen's key rows (the same in every profile), each action wrapped into the app's own.
pub fn rows<A>(wrap: impl Fn(AgentAction) -> A) -> Vec<Row<A>> {
    TABLE.iter().map(|&(context, chord, action, help)| Row::new(context, chord, wrap(action), help)).collect()
}

#[cfg(test)]
mod tests {
    #![allow(clippy::unwrap_used, reason = "tests")]

    use super::*;
    use am_tui_runtime::{Feed, Key, Keymap, Profile};

    #[test]
    fn the_rows_make_a_valid_table_and_approval_wins_while_it_is_on() {
        let mut k = Keymap::new(Profile::new("vim", &rows(|a| a)).unwrap());
        let key = |s| Key::parse(s).unwrap();
        assert_eq!(k.feed(&[CONTEXT], key("Enter")), Feed::Action(AgentAction::Send));
        assert_eq!(k.feed(&[APPROVAL, CONTEXT], key("Esc")), Feed::Action(AgentAction::Deny));
        assert_eq!(k.feed(&[APPROVAL, CONTEXT], key("Enter")), Feed::Action(AgentAction::Send));
        assert_eq!(k.feed(&[CONTEXT], key("Alt-3")), Feed::Action(AgentAction::Choose(3)));
        assert_eq!(k.feed(&[CONTEXT], key("y")), Feed::Unbound(key("y")));
    }
}
