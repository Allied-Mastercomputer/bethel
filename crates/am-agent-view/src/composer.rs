//! The composer: the text the author is writing to the agent, with its cursor.

/// Text and a cursor (a char index).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Composer {
    text: String,
    cursor: usize,
}

impl Composer {
    #[must_use]
    pub fn text(&self) -> &str {
        &self.text
    }

    #[must_use]
    pub const fn cursor(&self) -> usize {
        self.cursor
    }

    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.text.is_empty()
    }

    fn byte(&self, char_at: usize) -> usize {
        self.text.char_indices().nth(char_at).map_or(self.text.len(), |(b, _)| b)
    }

    fn chars(&self) -> usize {
        self.text.chars().count()
    }

    pub fn insert(&mut self, c: char) {
        let at = self.byte(self.cursor);
        self.text.insert(at, c);
        self.cursor += 1;
    }

    /// Insert `s` at the cursor (a paste: newlines kept, carriage returns dropped).
    pub fn insert_str(&mut self, s: &str) {
        for c in s.chars().filter(|c| *c != '\r') {
            self.insert(c);
        }
    }

    pub fn backspace(&mut self) {
        if self.cursor > 0 {
            self.cursor -= 1;
            let at = self.byte(self.cursor);
            self.text.remove(at);
        }
    }

    pub fn delete(&mut self) {
        if self.cursor < self.chars() {
            let at = self.byte(self.cursor);
            self.text.remove(at);
        }
    }

    pub const fn left(&mut self) {
        self.cursor = self.cursor.saturating_sub(1);
    }

    pub fn right(&mut self) {
        self.cursor = (self.cursor + 1).min(self.chars());
    }

    pub const fn home(&mut self) {
        self.cursor = 0;
    }

    pub fn end(&mut self) {
        self.cursor = self.chars();
    }

    /// The text, leaving the composer empty.
    pub fn take(&mut self) -> String {
        self.cursor = 0;
        std::mem::take(&mut self.text)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn edits_at_the_cursor_in_chars() {
        let mut c = Composer::default();
        c.insert_str("剑来\r\nab");
        assert_eq!((c.text(), c.cursor()), ("剑来\nab", 5));
        c.home();
        c.right();
        c.delete();
        c.insert('去');
        assert_eq!(c.text(), "剑去\nab");
        c.end();
        c.backspace();
        c.left();
        c.left();
        c.backspace();
        assert_eq!((c.text(), c.cursor()), ("剑\na", 1));
        assert_eq!(c.take(), "剑\na");
        assert!(c.is_empty());
        assert_eq!(c.cursor(), 0);
    }
}
