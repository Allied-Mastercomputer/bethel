# allied_harness_api

The types and calls of the groups every harness API has (`harness/*`), generated from their contract
(`crates/am-harness-api`). Everything under `lib/` and `test/fixture_types.dart` is written by
`AM_HARNESS_BLESS=1 cargo test -p am-harness-api --test generated`; nothing there is edited by hand.

An app of one harness takes the package of that harness, which exports this one: a type both have is the same type, so a
screen made for this package works in every app.
