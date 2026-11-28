//! The runtime of a terminal app: one message channel fed by the input thread, the workers and any watcher the app
//! adds; `update` turns actions into state and effects (data), the runtime runs the effects on workers and draws only
//! after a message or a motion frame. Around that loop: the layer stack (one modal at a time), focus, the keymap
//! engine (chords, profiles, which-key), the command registry and the mouse (focus, wheel, column drag, selection
//! copied through OSC 52). Generic over the app's `Action`; no app term lives here.

pub mod command;
pub mod effect;
pub mod focus;
pub mod key;
pub mod keymap;
pub mod layers;
pub mod mouse;
pub mod runtime;
pub mod terminal;

pub use command::{CommandError, CommandSpec, Commands};
pub use effect::{Done, Executor, Inline, Threads};
pub use focus::FocusRing;
pub use key::{Key, KeyCode, KeyError, Mods};
pub use keymap::{Feed, Hint, Keymap, Profile, Row};
pub use layers::{Handled, Layer, Layers};
pub use mouse::{Divider, Mouse, MouseKind, Pointer, Region, Regions};
pub use runtime::{App, Msg, Options, RenderCx, Runtime, Texts, Tier, UpdateCx};
