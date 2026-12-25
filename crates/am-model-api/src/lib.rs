//! The model settings contract of a harness API: the `harness/model/*` methods that show and change where each kind of
//! work runs. A **runner** is a place that runs model work, a **profile** says which runner, model and thinking effort
//! each **alias** (a kind of work, named by the harness) goes to. The settings live in the harness's own files, its
//! **layers**, the later ones over the earlier. A harness adds the group to its method table with [`register`].
//! Every type derives its TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript `Bindings` alike.

mod error;
mod examples;
mod profile;
mod runner;
mod setting;
mod write;

use am_remote::{ts::Register, Group, Owner, Place};

/// The group of the model settings methods.
pub const MODELS: Group = Group {
    title: "Models",
    about: "Where model work runs: the runners this harness can use, and the profiles that send each kind of work to a \
            runner, a model and a thinking effort. Every change is written into one of the harness's own settings files; \
            other harnesses on the machine keep theirs.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-model-api"),
    handlers: Place::new("sefirah", "am-model-serve"),
    logic: Place::new("zaratul", "am-routing"),
};

pub use am_settings_api::SettingRevision;
pub use error::ModelErrorCode;
pub use profile::{
    ExplainRoutes, ListLayers, ListProfiles, ModelAlias, ModelCaller, ModelExplain, ModelExplainParams,
    ModelExplainRow, ModelLayer, ModelLayersParams, ModelProfile, ModelProfiles, ModelProfilesParams, ModelRoute,
    ModelRouteRow, ModelTarget,
};
pub use runner::{
    ListKinds, ListRunners, ModelKindsParams, ModelModelsParams, ModelRunnersParams, ModelTestParams, RunnerHealth,
    RunnerId, RunnerKey, RunnerKind, RunnerModel, RunnerModels, RunnerModelsOf, RunnerOffer, RunnerRow, RunnerState,
    RunnerTest, RunnerUse, TestRunner,
};
pub use setting::{RunnerSetting, RunnerSettingContent, RunnerSettingInfo, RunnerSettingShape};
pub use write::{
    ModelChanged, ModelRemoveProfileParams, ModelRemoveRouteParams, ModelRemoveRunnerParams, ModelSetRouteParams,
    ModelSetRunnerParams, ModelUseProfileParams, RemoveProfile, RemoveRoute, RemoveRunner, RunnerChange,
    RunnerModelPick, RunnerSettingPick, SetRoute, SetRunner, UseProfile,
};

/// Adds every method of the group to `registry`, in the order the documents list them.
pub fn register<R: Register>(registry: R) -> R {
    registry
        .method::<ListLayers>()
        .method::<ListKinds>()
        .method::<ListRunners>()
        .method::<RunnerModelsOf>()
        .method::<ListProfiles>()
        .method::<ExplainRoutes>()
        .method::<SetRunner>()
        .method::<RemoveRunner>()
        .method::<SetRoute>()
        .method::<RemoveRoute>()
        .method::<UseProfile>()
        .method::<RemoveProfile>()
        .method::<TestRunner>()
}
