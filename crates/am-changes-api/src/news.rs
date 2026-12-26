//! The news: what waits for the person, and what happened while a client was away.

use crate::parts::ChangeParts;
use crate::CHANGES;
use am_remote::{ErrorDoc, Group, Kind, Method, Timestamp};
use am_run_api::RunHead;
use am_session_api::{Waiting, WorkspaceId};
use am_session_proto::{SessionId, TurnOutcome};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::marker::PhantomData;
use ts_rs::TS;

/// Tells a client that was away what waits for the person now, and what happened since it last asked.
///
/// It reads the runs and the sessions as they are kept, so it knows of the time the host was off too. While a client is
/// there, `harness/changes/follow` tells it what changes. An unknown workspace, or a `since` that is no moment of the
/// host's, is refused with `request/invalid`.
#[derive(JsonSchema)]
#[schemars(rename = "ReadNews", bound = "P: ChangeParts")]
pub struct ReadNews<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/changes/news`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct NewsParams {
    /// The `at` of the answer read last; without one, only what waits is told.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub since: Option<Timestamp>,
    /// Only the news of this workspace, and what belongs to none; without one, that of every workspace.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// How much of what happened is told at most: 100 without a word, never more than 200.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub limit: Option<u32>,
}

/// What `harness/changes/news` tells.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "News_for_{N}")]
pub struct News<N> {
    /// The host's moment before it looked, to send as the next `since`. What happened within that second can be told
    /// twice; nothing is left out.
    pub at: Timestamp,
    /// All that waits for the person now, however long it has, the longest wait first.
    pub waiting: Vec<NewsItem<N>>,
    /// What happened since, the newest first.
    pub happened: Vec<NewsItem<N>>,
    /// Whether more happened than is told: what is left out is older.
    pub more: bool,
}

/// One piece of news.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "NewsItem_for_{N}")]
pub struct NewsItem<N> {
    /// Since when it waits, or when it happened; none when that was not recorded.
    pub at: Option<Timestamp>,
    /// Where; none when it belongs to no workspace.
    pub workspace: Option<WorkspaceId>,
    /// Whether the person has dealt with it already, here or on another client: they read the answer, or stopped it
    /// themselves. False for all that waits.
    pub settled: bool,
    pub what: NewsWhat<N>,
}

/// What the news is about. A client passes over a type it does not know.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "NewsWhat_for_{N}")]
pub enum NewsWhat<N> {
    /// A run waits for the person, or is over.
    Run {
        /// Its head as it is now.
        head: Box<RunHead>,
    },
    /// A session waits for the person, or its last turn ended.
    Session {
        session: SessionId,
        /// Its title.
        title: String,
        /// What it waits for; none when its turn ended.
        waiting: Option<Waiting>,
        /// How its last turn ended; none while it waits.
        ended: Option<TurnOutcome>,
    },
    /// Something only this harness has.
    Own {
        /// What it is.
        own: N,
    },
}

impl<P: ChangeParts> Method for ReadNews<P> {
    const NAME: &'static str = "harness/changes/news";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &CHANGES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NewsParams;
    type Result = News<P::News>;
}
