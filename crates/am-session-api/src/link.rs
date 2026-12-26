//! The address of a unit inside a session's text, so a client can open what the agent speaks of.

use crate::workspace::{WorkRef, WorkspaceId};
use percent_encoding::{percent_decode_str, utf8_percent_encode, AsciiSet, NON_ALPHANUMERIC};
use std::borrow::Cow;
use std::fmt;

const SCHEME: &str = "unit:";
const WORKSPACE: &str = "workspace=";

/// Everything but the characters an address may hold as they are.
const ENCODED: &AsciiSet = &NON_ALPHANUMERIC.remove(b'-').remove(b'.').remove(b'_').remove(b'~');

/// The address of a markdown link to a unit: `unit:<kind>/<key>`, with `?workspace=<id>` when the unit is not in the
/// session's own workspace. Every part is percent-encoded. `unit-links.json` beside this crate's manifest lists
/// addresses and what they read as, for the readers in other languages.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UnitLink {
    /// The kind of unit, a word of the host's own.
    pub kind: String,
    /// Which unit of that kind, within the workspace.
    pub key: String,
    /// The unit's workspace; none for the session's own.
    pub workspace: Option<WorkspaceId>,
}

impl UnitLink {
    /// The address of `unit` in a session that works in `home`.
    #[must_use]
    pub fn to(unit: &WorkRef, home: Option<&WorkspaceId>) -> UnitLink {
        UnitLink {
            kind: unit.kind.clone(),
            key: unit.key.clone(),
            workspace: (home != Some(&unit.workspace)).then(|| unit.workspace.clone()),
        }
    }

    /// Reads an address; none for one that is no unit's or is broken. The key may hold a plain `/`, and characters that
    /// needed no encoding to be understood are taken as they are, since an agent writes them so.
    #[must_use]
    pub fn read(address: &str) -> Option<UnitLink> {
        let rest = address.strip_prefix(SCHEME)?;
        let (unit, workspace) = match rest.split_once('?') {
            Some((unit, query)) => (unit, Some(WorkspaceId(decoded(query.strip_prefix(WORKSPACE)?)?))),
            None => (rest, None),
        };
        let (kind, key) = unit.split_once('/')?;
        Some(UnitLink { kind: decoded(kind)?, key: decoded(key)?, workspace })
    }
}

impl fmt::Display for UnitLink {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let encoded = |part| utf8_percent_encode(part, ENCODED);
        write!(f, "{SCHEME}{}/{}", encoded(&self.kind), encoded(&self.key))?;
        match &self.workspace {
            Some(workspace) => write!(f, "?{WORKSPACE}{}", encoded(&workspace.0)),
            None => Ok(()),
        }
    }
}

/// A part of an address without its encoding; none when it is empty or a `%` stands for no character.
fn decoded(part: &str) -> Option<String> {
    let whole = part
        .split('%')
        .skip(1)
        .all(|after| after.len() >= 2 && after.as_bytes().iter().take(2).all(u8::is_ascii_hexdigit));
    if part.is_empty() || !whole {
        return None;
    }
    percent_decode_str(part).decode_utf8().ok().map(Cow::into_owned)
}
