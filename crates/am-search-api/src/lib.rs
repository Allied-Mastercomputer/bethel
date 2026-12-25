//! The search contract of a harness API: `harness/search/query`, the part of a search dialog that only the harness can
//! fill: what a workspace holds (its documents, notes, files), found by name. The sessions and the projects of the same
//! dialog have lists of their own. Which kinds of things there are is the harness's: it names them with [`SearchKind`]
//! and adds the group to its method table with [`register`]. Every type derives its TypeScript binding, so [`register`]
//! fills a `Catalog` and the TypeScript `Bindings` alike.

mod examples;
mod kind;

use am_remote::{ts::Register, ErrorDoc, Group, Kind, Method, Owner, Place};
use am_session_api::{WorkRef, WorkspaceId};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::marker::PhantomData;
use ts_rs::TS;

pub use kind::{PlainKind, SearchKind};

/// The group of the search.
pub const SEARCH: Group = Group {
    title: "Search",
    about:
        "What a workspace holds, found by name. Sessions and projects have lists of their own: a dialog that searches \
            everything asks those beside this one.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-search-api"),
    handlers: Place::new("sefirah", "am-search-serve"),
    logic: Place::new("sefirah", "am-search-serve"),
};

/// The most hits of a kind when a query names no limit.
pub const SEARCH_USUAL: u32 = 8;

/// The most hits of a kind a query can ask for.
pub const SEARCH_MOST: u32 = 50;

/// Finds what a workspace holds by name, kind by kind.
///
/// An empty query gives what the harness offers before anything is typed. A hit whose key or label is the query itself comes
/// first of its kind; the order of the others is the harness's.
///
/// It is made to be asked while a person types: a client waits a moment after a key (about 150 ms), and drops the answer to
/// an older query when a newer one was sent. The answer may be a moment behind the workspace. An unknown workspace or kind
/// is refused with `request/invalid`.
#[derive(JsonSchema)]
#[schemars(rename = "SearchQuery", bound = "K: SearchKind")]
pub struct Query<K> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> K>,
}

/// The arguments of `harness/search/query`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "SearchParams_for_{K}")]
pub struct SearchParams<K> {
    /// Where to search.
    pub workspace: WorkspaceId,
    /// What the person typed; empty for what the harness offers first.
    pub query: String,
    /// Only these kinds; every kind when absent.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub kinds: Option<Vec<K>>,
    /// The most hits of each kind: 8 when absent, and never more than 50.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub limit: Option<u32>,
}

/// What a query found.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "SearchFound_for_{K}")]
pub struct SearchFound<K> {
    /// The kinds that have a hit, in the order the harness shows them.
    pub groups: Vec<SearchGroup<K>>,
}

/// The hits of one kind.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
#[schemars(rename = "SearchGroup_for_{K}")]
pub struct SearchGroup<K> {
    /// The kind. A client passes over one it cannot open.
    pub kind: K,
    /// The hits, the best first; at least one.
    pub hits: Vec<SearchHit>,
    /// There are more than these: a longer query or a higher limit shows them.
    pub more: bool,
}

/// One thing found.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct SearchHit {
    /// What it is, as a prompt can point at it. Its label is the name alone, with no word of the screen: a client that wants
    /// to say "Page 4" writes it from the kind and the key.
    pub unit: WorkRef,
    /// Where it stands, when that helps to tell it from another: a folder, a source.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub place: Option<String>,
    /// Its day as `YYYY-MM-DD`, when it has one a person knows it by.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub date: Option<String>,
}

impl<K: SearchKind> Method for Query<K> {
    const NAME: &'static str = "harness/search/query";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &SEARCH;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = SearchParams<K>;
    type Result = SearchFound<K>;
}

/// Adds the method to `registry`, over the kinds `K` of the harness.
pub fn register<K: SearchKind, R: Register>(registry: R) -> R {
    registry.method::<Query<K>>()
}
