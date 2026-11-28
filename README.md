# bethel

The harness side of Allied-Mastercomputer's terminal harnesses: the app runtime, the protocol an agent session
speaks and the agent screen, generic over the application. Built on roselle's design crates.

| Crate | What |
|---|---|
| `am-tui-runtime` | the loop over one message channel, effects on workers, layers, focus, keymaps (chords, profiles, which-key), the command registry, mouse and OSC 52 copy; generic over the app's `Action` |
| `am-session-proto` | `SessionInput` / `SessionEvent` / `SessionInfo` (serde, versioned), the `SessionClient` port and a scripted fake host |
| `am-agent-view` | the agent screen: transcript (streamed text, thinking, tool cards, diffs, questions), composer, approval layer |

A harness implements `SessionClient` for its own core and maps its model events into `SessionEvent`; the agent screen
then works unchanged.

## Develop

`nix develop` for the toolchain and tools (or any Rust stable with clippy and rustfmt), then:

- `nix flake check`: the gate (fmt, clippy pedantic `-D warnings`, doc, tests and snapshots, ast-grep rules, taplo,
  cargo-deny, and a check that no crate names an application).
- Snapshots: `UPDATE_SNAPSHOTS=1 cargo test` rewrites them; read the diff before committing.
- roselle comes by git tag (`Cargo.toml`'s `[workspace.dependencies]`); to work on both, point a `[patch]` at a local
  roselle checkout and drop it before committing.

## License

MIT OR Apache-2.0, at your option.
