//! The methods, each over the parts a harness adds.

use crate::error::{BUSY, NOT_FOUND, OVER, REFUSED, WAITING};
use crate::feed::{Item, View};
use crate::head::{RunHead, RunId, RunStatus};
use crate::parts::RunParts;
use crate::view::RunEntry;
use crate::RUNS;
use am_remote::{ErrorDoc, Group, Kind, Method, NoUplink, Page, PageRequest, RequestId, Risk, Stream};
use am_session_api::WorkspaceId;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use std::marker::PhantomData;
use ts_rs::TS;

/// Lists runs, the ones started last first, a page at a time.
#[derive(JsonSchema)]
#[schemars(rename = "ListRuns", bound = "P: RunParts")]
pub struct ListRuns<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/run/list`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunListParams {
    #[serde(flatten)]
    pub page: PageRequest,
    /// Only the runs of this workspace; without one, those of every workspace the host serves.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub workspace: Option<WorkspaceId>,
    /// Only the runs that are there.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub status: Option<RunStatus>,
}

impl<P: RunParts> Method for ListRuns<P> {
    const NAME: &'static str = "harness/run/list";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &RUNS;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = RunListParams;
    type Result = Page<RunEntry<P::Row>>;
}

/// Reads one run whole: its steps, its limits, how it can go on, and what the harness tells of it.
#[derive(JsonSchema)]
#[schemars(rename = "GetRun", bound = "P: RunParts")]
pub struct GetRun<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/run/get`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunGetParams {
    /// Where it runs.
    pub workspace: WorkspaceId,
    pub run: RunId,
}

impl<P: RunParts> Method for GetRun<P> {
    const NAME: &'static str = "harness/run/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &RUNS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = RunGetParams;
    type Result = View<P>;
}

/// Follows a run as it goes: a snapshot, then what changes. Without a run it follows the one of the workspace that started
/// last, and sends a new snapshot when another starts. It stays open when the run is over, since a run may go on.
#[derive(JsonSchema)]
#[schemars(rename = "FollowRun", bound = "P: RunParts")]
pub struct FollowRun<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/run/follow`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunFollowParams {
    /// Where it runs.
    pub workspace: WorkspaceId,
    /// The run; without one, whichever started last.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub run: Option<RunId>,
}

impl<P: RunParts> Stream for FollowRun<P> {
    const NAME: &'static str = "harness/run/follow";
    const GROUP: &'static Group = &RUNS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND];
    type Params = RunFollowParams;
    type Item = Item<P>;
    type Uplink = NoUplink;
}

/// Stops a run. The step in flight is lost, and what the run had written stays. The answer is the head as it is then, which
/// may still say `running` while the step at hand lets go; the feed tells the rest.
#[derive(JsonSchema)]
#[schemars(rename = "CancelRun", bound = "P: RunParts")]
pub struct CancelRun<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// The arguments of `harness/run/cancel`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunCancelParams {
    pub request_id: RequestId,
    /// Where it runs.
    pub workspace: WorkspaceId,
    pub run: RunId,
}

impl<P: RunParts> Method for CancelRun<P> {
    const NAME: &'static str = "harness/run/cancel";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &RUNS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, OVER, WAITING, REFUSED];
    type Params = RunCancelParams;
    type Result = RunHead;
}

/// Makes a run go on from the step it was at; its model steps spend again. The answer is the head as it is then: the run
/// may be `queued` first, and a harness may take it on under a new id. A run that stopped at a limit stops there again
/// unless the limit is higher: raise it for this run here, or for good with `harness/settings/set` before.
#[derive(JsonSchema)]
#[schemars(rename = "ResumeRun", bound = "P: RunParts")]
pub struct ResumeRun<P> {
    #[schemars(skip)]
    _of: PhantomData<fn() -> P>,
}

/// A higher limit for one run.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunCap {
    /// The limit, by its id among the limits of the run.
    pub limit: String,
    /// Where the run stops from now on, counted from its start and more than what is used.
    pub cap: u64,
}

/// The arguments of `harness/run/resume`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema, TS)]
pub struct RunResumeParams {
    pub request_id: RequestId,
    /// Where it runs.
    pub workspace: WorkspaceId,
    pub run: RunId,
    /// How to go on, one of the `ways` of the run; without it, the first.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub way: Option<String>,
    /// Higher limits for this run only.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(optional, as = "Option<Vec<RunCap>>")]
    pub caps: Vec<RunCap>,
}

impl<P: RunParts> Method for ResumeRun<P> {
    const NAME: &'static str = "harness/run/resume";
    const KIND: Kind = Kind::Command { risk: Risk::Spends };
    const GROUP: &'static Group = &RUNS;
    const ERRORS: &'static [ErrorDoc] = &[NOT_FOUND, OVER, WAITING, BUSY, REFUSED];
    type Params = RunResumeParams;
    type Result = RunHead;
}
