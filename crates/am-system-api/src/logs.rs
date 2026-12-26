//! `harness/system/logs`: a log of the host as it grows.

use crate::SYSTEM;
use am_remote::{ErrorDoc, Group, NoUplink, Script, Scripts, Stream, Wire};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::marker::PhantomData;
use ts_rs::TS;

/// How many of its last lines a log begins with when a client names no number.
pub const LOG_USUAL: u32 = 200;

/// The most last lines a client can begin with.
pub const LOG_MOST: u32 = 1000;

/// The longest line told, in bytes; a longer one is cut.
pub const LOG_LINE_BYTES: usize = 4 * 1024;

/// The most bytes of lines in one item.
pub const LOG_ITEM_BYTES: usize = 1024 * 1024;

/// The logs of a harness: an enum whose variants are written as one word each, so that the documents list and explain them.
pub trait LogKind: Wire + TS + Clone + PartialEq + Send + Sync {
    /// The log of the daemon itself, which every harness has.
    fn daemon() -> Self;

    /// A log that each workspace has one of, for the examples of the stream; none when the harness has no such log.
    #[must_use]
    fn of_workspace() -> Option<Self> {
        None
    }
}

/// A log as its word alone, for what is shared by every harness and knows the logs of none.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema, TS)]
#[serde(transparent)]
pub struct PlainLog(pub String);

impl LogKind for PlainLog {
    fn daemon() -> PlainLog {
        PlainLog("daemon".into())
    }

    fn of_workspace() -> Option<PlainLog> {
        Some(PlainLog("jobs".into()))
    }
}

/// Follows a log of the host: its last lines first, then what is added, until the client closes the stream.
///
/// The log is looked at about twice a second, and the lines added since then come together. A log that is not written yet
/// begins empty. A line longer than 4 KB is cut, and an item holds 1 MB of lines at most.
///
/// A log holds what went wrong in words, which can name folders and projects of the machine: everyone who is signed in can
/// read it. The token of the host is never in it. An unknown workspace, or none for a log that each workspace has one of, is
/// refused with `request/invalid`.
#[derive(JsonSchema)]
#[schemars(rename = "FollowLog", bound = "L: LogKind")]
pub struct FollowLog<L> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> L>,
}

/// The arguments of `harness/system/logs`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "LogParams_for_{L}")]
pub struct LogParams<L> {
    /// Which log.
    pub log: L,
    /// Whose log it is, for a log that each workspace has one of.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// How many of its last lines to begin with: 200 when absent, and never more than 1000.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub lines: Option<u32>,
}

/// An item of `harness/system/logs`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum LogItem {
    /// The last lines of the log. It is the first item, and comes again when the log was begun anew: it takes the place of
    /// every line told before.
    Snapshot {
        /// The lines, the oldest first.
        lines: Vec<String>,
        /// The log holds older lines than these.
        more: bool,
    },
    /// The lines added since the last item.
    Lines {
        /// The lines, the oldest first; at least one.
        lines: Vec<String>,
    },
}

impl<L: LogKind> Stream for FollowLog<L> {
    const NAME: &'static str = "harness/system/logs";
    const GROUP: &'static Group = &SYSTEM;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = LogParams<L>;
    type Item = LogItem;
    type Uplink = NoUplink;
}

impl<L: LogKind> Scripts for FollowLog<L> {
    fn scripts() -> Vec<Script<LogParams<L>, LogItem>> {
        let lines = |told: &[&str]| told.iter().map(ToString::to_string).collect::<Vec<_>>();
        let daemon = LogParams { log: L::daemon(), workspace: None, lines: Some(2) };
        let told = [
            LogItem::Snapshot {
                lines: lines(&[
                    "2026-12-26T08:00:01 serving on http://127.0.0.1:7000",
                    "2026-12-26T08:12:40 garden opened",
                ]),
                more: true,
            },
            LogItem::Lines { lines: lines(&["2026-12-26T08:19:02 run-7: the notes folder cannot be read"]) },
            LogItem::Snapshot { lines: lines(&["2026-12-26T09:00:00 serving on http://127.0.0.1:7000"]), more: false },
        ];
        let mut scripts = vec![Script::new("daemon", daemon, told)];
        if let Some(log) = L::of_workspace() {
            let garden = LogParams { log, workspace: Some(WorkspaceId("garden".into())), lines: None };
            let told = [
                LogItem::Snapshot { lines: Vec::new(), more: false },
                LogItem::Lines {
                    lines: lines(&["2026-12-26T08:30:00 job 7 started", "2026-12-26T08:30:04 job 7 done"]),
                },
            ];
            scripts.push(Script::new("of-a-workspace", garden, told));
        }
        scripts
    }
}
