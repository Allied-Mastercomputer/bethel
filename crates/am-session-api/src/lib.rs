//! The session contract of a harness API: the `harness/session/*` methods that list, open, manage and drive agent sessions,
//! the `harness/session/follow` stream of their events, the types they carry, their error codes ([`SessionErrorCode`]) and
//! their fixtures. Sessions speak the session protocol (`am-session-proto`); this crate is its wire for clients in
//! other processes. A harness adds the namespace to its method table with [`register`] and maps its session host
//! onto these types. A session works in a workspace ([`WorkspaceId`]), whose meaning the harness gives; a unit of a
//! workspace is an opaque [`WorkRef`] the host reads, and [`UnitLink`] is its address in the agent's text.
//! Every type derives its TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript `Bindings` alike.

mod drive;
mod error;
mod examples;
mod follow;
mod link;
mod manage;
mod row;
mod tune;
mod workspace;

use am_remote::{ts::Register, Group, Owner, Place};

/// The group of the session methods.
pub const SESSIONS: Group = Group {
    title: "Sessions",
    about:
        "The conversations with the agent. A session works in one workspace, keeps its history on the host, and goes \
            on after a client closes or the host restarts; any number of clients may follow and drive it at once.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-session-api"),
    handlers: Place::new("sefirah", "am-session-serve"),
    logic: Place::new("sefirah", "am-session-host"),
};

pub use drive::{
    Answer, ApprovalScope, Approve, Cancel, Compact, Prompt, QueueEdit, QueueMove, QueueRemove, QueueSend, Retry,
    SessionAnswerParams, SessionApproveParams, SessionCancelParams, SessionCompactParams, SessionPromptParams,
    SessionQueueEditParams, SessionQueueMoveParams, SessionQueueRemoveParams, SessionQueueSendParams,
    SessionRetryParams,
};
pub use error::SessionErrorCode;
pub use follow::{Follow, SessionFollowItem, SessionFollowParams, Stamped};
pub use link::UnitLink;
pub use manage::{
    Archive, Delete, Fork, History, List, Mark, Open, Pin, Rename, Revert, SessionArchiveParams, SessionDeleteParams,
    SessionEntry, SessionForkParams, SessionHistoryParams, SessionListParams, SessionMarkParams, SessionOpenParams,
    SessionPinParams, SessionRenameParams, SessionRevertParams,
};
pub use row::{
    Attachment, Delivery, Effort, Mode, QueueId, QueuedPrompt, SessionOrigin, SessionRow, SessionSettings, UsageTotals,
    Waiting,
};
pub use tune::{
    Choices, Commands, Configure, ContextMeter, ModelChoice, SessionChoices, SessionChoicesParams,
    SessionCommandsParams, SessionConfigureParams, SessionUsage, SessionUsageParams, SlashCommand, TurnUsage, Usage,
};
pub use workspace::{WorkRef, WorkspaceId};

/// Adds every method and the stream of the namespace to `registry`, in the order the documents list them.
pub fn register<R: Register>(registry: R) -> R {
    registry
        .method::<List>()
        .method::<Open>()
        .method::<History>()
        .method::<Prompt>()
        .method::<Answer>()
        .method::<Approve>()
        .method::<Cancel>()
        .method::<Retry>()
        .method::<Compact>()
        .method::<QueueEdit>()
        .method::<QueueRemove>()
        .method::<QueueSend>()
        .method::<QueueMove>()
        .method::<Rename>()
        .method::<Pin>()
        .method::<Archive>()
        .method::<Mark>()
        .method::<Delete>()
        .method::<Fork>()
        .method::<Revert>()
        .method::<Configure>()
        .method::<Choices>()
        .method::<Commands>()
        .method::<Usage>()
        .stream::<Follow>()
}
