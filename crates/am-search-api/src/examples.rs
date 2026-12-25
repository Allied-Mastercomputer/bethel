//! The fixtures of the search: before anything is typed, a name, one kind alone, and a workspace that is not there.

use crate::{Query, SearchFound, SearchGroup, SearchHit, SearchKind, SearchParams};
use am_remote::{ErrorCode, Example, Examples, WireError};
use am_session_api::{WorkRef, WorkspaceId};

fn garden() -> WorkspaceId {
    WorkspaceId("garden".into())
}

fn hit<K: SearchKind>(kind: &K, key: &str, label: &str) -> SearchHit {
    let unit =
        WorkRef { kind: kind.word().unwrap_or_default(), workspace: garden(), key: key.into(), label: label.into() };
    SearchHit { unit, place: None, date: None }
}

impl<K: SearchKind> Examples for Query<K> {
    fn examples() -> Vec<Example<SearchParams<K>, SearchFound<K>>> {
        let [named, dated] = K::examples();
        let params = |query: &str| SearchParams { workspace: garden(), query: query.into(), kinds: None, limit: None };
        let tulips = SearchHit { place: Some("beds/south".into()), ..hit(&named, "beds/south/tulips.md", "Tulips") };
        let bulbs = SearchHit { place: Some("store".into()), ..hit(&named, "store/bulbs.md", "Bulbs of tulips") };
        let asked = SearchHit { date: Some("2026-12-21".into()), ..hit(&dated, "12", "When do the tulips go in?") };
        let group = |kind: &K, hits: Vec<SearchHit>, more: bool| SearchGroup { kind: kind.clone(), hits, more };
        let found = |groups: Vec<SearchGroup<K>>| SearchFound { groups };
        let nowhere = SearchParams { workspace: WorkspaceId("orchard".into()), ..params("tulips") };
        vec![
            Example::ok(
                "before-typing",
                params(""),
                found(vec![group(&named, vec![tulips.clone()], true), group(&dated, vec![asked.clone()], true)]),
            ),
            Example::ok(
                "by-name",
                params("tulips"),
                found(vec![group(&named, vec![tulips, bulbs.clone()], false), group(&dated, vec![asked], false)]),
            ),
            Example::ok(
                "one-kind",
                SearchParams { kinds: Some(vec![named.clone()]), limit: Some(1), ..params("bulbs") },
                found(vec![group(&named, vec![bulbs], false)]),
            ),
            Example::ok("nothing-found", params("cactus"), found(Vec::new())),
            Example::error(
                "no-such-workspace",
                nowhere,
                WireError::new(ErrorCode::REQUEST_INVALID, "there is no workspace orchard"),
            ),
        ]
    }
}
