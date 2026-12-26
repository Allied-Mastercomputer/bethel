# The gate (`nix flake check`): fmt, clippy (pedantic, -D warnings), doc (rustdoc -D warnings), tests (with the
# snapshots), the ast-grep rules, taplo (TOML format), cargo-deny (licences, advisories, bans, sources) and the names
# check, each a sandboxed derivation over the repo's files. Dependencies are vendored from Cargo.lock (git ones at
# the commit the lock pins); the advisory database is the flake input `advisory-db`, so every check runs offline.
{ pkgs, toolchain, advisory-db, web, name }:
let
  inherit (pkgs) lib;
  rustPlatform = pkgs.makeRustPlatform { cargo = toolchain; rustc = toolchain; };
  root = ../.;
  src = lib.fileset.toSource {
    inherit root;
    fileset = lib.fileset.unions [
      ../Cargo.toml
      ../Cargo.lock
      ../rustfmt.toml
      ../clippy.toml
      ../deny.toml
      ../taplo.toml
      ../rust-toolchain.toml
      ../crates
      ../dart/harness_api
      ../web
    ];
  };
  cargoDeps = rustPlatform.importCargoLock { lockFile = ../Cargo.lock; allowBuiltinFetchGit = true; };
  check = what: extra: script: pkgs.stdenv.mkDerivation {
    name = "${name}-check-${what}";
    inherit src cargoDeps;
    nativeBuildInputs = [ toolchain rustPlatform.cargoSetupHook ] ++ (extra.inputs or [ ]);
    dontConfigure = true;
    buildPhase = ''
      runHook preBuild
      set -o pipefail
      export HOME=$TMPDIR CARGO_TARGET_DIR=$TMPDIR/target
      ${script}
      runHook postBuild
    '';
    installPhase = "mkdir -p $out";
  };
