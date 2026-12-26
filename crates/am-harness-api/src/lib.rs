//! Every shared group of a harness API together, where a harness has parts of its own over the plain ones. The clients
//! that know no harness (`web/harness`, `dart/harness_api`) are generated from it, and a harness names it as the contract
//! its own Dart package shares ([`DartPackage::shared`](am_remote::dart::DartPackage)). A harness builds its method table
//! from the group crates, with its own parts.

use am_remote::{ts::Register, Catalog};

/// Adds every shared group to `registry`.
pub fn register<R: Register>(registry: R) -> R {
    let registry = am_model_api::register(am_session_api::register(registry));
    let registry = am_settings_api::register(am_project_api::register(registry));
    let registry = am_run_api::register::<am_run_api::Plain, _>(registry);
    let registry = am_changes_api::register::<am_changes_api::PlainChanges, _>(registry);
    let registry = am_search_api::register::<am_search_api::PlainKind, _>(registry);
    let registry = am_system_api::register_logs::<am_system_api::PlainLog, _>(registry);
    am_system_api::register(registry)
}

/// The shared groups as a catalog.
#[must_use]
pub fn catalog() -> Catalog {
    register(Catalog::new())
}
