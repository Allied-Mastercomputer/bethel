//! The fixtures of the model settings: a harness with a program runner, a second program and a key, two profiles, and
//! settings in the person's file and the project's.

use crate::{
    ExplainRoutes, ListKinds, ListLayers, ListProfiles, ListRunners, ModelAlias, ModelCaller, ModelChanged,
    ModelErrorCode, ModelExplain, ModelExplainParams, ModelExplainRow, ModelKindsParams, ModelLayer, ModelLayersParams,
    ModelModelsParams, ModelProfile, ModelProfiles, ModelProfilesParams, ModelRemoveProfileParams,
    ModelRemoveRouteParams, ModelRemoveRunnerParams, ModelRoute, ModelRouteRow, ModelRunnersParams,
    ModelSetRouteParams, ModelSetRunnerParams, ModelTarget, ModelTestParams, ModelUseProfileParams, RemoveProfile,
    RemoveRoute, RemoveRunner, RunnerChange, RunnerHealth, RunnerId, RunnerKey, RunnerKind, RunnerModel,
    RunnerModelPick, RunnerModels, RunnerModelsOf, RunnerOffer, RunnerRow, RunnerSetting, RunnerSettingContent,
    RunnerSettingInfo, RunnerSettingPick, RunnerSettingShape, RunnerState, RunnerTest, RunnerUse, SetRoute, SetRunner,
    SettingRevision, TestRunner, UseProfile,
};
use am_remote::{Example, Examples, RequestId, WireError};
use am_session_api::{Effort, WorkspaceId};

const USER: &str = "user";
const PROJECT: &str = "project";
const BUILT_IN: &str = "built-in";

fn text(s: &str) -> String {
    s.to_owned()
}

fn id(s: &str) -> RunnerId {
    RunnerId(text(s))
}

fn request(s: &str) -> RequestId {
    RequestId(text(s))
}

fn revision(s: &str) -> SettingRevision {
    SettingRevision(text(s))
}

fn on(runner: &str) -> ModelTarget {
    ModelTarget { runner: id(runner), model: None, effort: None }
}

fn only(first: ModelTarget) -> ModelRoute {
    ModelRoute { first, fallback: Vec::new() }
}

fn words(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| text(s)).collect()
}

fn plain(s: &str) -> RunnerSettingContent {
    RunnerSettingContent::Text { text: text(s) }
}

/// A change written as revision `revision` of the person's file.
fn changed(next: &str) -> ModelChanged {
    ModelChanged { layer: text(USER), revision: revision(next), warnings: Vec::new() }
}

fn refused(message: &str) -> WireError {
    ModelErrorCode::SettingsRefused.error(message)
}

fn stale() -> WireError {
    ModelErrorCode::SettingsStale.error("the user layer changed since it was read; read it again")
}

fn no_runner(name: &str) -> WireError {
    ModelErrorCode::RunnerNotFound.error(format!("no runner {name}"))
}

impl Examples for ListLayers {
    fn examples() -> Vec<Example<ModelLayersParams, Vec<ModelLayer>>> {
        let layer = |id: &str, title: &str, path: Option<&str>, note: Option<&str>, rev: &str| ModelLayer {
            id: text(id),
            title: text(title),
            path: path.map(text),
            writable: path.is_some(),
            note: note.map(text),
            revision: revision(rev),
        };
        let layers = vec![
            layer("defaults", "Built in", None, Some("Part of the program."), "defaults"),
            layer(USER, "This machine", Some("/home/ada/.config/notes/config.toml"), None, "5b1c"),
            layer(
                PROJECT,
                "This project",
                Some("/home/ada/handbook/notes.toml"),
                Some("Not trusted: settings that start a program are skipped."),
                "9e07",
            ),
        ];
        vec![Example::ok("three-layers", ModelLayersParams::default(), layers)]
    }
}