in
{
  fmt = check "fmt" { } "cargo fmt --all --check";

  clippy = check "clippy" { } "cargo clippy --offline --workspace --all-targets --all-features -- -D warnings";

  doc = check "doc" { } ''
    RUSTDOCFLAGS="-D warnings" cargo doc --offline --no-deps --workspace --all-features
  '';

  # without and with the optional derives (`schema`, `ts`), so the wire is the same either way
  test = check "test" { } ''
    cargo test --offline --workspace
    cargo test --offline --workspace --all-features
  '';

  # the rules of lint/ast-grep (sgconfig.yml) over crates/, after their own tests
  astgrep = pkgs.runCommand "${name}-check-astgrep"
    {
      nativeBuildInputs = [ pkgs.ast-grep ];
      src = lib.fileset.toSource {
        inherit root;
        fileset = lib.fileset.unions [ ../sgconfig.yml ../lint ../crates ];
      };
    } ''
    cd $src
    ast-grep test --skip-snapshot-tests
    ast-grep scan
    touch $out
  '';

  # the TypeScript wire client (web/remote): its type check (test/compile.ts checks the generic typing) and its tests,
  # with no package manager: Node strips the types itself
  web-remote = pkgs.runCommand "${name}-check-web-remote"
    {
      nativeBuildInputs = [ pkgs.typescript pkgs.nodejs_24 ];
      src = lib.fileset.toSource {
        inherit root;
        fileset = ../web/remote;
      };
    } ''
    cd $src/web/remote
    tsc --noEmit -p .
    node --test test/*.test.ts
    touch $out
  '';

  # the harness web parts (web/harness): their check (type check and tests) against the versions in the package's
  # lockfile and the wire client beside it, through the shared web setup's nix side (roselle's lib.web)
  web-harness = web.check {
    inherit pkgs;
    pname = "${name}-check-web-harness";
    src = lib.fileset.toSource {
      inherit root;
      fileset = lib.fileset.unions [
        ../web/harness
        ../web/remote/package.json
        ../web/remote/src
      ];
    };
    pnpmRoot = "web/harness";
    pnpmDeps = web.pnpmDeps {
      inherit pkgs;
      pname = "${name}-web-harness";
      root = ../web/harness;
      hash = "sha256-u9YJsfijVU+5bRnGNn1L7tAObIeyE6aNO8/J7RLCVgk=";
    };
  };

  # the harness frame in Storybook (web/storybook): its check (type check, the shared-setup check and the static
  # build) over the linked web/harness and web/remote, with roselle's web packages from the lockfile
  web-storybook = web.check {
    inherit pkgs;
    pname = "${name}-check-web-storybook";
    src = lib.fileset.toSource {
      inherit root;
      fileset = lib.fileset.unions [
        ../web/storybook/package.json
        ../web/storybook/pnpm-lock.yaml
        ../web/storybook/pnpm-workspace.yaml
        ../web/storybook/tsconfig.json
        ../web/storybook/vite.config.ts
        ../web/storybook/.storybook
        ../web/storybook/src
        ../web/harness/package.json
        ../web/harness/src
        ../web/harness/fixtures
        ../web/remote/package.json
        ../web/remote/src
      ];
    };
    pnpmRoot = "web/storybook";
    pnpmDeps = web.pnpmDeps {
      inherit pkgs;
      pname = "${name}-web-storybook";
      root = ../web/storybook;
      hash = "sha256-dOPQfyTe6WbeA9wY+xr+dRPfBPxcPDMpzzDCpMdVFpQ=";
    };
  };

  # the Dart packages (dart/remote by hand, dart/harness_api from the contract): their format, the analyzer with every
  # finding an error, and their tests, among them that the generated types keep the fixtures of web/harness as they are.
  # Their packages are those of the lock files, fetched by hash
  dart =
    let
      packages = [ "remote" "harness_api" ];
      each = script: lib.concatMapStrings (package: ''
        (cd dart/${package}
        ${script})
      '') packages;
      src = lib.fileset.toSource {
        inherit root;
        fileset = lib.fileset.unions [ ../dart ../web/harness/fixtures ];
      };
      copied = ''
        cp -r ${src} work
        chmod -R u+w work
        cd work
        export HOME=$TMPDIR PUB_CACHE=$TMPDIR/pub
      '';
      pub = pkgs.runCommand "${name}-dart-packages"
        {
          nativeBuildInputs = [ pkgs.dart pkgs.cacert ];
          outputHashMode = "recursive";
          outputHash = "sha256-MuvQnijdXWc42oB46PjF+lvKCwyVNcmUOUGfCWA2vEc=";
        } ''
        ${copied}
        ${each "dart pub get --enforce-lockfile"}
        # what is there without the times and lists of this fetch
        rm -rf $PUB_CACHE/hosted/*/.cache $PUB_CACHE/active_roots $PUB_CACHE/log $PUB_CACHE/README.md
        mv $PUB_CACHE $out
      '';
    in
    pkgs.runCommand "${name}-check-dart" { nativeBuildInputs = [ pkgs.dart ]; } ''
      ${copied}
      cp -r ${pub} $PUB_CACHE
      chmod -R u+w $PUB_CACHE
      ${each ''
        dart pub get --offline --enforce-lockfile
        dart format --output=none --set-exit-if-changed .
        dart analyze --fatal-infos .
        dart test
      ''}
      touch $out
    '';

  # the phone screens every harness shares (dart/harness), in Flutter
  flutter = import ./flutter.nix {
    inherit pkgs name;
    src = lib.fileset.toSource {
      inherit root;
      fileset = lib.fileset.unions [
        ../dart
        ../web/harness/fixtures
        ../crates/am-session-api/unit-links.json
      ];
    };
  };

  taplo = pkgs.runCommand "${name}-check-taplo" { nativeBuildInputs = [ pkgs.taplo ]; } ''
    cd ${src}
    taplo fmt --check
    touch $out
  '';

  # a shared crate names no application: no NYXORA crate, command or variable in code, tests or snapshots
  names = pkgs.runCommand "${name}-check-names" { } ''
    if grep -rnIiE 'nyxora|\bnyx\b|NYX_' ${../crates} ${../dart} ${../web}; then
      echo "a shared crate names an application (above)"
      exit 1
    fi
    touch $out
  '';

  # cargo-deny reads its database from $CARGO_HOME/advisory-dbs/<name derived from the db URL> and wants a git repo
  # there (it reads HEAD's date): the flake input becomes a one-commit repo dated by its lastModified
  deny = check "deny" { inputs = [ pkgs.cargo-deny pkgs.git ]; } ''
    export CARGO_HOME=$TMPDIR/cargo-home
    db=$CARGO_HOME/advisory-dbs/advisory-db-3157b0e258782691
    mkdir -p "$db"
    cp -r ${advisory-db}/. "$db"
    chmod -R u+w "$db"
    export GIT_AUTHOR_DATE=@${toString advisory-db.lastModified} GIT_COMMITTER_DATE=@${toString advisory-db.lastModified}
    git -C "$db" init -q
    git -C "$db" add -A
    git -C "$db" -c user.name=nix -c user.email=nix@localhost commit -q -m "advisory-db ${advisory-db.shortRev or "pinned"}"
    cargo deny --offline check
  '';
}
