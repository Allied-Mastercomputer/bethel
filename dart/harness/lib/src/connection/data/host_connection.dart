import 'dart:async';

import 'package:allied_harness/src/connection/data/host_launcher.dart';
import 'package:allied_harness/src/connection/data/served_host.dart';
import 'package:allied_harness/src/connection/data/ssh_connector.dart';
import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:allied_remote/allied_remote.dart';

/// The way to the host of one computer: an SSH session with a tunnel in it.
///
/// [findAddress] is what the client of the API asks before each connection. The
/// session is kept between two asks and made again when it is gone.
class HostConnection {
  /// The way to the host on [saved].
  new({
    required this.saved,
    required this._connector,
    required this._launcher,
    this.answerTime = const Duration(seconds: 5),
  });

  /// The computer.
  final SavedComputer saved;

  /// How long a kept session may take to answer before it counts as dead: a
  /// phone that slept does not hear that its connection is gone.
  final Duration answerTime;

  final SshConnector _connector;
  final HostLauncher _launcher;

  final StreamController<void> _losses = StreamController.broadcast();
  SshSession? _session;
  Future<RemoteAddress>? _search;
  bool _closed = false;

  /// The computer's host port, and the phone's port that leads there.
  (int, int)? _tunnel;

  /// Tells each time the session in use is gone.
  Stream<void> get losses => _losses.stream;

  /// Where the host is now; throws a [ConnectionFailure].
  Future<RemoteAddress> findAddress() =>
      _search ??= _find(mayStart: false).whenComplete(() => _search = null);

  /// Starts the host when it does not run, and tells where it is; throws a
  /// [ConnectionFailure].
  Future<RemoteAddress> startHost() async {
    await _search?.then<void>((_) {}, onError: (_) {});
    return await (_search = _find(mayStart: true)
        .whenComplete(() => _search = null));
  }

  Future<RemoteAddress> _find({required bool mayStart}) async {
    final (session, found) = await _look();
    final host =
        found ??
        (mayStart
            ? await _launcher.start(session)
            : throw const HostNotRunning());
    final port = await _lead(session, host.url);
    return RemoteAddress(
      Uri(scheme: host.url.scheme, host: '127.0.0.1', port: port),
      token: host.token,
      host: host.url.authority,
    );
  }

  /// A session that answers, and the host it finds.
  Future<(SshSession, ServedHost?)> _look() async {
    if (_session case final kept? when kept.isOpen) {
      try {
        return (kept, await _launcher.find(kept).timeout(answerTime));
      } on Object {
        await _drop();
      }
    }
    final session = await _connector.open(saved);
    if (_closed) {
      await session.close();
      throw const ComputerUnreachable();
    }
    _session = session;
    _tunnel = null;
    unawaited(
      session.done.then((_) {
        if (identical(_session, session) && !_closed) _losses.add(null);
      }),
    );
    return (session, await _launcher.find(session));
  }

  Future<int> _lead(SshSession session, Uri url) async {
    if (_tunnel case (final port, final local) when port == url.port) {
      return local;
    }
    final local = await session.forward(url.host, url.port);
    _tunnel = (url.port, local);
    return local;
  }

  Future<void> _drop() async {
    final session = _session;
    _session = null;
    _tunnel = null;
    // a dead connection may never say that it is closed
    if (session != null) unawaited(session.close());
  }

  /// Ends the session. The connection is of no use after it.
  Future<void> close() async {
    _closed = true;
    await _drop();
    await _losses.close();
  }
}