impl Examples for ListKinds {
    fn examples() -> Vec<Example<ModelKindsParams, Vec<RunnerKind>>> {
        let setting = |key: &str, about: &str, shape, required, writable, needs_trust| RunnerSettingInfo {
            key: text(key),
            about: text(about),
            shape,
            required,
            writable,
            needs_trust,
        };
        let program = RunnerKind {
            kind: text("program"),
            title: text("Local program"),
            about: text("Runs each step with a program on this machine."),
            effort: true,
            uses: vec![RunnerUse::Steps, RunnerUse::Chat],
            settings: vec![setting(
                "executable",
                "The program to run; the one on the PATH when unset.",
                RunnerSettingShape::Path,
                false,
                false,
                true,
            )],
        };
        let api = RunnerKind {
            kind: text("api"),
            title: text("API key"),
            about: text("Calls a provider over HTTP with a key read from an environment variable."),
            effort: true,
            uses: vec![RunnerUse::Chat],
            settings: vec![
                setting(
                    "protocol",
                    "What the endpoint speaks.",
                    RunnerSettingShape::OneOf { words: words(&["one", "two"]) },
                    false,
                    true,
                    false,
                ),
                setting(
                    "base_url",
                    "The endpoint; the key is sent there.",
                    RunnerSettingShape::Text,
                    false,
                    true,
                    true,
                ),
                setting(
                    "key_env",
                    "The environment variable that holds the key.",
                    RunnerSettingShape::Variable,
                    true,
                    true,
                    false,
                ),
            ],
        };
        vec![Example::ok("two-kinds", ModelKindsParams {}, vec![program, api])]
    }
}

impl Examples for ListRunners {
    fn examples() -> Vec<Example<ModelRunnersParams, Vec<RunnerRow>>> {
        let model = |alias: &str, model: &str, layer: &str| RunnerModel {
            alias: text(alias),
            model: text(model),
            layer: text(layer),
        };
        let local = RunnerRow {
            id: id("local"),
            kind: Some(text("program")),
            layers: words(&["defaults", USER]),
            models: vec![model("strong", "large", BUILT_IN), model("main", "medium", BUILT_IN)],
            offers: words(&["large", "medium", "small"]),
            max_concurrent: Some(2),
            settings: vec![RunnerSetting {
                key: text("executable"),
                value: plain("/opt/local/bin/agent"),
                layer: text(USER),
            }],
            key: None,
            uses: vec![RunnerUse::Steps, RunnerUse::Chat],
            health: RunnerHealth { state: RunnerState::Ready, detail: Some(text("2.1.0")) },
            routed: words(&["strong", "main", "agent"]),
        };
        let provider = RunnerRow {
            id: id("provider"),
            kind: Some(text("api")),
            layers: words(&[USER]),
            models: vec![model("agent", "chat-1", USER)],
            offers: words(&["chat-1"]),
            max_concurrent: None,
            settings: vec![RunnerSetting { key: text("key_env"), value: plain("PROVIDER_KEY"), layer: text(USER) }],
            key: Some(RunnerKey { variable: text("PROVIDER_KEY"), set: false }),
            uses: vec![RunnerUse::Chat],
            health: RunnerHealth { state: RunnerState::Unusable, detail: Some(text("PROVIDER_KEY is not set")) },
            routed: Vec::new(),
        };
        let bad = refused("/home/ada/.config/notes/config.toml: expected a value at line 4");
        vec![
            Example::ok("two-runners", ModelRunnersParams::default(), vec![local, provider]),
            Example::error("unreadable", ModelRunnersParams { workspace: Some(WorkspaceId(text("draft"))) }, bad),
        ]
    }
}

impl Examples for RunnerModelsOf {
    fn examples() -> Vec<Example<ModelModelsParams, RunnerModels>> {
        let params = |runner: &str| ModelModelsParams { workspace: None, runner: id(runner) };
        let offer = |model: &str, routable| RunnerOffer { model: text(model), label: None, routable };
        let models = RunnerModels {
            models: vec![offer("large", true), offer("medium", true), offer("small", true)],
            complete: false,
        };
        vec![
            Example::ok("the-models", params("local"), models),
            Example::error("unknown-runner", params("gone"), no_runner("gone")),
        ]
    }
}

