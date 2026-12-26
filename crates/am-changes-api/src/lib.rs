//! The changes contract of a harness API: `harness/changes/follow`, one stream that tells a client what changed on the host,
//! so that it reads again only what it shows of that, and `harness/changes/news`, which tells one that was away what waits
//! and what happened. The changes every harness has are here: runs, sessions, settings and
//! projects. What only one harness knows of (its documents, its queue) comes through the same stream in a type of its own
//! it names with [`ChangeParts`]. A harness adds the group to its method table with [`register`]. Every type derives its
//! TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript `Bindings` alike.

mod examples;
mod item;
mod news;
mod parts;

use am_remote::{ts::Register, ErrorDoc, Group, NoUplink, Owner, Place, Stream};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::marker::PhantomData;
use ts_rs::TS;

/// The group of the changes stream.
pub const CHANGES: Group = Group {
    title: "Changes",
    about: "What changed on the host, whoever changed it: this client, another one, a command or an editor. A client keeps \
            the stream open and reads again only what a change touches.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-changes-api"),
    handlers: Place::new("sefirah", "am-changes-serve"),
    logic: Place::new("sefirah", "am-changes-serve"),
};

pub use item::{ChangeItem, ChangeMark, HostChange, Item};
pub use news::{News, NewsItem, NewsParams, NewsWhat, ReadNews};
pub use parts::{ChangeNothing, ChangeParts, PlainChanges};

/// Follows what changes on the host, so that a client reads again only that.
///
/// The first item is `ready`; each later one names one change, and the client reads the new state with the method for it. The
/// steps of a run come through `harness/run/follow` alone. The host looks about once a second, so a change can come a little
/// late, and several within that time come as one.
///
/// Every item carries a `mark`. A client keeps the last one: when the stream was lost and `ready` brings the same mark, it
/// missed nothing; with another mark it reads again all that it shows. A client passes over a change of a type it does not
/// know.
#[derive(JsonSchema)]
#[schemars(rename = "FollowChanges", bound = "P: ChangeParts")]
pub struct FollowChanges<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/changes/follow`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct ChangesFollowParams {
    /// Only what changes in this workspace, and what belongs to none; without one, what changes in every workspace.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
}

impl<P: ChangeParts> Stream for FollowChanges<P> {
    const NAME: &'static str = "harness/changes/follow";
    const GROUP: &'static Group = &CHANGES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = ChangesFollowParams;
    type Item = Item<P>;
    type Uplink = NoUplink;
}

/// Adds the stream and the news to `registry`, with the parts `P` of the harness.
pub fn register<P: ChangeParts, R: Register>(registry: R) -> R {
    registry.method::<ReadNews<P>>().stream::<FollowChanges<P>>()
}
