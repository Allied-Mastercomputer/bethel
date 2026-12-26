# The Flutter package (dart/harness) checked offline: format, analysis and tests, among them those that connect to a real
# SSH server. The hosted packages come one by one from the archives its pubspec.lock names, each by the hash written
# there, and roselle's from the commit it pins, so a dependency change needs nothing here.
{ pkgs, name, src }:
let
  inherit (pkgs) lib;
  lock = builtins.readFile ../dart/harness/pubspec.lock;
  found = pattern: builtins.filter builtins.isList (builtins.split pattern lock);

  # every hosted package of the lock file: its name, hash and version
  hosted = map
    (p: { pname = builtins.elemAt p 0; sha256 = builtins.elemAt p 1; version = builtins.elemAt p 2; })
    (found "name: \"?([^\"\n]+)\"?\n      sha256: \"?([0-9a-f]+)\"?\n      url: \"https://pub.dev\"\n    source: hosted\n    version: \"([^\"]+)\"");

  # the design packages at the commit of the lock file
  roselle = builtins.fetchGit {
    url = "https://github.com/Allied-Mastercomputer/roselle.git";
    rev = builtins.head (builtins.head (found "path: \"design/flutter/ui\"\n      ref: [^\n]+\n      resolved-ref: \"?([0-9a-f]+)\"?"));
    allRefs = true;
  };

  # a pub cache with the hosted packages in the layout pub itself makes
  cache = pkgs.runCommand "${name}-pub-cache" { } (''
    mkdir -p $out/hosted/pub.dev $out/hosted-hashes/pub.dev
  '' + lib.concatMapStrings
    (p:
      let
        archive = pkgs.fetchurl {
          url = "https://pub.dev/api/archives/${p.pname}-${p.version}.tar.gz";
          inherit (p) sha256;
        };
      in
      ''
        mkdir "$out/hosted/pub.dev/${p.pname}-${p.version}"
        tar -xzf ${archive} -C "$out/hosted/pub.dev/${p.pname}-${p.version}"
        printf %s ${p.sha256} > "$out/hosted-hashes/pub.dev/${p.pname}-${p.version}.sha256"
      '')
    hosted);

  # the SSH server of the tests; the build's own account has no login shell, so it is shown one that has
  sshd = pkgs.writeShellScript "sshd" ''
    export LD_PRELOAD=${pkgs.nss_wrapper}/lib/libnss_wrapper.so
    export NSS_WRAPPER_PASSWD=$TEST_ACCOUNTS/passwd NSS_WRAPPER_GROUP=$TEST_ACCOUNTS/group
    exec ${pkgs.openssh}/bin/sshd "$@"
  '';
  openssh = pkgs.runCommand "${name}-test-openssh" { } ''
    mkdir -p $out/bin
    ln -s ${sshd} $out/bin/sshd
    ln -s ${pkgs.openssh}/bin/ssh-keygen $out/bin/ssh-keygen
  '';
in
pkgs.runCommand "${name}-check-flutter" { nativeBuildInputs = [ pkgs.flutter ]; } ''
  export HOME=$TMPDIR/home PUB_CACHE=$TMPDIR/pub-cache CI=true
  mkdir -p $HOME
  cp -r ${cache} $PUB_CACHE
  cp -r ${src} work
  cp -r ${roselle}/design/flutter design
  chmod -R u+w $PUB_CACHE work design

  export USER=tester TEST_ACCOUNTS=$TMPDIR/accounts ALLIED_TEST_SSHD=${openssh}/bin/sshd
  mkdir $TEST_ACCOUNTS
  echo "tester:x:$(id -u):$(id -g)::$HOME:${pkgs.runtimeShell}" > $TEST_ACCOUNTS/passwd
  echo "tester:x:$(id -g):" > $TEST_ACCOUNTS/group

  printf 'dependency_overrides:\n  allied_tokens:\n    path: %s\n  allied_ui:\n    path: %s\n' \
    $PWD/design/tokens $PWD/design/ui > work/dart/harness/pubspec_overrides.yaml
  cd work/dart/harness
  flutter --no-version-check pub get --offline
  dart format --output=none --set-exit-if-changed lib test testing
  flutter --no-version-check analyze --no-pub
  flutter --no-version-check test --no-pub
  touch $out
''
