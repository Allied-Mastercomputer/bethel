<p align="center">
  <img src="docs/assets/readme/logo.svg" alt="bethel" width="480">
</p>

# bethel

The harness layer for AI harnesses: the terminal app runtime, the protocol an agent session speaks, the wire of a
harness API, its session contract and the agent screen, generic over the application.

bethel is part of [Allied Mastercomputer](https://github.com/Allied-Mastercomputer). It is built on the design crates
of [roselle](https://github.com/Allied-Mastercomputer/roselle) and
[ratatui](https://ratatui.rs).

## Crates

| Crate | Purpose |
|---|---|
| `am-tui-runtime` | The terminal app runtime: one message channel and loop, effects on workers, layers, focus, keymaps (chords, profiles, which-key), the command registry, mouse input and OSC 52 copy. Generic over the application's `Action`. |
| `am-session-proto` | The session protocol: `SessionInput`, `SessionEvent` and `SessionInfo` (serde, versioned), the `SessionClient` port and a scripted fake host. The `schema` and `ts` features add JSON Schema and TypeScript derives. |
| `am-remote` | The wire of a harness API, with no transport: the call envelope, wire errors and their codes, the stream multiplexer frames, one type per method or stream with its examples, the catalog that derives the OpenAPI document, the JSON Schemas and the fixtures, and the host-side router that answers calls and opens streams by name with the application's handlers. Each method carries its documentation: its text, its group with the owner and the place of the code, and its errors; the documents and a page of every method (`API.md`) say it, and `Catalog::undocumented` names what has no text. With the `ts` feature it also writes the TypeScript bindings and the Dart package of an API (`dart::files`), and keeps an API's generated files current (`published`). |
| `am-session-api` | The session contract of a harness API: the `harness/session/*` methods (list, open, history, prompt, answer, approve, queue, rename, pin, fork, revert, settings, usage) and the `harness/session/follow` stream as `am-remote` types, their error codes and fixtures, over workspaces the harness names. `register` adds them to an API's method table. |
| `am-system-api` | The host of a harness API: `harness/system/hello` tells which host answers and which version of the wire it speaks; `harness/system/logs` follows its logs, which a harness names with `LogKind`. |
| `am-model-api` | The model settings of a harness API: the `harness/model/*` methods that show and change the runners, the profiles, and the runner, model and thinking effort of each kind of work, with their error codes and fixtures. |
| `am-project-api` | The projects of a harness API: the `harness/project/*` methods that list, open, pin and forget the projects of this machine, and show what a project would start before the person trusts it, with their error codes and fixtures. |
| `am-settings-api` | The settings of a harness API: the `harness/settings/*` methods that read and change what a harness lets a person set (what each setting takes, the file that sets it, what a reset brings back), with their error codes and fixtures. |
| `am-run-api` | The runs of a harness API: the `harness/run/*` methods that list, read, stop and go on with runs and the `harness/run/follow` stream, with their error codes and fixtures. A run tells its head, steps, units and limits in the same words everywhere; a harness names its own parts beside them with `RunParts`. |
| `am-changes-api` | The changes of a harness API: the `harness/changes/follow` stream that tells a client which run, session, settings or project changed, so it reads again only that, and whether it missed anything while it was away. A harness names its own changes beside them with `ChangeParts`. |
| `am-search-api` | The search of a harness API: the `harness/search/query` method that finds what a workspace holds by name, kind by kind, before and while a person types, with its fixtures. A harness names its kinds with `SearchKind`. |
| `am-harness-api` | Every shared group of a harness API in one: `register` adds them all to a method table, `catalog` is the contract with nothing of a harness's own. The types of `web/harness` and `dart/harness_api` are generated from it, and a harness's own Dart package takes from it what both have. |
| `am-remote-client` | The blocking client of an `am-remote` API: typed calls and streams, in process over a host router or to a server over HTTP and one WebSocket with its token, and `ContractSessions`, the `SessionClient` port over the session contract, so an agent screen drives a host in another process unchanged. |
| `am-mcp-server` | The protocol parts of an MCP tool server over stdio, with no SDK: the line filter in front of the SDK (parse, request and method errors, unknown tools, a lenient `initialize`) and the protocol versions, the portable cut of a tool schema with the MCP annotations of the tool's `Effect`, the byte size a model reads of a tool, and the check of arguments against the full schema with typed refusals. |
| `am-agent-view` | The agent screen: the transcript of a session (streamed text, thinking, tool cards, diffs, questions), the composer and the approval layer. |

## Web packages

| Package | Purpose |
|---|---|
| `@allied/remote` (`web/remote`) | The TypeScript client of an `am-remote` API: `createClient` posts calls and `openMux` follows streams over one WebSocket, resuming after gaps and lost connections; `ApiError` for wire and transport errors. Generic over the API's generated `Methods`, `METHODS` and `Streams`. Its wire types in `src/gen` are generated from `am-remote` (`AM_REMOTE_BLESS=1 cargo test -p am-remote --features ts --test web`). |
| `@allied/harness-web` (`web/harness`) | The web parts of a harness, in React on `@allied/ui`: the app frame (sidebar, header, resizable right panel, drawers on phones), the panel registry and slots, the command palette, client preferences, commands with their confirm policy, followed streams, error texts, i18n (English and Vietnamese tables an app spreads into its own), and the agent sessions (tree, list, transcript, composer, approvals, questions). The app plugs in through `HarnessProvider` (navigation, brand, header items, workspaces, `@` mentions, palette actions, row menu, error texts) and types the hooks by its API and messages through declaration merging on `@allied/harness-web/register`; device state goes under `setStoragePrefix`. Its harness types and fixtures are generated from `am-harness-api` (`AM_HARNESS_BLESS=1 cargo test -p am-harness-api --test generated`). One import path per module, as `@allied/harness-web/frame/app-frame`; the frame's layout styles are `@allied/harness-web/frame/frame.css`, imported once by the app's stylesheet. It also has the model settings page (`models/routes`), over `harness/model/*`. |
| `@allied/harness-storybook` (`web/storybook`, private) | The harness frame in Storybook on mocked session data (the methods answer from `web/harness/fixtures`), with roselle's `@allied/workshop` look switches, `pnpm shot` and `pnpm a11y`. Not published; see its README. |

## Dart packages

| Package | Purpose |
|---|---|
| `allied_remote` (`dart/remote`) | The Dart client of an `am-remote` API, for apps on phones: `RemoteClient` posts calls and follows streams over one WebSocket, asks the app for the address and the token at each connection, and goes on with its streams after a lost connection or a new start of the host. Its status tells what the connection does. No Flutter in it. |
| `allied_harness_api` (`dart/harness_api`) | The types and calls of the shared groups in Dart, generated from `am-harness-api` by the same test as the types of `web/harness`. The package of a harness's own API exports it, so a type every harness has is one type in an app. |
| `allied_harness` (`dart/harness`) | The phone screens every harness shares, in Flutter on `allied_ui`: finding the computer and connecting to it over SSH, the link that is kept and told when it fails, and the chats (list, transcript, composer, requests, queue, details, a new chat), in English and Vietnamese. An app gives its names and what it opens (`HarnessProfile`, `ChatsConfig`); the stand-ins for its tests are in `package:allied_harness/testing.dart`. |

## How it fits together

A harness implements `SessionClient` for its own core and maps its model events into `SessionEvent`. The agent
screen then works unchanged, whichever model or backend produces the events. The runtime hosts the screen and anything
else the application adds. For clients in other processes, the application declares one `am-remote` method or stream
type per operation and lists them in a `Catalog`; its documents and bindings are generated from that one table. `am-session-api` gives
the session methods ready made, so the harness registers them and maps its session host onto their types.
`am-remote-client` is the other end: a terminal frontend calls the same methods in process or across processes.

## Shared and own methods

A method every harness has is named `harness/<group>/<method>` and is written once: its contract here
(`am-<group>-api`), its handlers in [sefirah](https://github.com/Allied-Mastercomputer/sefirah) (`am-<group>-serve`). Any
other method is a harness's own and is named `<group>/<method>`. The catalog refuses a `harness/` name whose group is
not shared, and the reverse. In the web client the shared groups are under `harness`: `client.harness.session.list({})`.

## Use

The crates are taken by git tag:

```toml
[dependencies]
am-tui-runtime = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-session-proto = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-remote = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0", features = ["ts"] }
am-session-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-system-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-harness-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-model-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-settings-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-project-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-run-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-remote-client = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-agent-view = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
am-mcp-server = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.29.0" }
```

The web packages are TypeScript sources taken by tag and path (pnpm):

```json
"@allied/remote": "github:Allied-Mastercomputer/bethel#v0.13.0&path:/web/remote"
```

## Develop

Run `nix develop` for the toolchain and tools, or use any Rust stable with clippy and rustfmt. The gate is:

```sh
nix flake check
```

It runs rustfmt, clippy (pedantic, `-D warnings`), docs, tests and snapshots, the ast-grep rules, taplo and
cargo-deny, and checks that no crate names an application. New files must be `git add`-ed first, because a flake sees
tracked files only. `UPDATE_SNAPSHOTS=1 cargo test` rewrites the snapshots; read the diff before committing.

roselle comes by git tag (see `[workspace.dependencies]` in `Cargo.toml`). To work on both repositories, point a
`[patch]` at a local roselle checkout and drop it before committing.

## License

MIT OR Apache-2.0, at your option.