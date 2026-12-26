//! The fixtures of the runs: one that writes three notes and waits at the second with a question, and one that stopped at
//! its limit.

use crate::{
    CancelRun, FollowRun, GetRun, ListRuns, ResumeRun, RunCancelParams, RunCap, RunCount, RunEntry, RunErrorCode,
    RunFollowItem, RunFollowParams, RunGetParams, RunHead, RunId, RunLimit, RunLimitSetting, RunListParams, RunParts,
    RunResumeParams, RunStatus, RunStep, RunStepView, RunUnit, RunView, RunWait, RunWaitKind, RunWay, StepStatus, View,
};
use am_remote::{Example, Examples, Page, RequestId, Script, Scripts, Timestamp};
use am_session_api::WorkspaceId;
use am_session_proto::Tokens;

fn text(s: &str) -> String {
    s.into()
}

fn garden() -> WorkspaceId {
    WorkspaceId(text("garden"))
}

fn at(time: &str) -> Timestamp {
    Timestamp(format!("2026-12-24T{time}Z"))
}

fn id(run: &str) -> RunId {
    RunId(text(run))
}

fn head(run: &str, title: &str, status: RunStatus) -> RunHead {
    RunHead {
        id: id(run),
        title: text(title),
        status,
        started: at("08:51:00"),
        since: Some(at("09:02:05")),
        ended: None,
        tokens: Tokens { input: 21_400, output: 5_200, cache_read: 88_000, cache_write: 9_100 },
        cost_micros: Some(710_000),
        step: None,
        waits_for: None,
        note: None,
        can_cancel: false,
        can_resume: false,
        continued_by: None,
    }
}

fn working() -> RunHead {
    RunHead { step: Some(text("2-check")), can_cancel: true, ..head("run-7", "Write notes 1 to 3", RunStatus::Running) }
}

fn waiting() -> RunHead {
    let wait = RunWait {
        kind: RunWaitKind::Answer,
        text: text("Which of the two dates is right?"),
        question: Some(text("q-12")),
        limit: None,
    };
    RunHead { status: RunStatus::Waiting, waits_for: Some(wait), can_cancel: false, ..working() }
}

/// A run that stopped at its limit, and can go on.
fn capped() -> RunHead {
    let wait = RunWait {
        kind: RunWaitKind::Budget,
        text: text("$2.02 of $2.00 is used"),
        question: None,
        limit: Some(text("run")),
    };
    RunHead {
        cost_micros: Some(2_020_000),
        step: Some(text("4-write")),
        waits_for: Some(wait),
        can_resume: true,
        ..head("run-6", "Write notes 4 to 9", RunStatus::Waiting)
    }
}

fn unit(n: u32, title: &str, status: StepStatus) -> RunUnit {
    RunUnit { id: format!("note-{n}"), title: text(title), status }
}

fn step<P: RunParts>(place: &str, title: &str, status: StepStatus, note: Option<&str>) -> RunStepView<P::Step> {
    let begun = status != StepStatus::Pending;
    let over = matches!(status, StepStatus::Done | StepStatus::Failed);
    let step = RunStep {
        id: text(place),
        title: text(title),
        status,
        unit: Some(format!("note-{}", &place[..1])),
        model: begun.then(|| text("medium")),
        started: begun.then(|| at("08:58:10")),
        ended: over.then(|| at("09:02:05")),
        tokens: Tokens::default(),
        cost_micros: over.then_some(250_000),
        note: note.map(text),
    };
    RunStepView { step, own: P::step() }
}

fn limit(used: u64) -> RunLimit {
    RunLimit {
        id: text("run"),
        title: text("This run"),
        counts: RunCount::MoneyMicros,
        cap: Some(2_000_000),
        used: Some(used),
        setting: Some(RunLimitSetting { key: text("runs.max_cost_usd"), layer: Some(text("project")) }),
        raisable: true,
    }
}

fn view<P: RunParts>(head: RunHead) -> View<P> {
    let waits = head.status == RunStatus::Waiting;
    let now = if waits { StepStatus::Waiting } else { StepStatus::Running };
    RunView {
        entry: RunEntry { workspace: garden(), head, own: P::row() },
        units: vec![
            unit(1, "Roses", StepStatus::Done),
            unit(2, "Tulips", now),
            unit(3, "Pruning", StepStatus::Pending),
        ],
        steps: vec![
            step::<P>("1-write", "Write", StepStatus::Done, Some("420 words drafted")),
            step::<P>("2-write", "Write", StepStatus::Done, Some("380 words drafted")),
            step::<P>("2-check", "Check", now, waits.then_some("1 question for you")),
            step::<P>("3-write", "Write", StepStatus::Pending, None),
        ],
        limits: vec![limit(710_000)],
        ways: Vec::new(),
        own: P::detail(),
    }
}

