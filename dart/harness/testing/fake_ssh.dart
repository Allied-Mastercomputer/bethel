import 'dart:async';

import 'package:allied_harness/allied_harness.dart';

/// Sessions that a test scripts.
class FakeSsh implements SshConnector {
  /// The key the computer shows.
  HostKey key = const HostKey(type: 'ssh-ed25519', fingerprint: 'SHA256:abcd');

  /// What opening fails with, whatever the key.
  ConnectionFailure? failure;

  /// Whether the host runs.
  bool running = true;

  @override
  Future<SshSession> open(SavedComputer saved) async {
    if (failure case final failure?) throw failure;
    if (saved.trusted == null) throw HostKeyUnknown(key);
    return _FakeSession(this);
  }
}

class _FakeSession implements SshSession {
  new(this._ssh);

  final FakeSsh _ssh;
  final Completer<void> _done = Completer();

  @override
  Future<void> get done => _done.future;

  @override
  bool get isOpen => !_done.isCompleted;

  @override
  Future<SshOutput> run(String command) async => (
    exitCode: 0,
    text: _ssh.running
        ? '{"url": "http://127.0.0.1:7000", "token": "t", "pid": 1}'
        : '',
  );

  @override
  Future<int> forward(String host, int port) async => 7001;

  @override
  Future<void> close() async {
    if (isOpen) _done.complete();
  }
}
