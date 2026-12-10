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
| `am-remote` | The wire of a harness API, with no transport: the call envelope, wire errors and their codes, the stream multiplexer frames, one type per method or stream with its examples, the catalog that derives the OpenAPI document, the JSON Schemas and the fixtures, and the host-side router that answers calls and opens streams by name with the application's handlers. With the `ts` feature it also writes the TypeScript bindings. |
| `am-session-api` | The session contract of a harness API: the `session/*` methods (list, open, history, prompt, answer, approve, queue, rename, pin, fork, revert, settings, usage) and the `session/follow` stream as `am-remote` types, their error codes and fixtures, over workspaces the harness names. `register` adds them to an API's method table. |
| `am-agent-view` | The agent screen: the transcript of a session (streamed text, thinking, tool cards, diffs, questions), the composer and the approval layer. |

## How it fits together

A harness implements `SessionClient` for its own core and maps its model events into `SessionEvent`. The agent
screen then works unchanged, whichever model or backend produces the events. The runtime hosts the screen and anything
else the application adds. For clients in other processes, the application declares one `am-remote` method or stream
type per operation and lists them in a `Catalog`; its documents and bindings are generated from that one table. `am-session-api` gives
the session methods ready made, so the harness registers them and maps its session host onto their types.

## Use

The crates are taken by git tag:

```toml
[dependencies]
am-tui-runtime = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.4.0" }
am-session-proto = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.4.0" }
am-remote = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.4.0", features = ["ts"] }
am-session-api = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.4.0" }
am-agent-view = { git = "https://github.com/Allied-Mastercomputer/bethel", tag = "v0.4.0" }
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