impl<P: RunParts> Examples for ListRuns<P> {
    fn examples() -> Vec<Example<RunListParams, Page<RunEntry<P::Row>>>> {
        let entry = |head| RunEntry { workspace: garden(), head, own: P::row() };
        let done = RunHead {
            ended: Some(at("09:40:00")),
            note: Some(text("3 notes written")),
            ..head("run-5", "Write notes 1 to 3", RunStatus::Done)
        };
        let page = |items| Page { items, next: None };
        let waits = RunListParams { status: Some(RunStatus::Waiting), ..RunListParams::default() };
        vec![
            Example::ok(
                "every-run",
                RunListParams::default(),
                page(vec![entry(waiting()), entry(capped()), entry(done)]),
            ),
            Example::ok("those-that-wait", waits, page(vec![entry(waiting()), entry(capped())])),
        ]
    }
}

impl<P: RunParts> Examples for GetRun<P> {
    fn examples() -> Vec<Example<RunGetParams, View<P>>> {
        let params = |run: &str| RunGetParams { workspace: garden(), run: id(run) };
        let mut stopped = view::<P>(capped());
        stopped.limits = vec![limit(2_020_000)];
        stopped.ways = vec![RunWay {
            id: text("go-on"),
            title: text("Go on"),
            about: text("Starts again at the step it stopped before."),
        }];
        vec![
            Example::ok("waiting", params("run-7"), view::<P>(waiting())),
            Example::ok("at-its-limit", params("run-6"), stopped),
            Example::error("unknown", params("run-0"), RunErrorCode::NotFound.error("no run run-0 in garden")),
        ]
    }
}

impl<P: RunParts> Scripts for FollowRun<P> {
    fn scripts() -> Vec<Script<RunFollowParams, crate::Item<P>>> {
        let params = |run: Option<&str>| RunFollowParams { workspace: garden(), run: run.map(id) };
        let checked = step::<P>("2-check", "Check", StepStatus::Waiting, Some("1 question for you"));
        let live = [
            RunFollowItem::Snapshot { run: Some(Box::new(view::<P>(working()))) },
            RunFollowItem::Output { step: text("2-check"), text: text("The two notes give two dates.") },
            RunFollowItem::Step { step: checked },
            RunFollowItem::Unit { unit: unit(2, "Tulips", StepStatus::Waiting) },
            RunFollowItem::Limits { limits: vec![limit(760_000)] },
            RunFollowItem::Own { own: P::detail() },
            RunFollowItem::Head { head: waiting() },
        ];
        vec![
            Script::new("one-run", params(Some("run-7")), live),
            Script::new("none-yet", params(None), [RunFollowItem::Snapshot { run: None }]),
        ]
    }
}

impl<P: RunParts> Examples for CancelRun<P> {
    fn examples() -> Vec<Example<RunCancelParams, RunHead>> {
        let params =
            |run: &str| RunCancelParams { request_id: RequestId(text("r-1")), workspace: garden(), run: id(run) };
        let stopped = RunHead {
            status: RunStatus::Stopped,
            ended: Some(at("09:05:00")),
            step: None,
            note: Some(text("stopped by you at the check of note 2")),
            can_cancel: false,
            can_resume: true,
            ..working()
        };
        vec![
            Example::ok("stopped", params("run-7"), stopped),
            Example::error(
                "waits-for-an-answer",
                params("run-8"),
                RunErrorCode::Waiting.error("run-8 waits for your answer; reject it to end the run"),
            ),
            Example::error("over", params("run-5"), RunErrorCode::Over.error("run-5 is over")),
        ]
    }
}

impl<P: RunParts> Examples for ResumeRun<P> {
    fn examples() -> Vec<Example<RunResumeParams, RunHead>> {
        let params = |run: &str, caps| RunResumeParams {
            request_id: RequestId(text("r-2")),
            workspace: garden(),
            run: id(run),
            way: None,
            caps,
        };
        let on =
            RunHead { status: RunStatus::Queued, waits_for: None, can_cancel: true, can_resume: false, ..capped() };
        let higher = vec![RunCap { limit: text("run"), cap: 3_000_000 }];
        vec![
            Example::ok("with-a-higher-limit", params("run-6", higher), on),
            Example::error(
                "limit-not-higher",
                params("run-6", vec![RunCap { limit: text("run"), cap: 2_000_000 }]),
                RunErrorCode::Refused.error("2020000 is used already: the limit has to be higher"),
            ),
            Example::error(
                "works-already",
                params("run-7", Vec::new()),
                RunErrorCode::Busy.error("run-7 works already"),
            ),
        ]
    }
}
