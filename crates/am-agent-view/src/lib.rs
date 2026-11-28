//! The agent screen: a session's events as a transcript (streamed replies, thinking, questions, tool cards, diffs,
//! usage), the composer under it, the approval layer over it and a status line. It talks to a session only through
//! the protocol (`am-session-proto`): [`AgentView::apply`] takes the session's events, [`AgentView::update`] turns
//! the author's actions into the session's input, so any harness whose sessions speak the protocol reuses it.
//!
//! The view is a part of an app, not an app: the app routes keys through its keymap (with [`rows`] in its tables),
//! hands typing to [`AgentView::key`], sends what `update` returns, and draws the view where its layout puts it.

mod composer;
mod keys;
mod text;
mod transcript;
mod view;

pub use composer::Composer;
pub use keys::{rows, AgentAction, APPROVAL, CONTEXT};
pub use text::AgentTexts;
pub use transcript::{Entry, Tool, ToolStatus, Transcript};
pub use view::AgentView;
