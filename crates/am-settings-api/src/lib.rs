//! The settings contract of a harness API: the `harness/settings/*` methods that show and change what a harness lets a
//! person set. The harness **declares** each setting (its key, what it takes, where it may be set) and keeps the values in
//! its own files, its **layers**, the later ones over the earlier. Runners, profiles and routes have a group of their own
//! (`harness/model`), and so has trust (`harness/project`). A harness adds the group to its method table with
//! [`register`]. Every type derives its TypeScript binding, so [`register`] fills a `Catalog` and the TypeScript
//! `Bindings` alike.

mod change;
mod error;
mod examples;
mod read;
mod shape;

use am_remote::{ts::Register, Group, Owner, Place};

/// The group of the settings methods.
pub const SETTINGS: Group = Group {
    title: "Settings",
    about: "What this harness lets a person set: each value with the file that sets it, and what a reset brings back. \
            Every change is written into one of the harness's own settings files, with its comments kept; other harnesses \
            on the machine keep theirs.",
    owner: Owner::Shared,
    contract: Place::new("bethel", "am-settings-api"),
    handlers: Place::new("sefirah", "am-settings-serve"),
    logic: Place::new("am-util", "am-host-util"),
};

pub use change::{ChangeSettings, SettingChange, SettingsChangeParams, SettingsChanged};
pub use error::SettingsErrorCode;
pub use read::{
    ReadSettings, SettingCounts, SettingGroup, SettingLayer, SettingRevision, SettingRow, SettingSource,
    SettingsReadParams, SettingsView,
};
pub use shape::{SettingChoice, SettingShape, SettingValue};

/// Adds every method of the group to `registry`, in the order the documents list them.
pub fn register<R: Register>(registry: R) -> R {
    registry.method::<ReadSettings>().method::<ChangeSettings>()
}