impl Examples for ListProfiles {
    fn examples() -> Vec<Example<ModelProfilesParams, ModelProfiles>> {
        let row = |alias: &str, route, layer: &str| ModelRouteRow { alias: text(alias), route, layer: text(layer) };
        let alias = |alias: &str, title: &str, about: &str, uses, optional| ModelAlias {
            alias: text(alias),
            title: text(title),
            about: text(about),
            uses,
            optional,
        };
        let chat = ModelTarget { effort: Some(Effort::High), ..on("local") };
        let default = ModelProfile {
            name: text("default"),
            routes: vec![
                row("strong", only(on("local")), "defaults"),
                row("main", ModelRoute { first: on("local"), fallback: vec![on("spare")] }, PROJECT),
                row("agent", only(chat), USER),
            ],
        };
        let called = ModelProfile {
            name: text("called"),
            routes: vec![row("strong", only(on("session")), "defaults"), row("main", only(on("session")), "defaults")],
        };
        let profiles = ModelProfiles {
            profiles: vec![called, default],
            in_use: text("default"),
            because: text("nothing else picks one"),
            callers: vec![ModelCaller {
                caller: text("other-harness"),
                profile: text("called"),
                layer: text("defaults"),
            }],
            aliases: vec![
                alias("strong", "Planning", "Plans and reviews.", RunnerUse::Steps, false),
                alias("main", "Writing", "Drafts and edits.", RunnerUse::Steps, false),
                alias("agent", "Chat", "The conversations with the agent.", RunnerUse::Chat, true),
            ],
        };
        vec![Example::ok("two-profiles", ModelProfilesParams::default(), profiles)]
    }
}

impl Examples for ExplainRoutes {
    fn examples() -> Vec<Example<ModelExplainParams, ModelExplain>> {
        let row = |alias: &str, fallback, runner: &str, model: &str, route_from: &str| ModelExplainRow {
            alias: text(alias),
            fallback,
            runner: id(runner),
            runs_on: text("program"),
            model: text(model),
            effort: None,
            route_from: text(route_from),
            model_from: text("the built-in program table"),
        };
        let main = "profiles.default.main (project)";
        let explain = ModelExplain {
            profile: text("default"),
            because: text("nothing else picks one"),
            rows: vec![
                row("strong", 0, "local", "large", "profiles.default.strong (defaults)"),
                row("main", 0, "local", "medium", main),
                row("main", 1, "spare", "medium", main),
                ModelExplainRow {
                    runs_on: text("program, chat"),
                    effort: Some(Effort::High),
                    ..row("agent", 0, "local", "medium", "profiles.default.agent (user)")
                },
            ],
            problems: Vec::new(),
            warnings: words(&["runner provider: PROVIDER_KEY is not set"]),
        };
        let gone = ModelExplainParams { workspace: None, profile: Some(text("gone")) };
        vec![
            Example::ok("the-profile-in-use", ModelExplainParams::default(), explain),
            Example::error("unknown-profile", gone, ModelErrorCode::ProfileNotFound.error("no profile gone")),
        ]
    }
}

impl Examples for SetRunner {
    fn examples() -> Vec<Example<ModelSetRunnerParams, ModelChanged>> {
        let params = |name: &str, runner: &str, change| ModelSetRunnerParams {
            request_id: request(name),
            workspace: None,
            layer: text(USER),
            revision: revision("5b1c"),
            runner: id(runner),
            change,
        };
        let add = RunnerChange {
            kind: Some(text("api")),
            models: vec![RunnerModelPick { alias: text("agent"), model: text("chat-1") }],
            settings: vec![RunnerSettingPick { key: text("key_env"), value: plain("PROVIDER_KEY") }],
            ..RunnerChange::default()
        };
        let reset = RunnerChange { reset: words(&["max_concurrent", "models.main"]), ..RunnerChange::default() };
        let program = RunnerChange {
            settings: vec![RunnerSettingPick { key: text("executable"), value: plain("/tmp/other") }],
            ..RunnerChange::default()
        };
        let warned = ModelChanged { warnings: words(&["runner provider: PROVIDER_KEY is not set"]), ..changed("77d2") };
        vec![
            Example::ok("a-runner-added", params("r-add", "provider", add), warned),
            Example::ok("values-reset", params("r-reset", "local", reset), changed("810a")),
            Example::error(
                "a-program-is-set-in-the-file",
                params("r-program", "local", program),
                refused("runners.local.executable starts a program; change it in /home/ada/.config/notes/config.toml"),
            ),
        ]
    }
}

