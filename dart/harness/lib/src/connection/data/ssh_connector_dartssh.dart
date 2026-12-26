import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:allied_harness/src/connection/data/ssh_connector.dart';
import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:allied_harness/src/connection/domain/sign_in.dart';
import 'package:dartssh2/dartssh2.dart';

/// Sessions of the phone's own SSH client.
class SshConnectorDartssh implements SshConnector {
  /// Waits [timeout] for the computer to answer and for the sign-in.
  const new({this.timeout = const Duration(seconds: 10)});

  /// How long each step may take.
  final Duration timeout;

  @override
  Future<SshSession> open(SavedComputer saved) async {
    final keys = _keys(saved.signIn);
    final SSHSocket socket;
    try {
      socket = await SSHSocket.connect(
        saved.computer.address,
        saved.computer.port,
        timeout: timeout,
      );
    } on SocketException catch (e) {
      throw ComputerUnreachable(e);
    } on TimeoutException catch (e) {
      throw ComputerUnreachable(e);
    }
    HostKey? offered;
    final client = SSHClient(
      socket,
      username: saved.computer.user,
      identities: keys,
      onPasswordRequest: switch (saved.signIn) {
        PasswordSignIn(:final password) => () => password,
        KeySignIn() => null,
      },
      onVerifyHostKey: (type, fingerprint) {
        offered = HostKey(type: type, fingerprint: utf8.decode(fingerprint));
        return offered == saved.trusted;
      },
      handshakeTimeout: timeout,
      authTimeout: timeout,
    );
    try {
      await client.authenticated;
      return _Session(client);
    } on Object catch (e) {
      unawaited(Future.sync(client.close));
      throw _failure(e, offered: offered, trusted: saved.trusted);
    }
  }

  List<SSHKeyPair>? _keys(SignIn signIn) {
    if (signIn is! KeySignIn) return null;
    try {
      return SSHKeyPair.fromPem(signIn.pem, signIn.passphrase);
    } on Object {
      throw const KeyUnreadable();
    }
  }

  ConnectionFailure _failure(
    Object error, {
    required HostKey? offered,
    required HostKey? trusted,
  }) {
    if (offered != null && offered != trusted) {
      return trusted == null
          ? HostKeyUnknown(offered)
          : HostKeyChanged(trusted: trusted, offered: offered);
    }
    return error is SSHAuthError
        ? const SignInRefused()
        : ComputerUnreachable(error);
  }
}

class _Session implements SshSession {
  new(this._client);

  final SSHClient _client;

  @override
  bool get isOpen => !_client.isClosed;

  @override
  Future<void> get done => _client.done.then((_) {}, onError: (_) {});

  @override
  Future<SshOutput> run(String command) async {
    try {
      final result = await _client.runWithResult(command);
      return (
        exitCode: result.exitCode,
        text: utf8.decode(result.stdout, allowMalformed: true),
      );
    } on Object catch (e) {
      throw ComputerUnreachable(e);
    }
  }

  @override
  Future<int> forward(String host, int port) async {
    try {
      final forward = await _client.forwardLocalPort(host, port);
      return forward.port;
    } on Object catch (e) {
      throw ComputerUnreachable(e);
    }
  }

  @override
  Future<void> close() async {
    await Future.sync(_client.close);
  }
}
