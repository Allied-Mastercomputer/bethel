//! The transcript: a session's events folded into entries, each drawn as a block of rows, with the rows each entry
//! takes cached per width so a long session lays out only what changed.

use am_session_proto::{CallId, DiffRow, Level, QuestionId, ToolOutcome, TurnOutcome};
use am_tui_runtime::Tier;
use std::cell::RefCell;

/// Where a tool call is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ToolStatus {
    Asking,
    Running,
    Done,
    Failed,
    Denied,
}

/// A tool call in the transcript.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Tool {
    pub call: CallId,
    pub name: String,
    pub detail: String,
    pub output: Vec<String>,
    pub status: ToolStatus,
}

/// One block of the transcript.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Entry {
    Prompt(String),
    /// The agent's reply, markdown, growing while it streams.
    Reply(String),
    Thinking(String),
    Tool(Tool),
    Diff {
        path: String,
        lines: Vec<DiffRow>,
    },
    Question {
        id: QuestionId,
        text: String,
        options: Vec<String>,
        answer: Option<String>,
    },
    Notice {
        level: Level,
        text: String,
    },
    /// A turn that did not end well.
    Ended(TurnOutcome),
}

#[derive(Debug, Default)]
struct Cache {
    key: Option<(u16, Tier, bool)>,
    heights: Vec<Option<u16>>,
}

/// The entries, and the rows each one took when last laid out.
#[derive(Debug, Default)]
pub struct Transcript {
    entries: Vec<Entry>,
    cache: RefCell<Cache>,
}

impl Transcript {
    #[must_use]
    pub fn entries(&self) -> &[Entry] {
        &self.entries
    }

    pub(crate) fn clear(&mut self) {
        self.entries.clear();
        self.cache.get_mut().heights.clear();
    }

    pub(crate) fn push(&mut self, e: Entry) {
        self.entries.push(e);
    }

    /// Entry `i` changed: lay it out again.
    fn touch(&mut self, i: usize) {
        if let Some(h) = self.cache.get_mut().heights.get_mut(i) {
            *h = None;
        }
    }

    /// Append to the last entry when `same` says it is of the kind, otherwise start one with `new`.
    fn append(&mut self, text: &str, same: fn(&mut Entry) -> Option<&mut String>, new: fn(String) -> Entry) {
        let i = self.entries.len().wrapping_sub(1);
        if let Some(s) = self.entries.last_mut().and_then(same) {
            s.push_str(text);
            self.touch(i);
        } else {
            self.entries.push(new(text.to_string()));
        }
    }

    pub(crate) fn reply(&mut self, text: &str) {
        self.append(text, |e| if let Entry::Reply(s) = e { Some(s) } else { None }, Entry::Reply);
    }

    pub(crate) fn thinking(&mut self, text: &str) {
        self.append(text, |e| if let Entry::Thinking(s) = e { Some(s) } else { None }, Entry::Thinking);
    }

    /// Change tool call `call` (the latest card of it), if the transcript holds it.
    pub(crate) fn tool(&mut self, call: CallId, f: impl FnOnce(&mut Tool)) {
        let found = self.entries.iter().rposition(|e| matches!(e, Entry::Tool(t) if t.call == call));
        if let Some(i) = found {
            if let Entry::Tool(t) = &mut self.entries[i] {
                f(t);
            }
            self.touch(i);
        }
    }

    pub(crate) fn tool_done(&mut self, call: CallId, outcome: ToolOutcome, text: &str) {
        self.tool(call, |t| {
            t.status = match outcome {
                ToolOutcome::Failed => ToolStatus::Failed,
                ToolOutcome::Denied => ToolStatus::Denied,
                _ => ToolStatus::Done,
            };
            if t.output.is_empty() {
                t.output = text.lines().map(str::to_string).collect();
            }
        });
    }

    pub(crate) fn answered(&mut self, id: QuestionId, text: &str) {
        let found = self.entries.iter().rposition(|e| matches!(e, Entry::Question { id: q, .. } if *q == id));
        if let Some(i) = found {
            if let Entry::Question { answer, .. } = &mut self.entries[i] {
                *answer = Some(text.to_string());
            }
            self.touch(i);
        }
    }

    /// The rows of every entry at `key` (width, tier, thinking shown), measuring with `measure` only the entries
    /// not cached.
    pub(crate) fn heights(&self, key: (u16, Tier, bool), measure: impl Fn(&Entry) -> u16) -> Vec<u16> {
        let mut cache = self.cache.borrow_mut();
        if cache.key != Some(key) {
            cache.key = Some(key);
            cache.heights.clear();
        }
        cache.heights.resize(self.entries.len(), None);
        let Cache { heights, .. } = &mut *cache;
        heights.iter_mut().zip(&self.entries).map(|(h, e)| *h.get_or_insert_with(|| measure(e))).collect()
    }
}