impl Examples for RemoveRunner {
    fn examples() -> Vec<Example<ModelRemoveRunnerParams, ModelChanged>> {
        let params = |name: &str, runner: &str| ModelRemoveRunnerParams {
            request_id: request(name),
            workspace: None,
            layer: text(USER),
            revision: revision("77d2"),
            runner: id(runner),
        };
        vec![
            Example::ok("a-runner-removed", params("r-remove", "provider"), changed("5b1c")),
            Example::error(
                "still-routed",
                params("r-routed", "spare"),
                refused("alias main: runner spare is not defined (runners: local, provider)"),
            ),
        ]
    }
}

impl Examples for SetRoute {
    fn examples() -> Vec<Example<ModelSetRouteParams, ModelChanged>> {
        let params = |name: &str, route| ModelSetRouteParams {
            request_id: request(name),
            workspace: None,
            layer: text(USER),
            revision: revision("5b1c"),
            profile: text("default"),
            alias: text("agent"),
            route,
        };
        let hard = ModelTarget { model: Some(text("large")), effort: Some(Effort::High), ..on("local") };
        let route = ModelRoute { first: hard, fallback: vec![on("provider")] };
        vec![
            Example::ok("model-effort-and-fallback", params("r-route", route), changed("c3f4")),
            Example::error("the-file-changed", params("r-stale", only(on("local"))), stale()),
        ]
    }
}

impl Examples for RemoveRoute {
    fn examples() -> Vec<Example<ModelRemoveRouteParams, ModelChanged>> {
        let params = |name: &str, alias: &str| ModelRemoveRouteParams {
            request_id: request(name),
            workspace: None,
            layer: text(USER),
            revision: revision("c3f4"),
            profile: text("default"),
            alias: text(alias),
        };
        vec![
            Example::ok("back-to-the-layer-below", params("r-unroute", "agent"), changed("5b1c")),
            Example::error(
                "not-in-this-layer",
                params("r-absent", "strong"),
                refused("profiles.default.strong is not set in this file"),
            ),
        ]
    }
}

impl Examples for UseProfile {
    fn examples() -> Vec<Example<ModelUseProfileParams, ModelChanged>> {
        let params = |name: &str, profile: Option<&str>| ModelUseProfileParams {
            request_id: request(name),
            workspace: None,
            layer: text(USER),
            revision: revision("5b1c"),
            profile: profile.map(text),
        };
        vec![
            Example::ok("picked", params("r-use", Some("fast")), changed("e120")),
            Example::ok("left-to-the-layer-below", params("r-unset", None), changed("5b1c")),
        ]
    }
}

impl Examples for RemoveProfile {
    fn examples() -> Vec<Example<ModelRemoveProfileParams, ModelChanged>> {
        let params = ModelRemoveProfileParams {
            request_id: request("r-drop"),
            workspace: None,
            layer: text(USER),
            revision: revision("e120"),
            profile: text("fast"),
        };
        vec![Example::ok("removed", params, changed("5b1c"))]
    }
}

impl Examples for TestRunner {
    fn examples() -> Vec<Example<ModelTestParams, RunnerTest>> {
        let params = |name: &str, runner: &str| ModelTestParams {
            request_id: request(name),
            workspace: None,
            runner: id(runner),
            model: None,
        };
        let answered =
            RunnerTest { ok: true, model: text("medium"), latency_ms: 1840, reply: Some(text("ok")), error: None };
        let failed = RunnerTest {
            ok: false,
            model: text("chat-1"),
            latency_ms: 0,
            reply: None,
            error: Some(text("PROVIDER_KEY is not set")),
        };
        vec![
            Example::ok("it-answers", params("r-test", "local"), answered),
            Example::ok("it-fails", params("r-fail", "provider"), failed),
            Example::error("unknown-runner", params("r-gone", "gone"), no_runner("gone")),
        ]
    }
}
