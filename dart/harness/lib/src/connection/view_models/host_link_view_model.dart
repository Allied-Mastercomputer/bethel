import 'dart:async';

import 'package:allied_harness/src/connection/data/host_connection.dart';
import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/host_info.dart';
import 'package:allied_harness/src/connection/domain/link_state.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:allied_remote/codec.dart';
import 'package:flutter/foundation.dart';

/// Keeps the phone connected to the host of one computer.
class HostLinkViewModel extends ChangeNotifier {
  /// The link over [_connection]. A lost connection is made again up to [tries]
  /// times, with a wait that starts at [firstWait] and doubles.
  new(
    this._connection, {
    this.tries = 5,
    this.firstWait = const Duration(seconds: 1),
  }) {
    _losses = _connection.losses.listen((_) => _lost());
  }

  final HostConnection _connection;

  /// How often a lost connection is tried again before the person is told.
  final int tries;

  /// The wait before the second try.
  final Duration firstWait;

  /// The host's API.
  late final RemoteClient client = RemoteClient(_connection.findAddress);

  late final StreamSubscription<void> _losses;
  LinkState _state = const LinkConnecting();
  Timer? _next;
  bool _disposed = false;

  /// Grows with every try, so that an old one is not listened to.
  int _run = 0;

  /// How the link stands.
  LinkState get state => _state;

  /// The computer's name.
  String get computer => _connection.saved.computer.name;

  /// Connects, as the first time.
  Future<void> connect() =>
      _try(const LinkConnecting(), _connection.findAddress);

  /// Starts the host on the computer and connects.
  Future<void> startHost() =>
      _try(const LinkConnecting(), _connection.startHost);

  /// Looks after the link when the app comes back to the front.
  Future<void> resume() async {
    if (_state case LinkOpen() || LinkReconnecting()) {
      await _again(1);
      client.reconnectNow();
    } else if (_state case LinkFailed(failure: ComputerUnreachable())) {
      await connect();
    }
  }

  void _lost() {
    if (_state is LinkOpen) unawaited(_again(1));
  }

  Future<void> _again(int number) => _try(
    // a link that still stands is checked without a word
    _state is LinkOpen && number == 1 ? _state : LinkReconnecting(number),
    _connection.findAddress,
    number: number,
  );

  Future<void> _try(
    LinkState during,
    Future<RemoteAddress> Function() find, {
    int? number,
  }) async {
    _next?.cancel();
    final run = ++_run;
    _tell(during);
    try {
      final host = await _hello(await find());
      if (run == _run) _tell(LinkOpen(host));
    } on ConnectionFailure catch (failure) {
      if (run == _run) _failed(failure, number);
    }
  }

  /// Asks the host at [address] who it is, over a client of its own: [client]
  /// may still know the address of a tunnel that is gone.
  Future<HostInfo> _hello(RemoteAddress address) async {
    final once = RemoteClient(() async => address);
    try {
      return await once.call(
        'harness/system/hello',
        const <String, Object?>{},
        (json) {
          final reply = readFields(json);
          return HostInfo(
            app: reply.read('app', readText),
            version: reply.read('version', readText),
          );
        },
      );
    } on ApiException catch (e) {
      throw ComputerUnreachable(e);
    } finally {
      await once.close();
    }
  }

  void _failed(ConnectionFailure failure, int? number) {
    if (failure is! ComputerUnreachable || number == null || number >= tries) {
      return _tell(LinkFailed(failure));
    }
    _tell(LinkReconnecting(number + 1));
    _next = Timer(
      firstWait * (1 << (number - 1)),
      () => unawaited(_again(number + 1)),
    );
  }

  void _tell(LinkState state) {
    if (_disposed) return;
    _state = state;
    notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _run++;
    _next?.cancel();
    unawaited(_losses.cancel());
    unawaited(client.close());
    unawaited(_connection.close());
    super.dispose();
  }
}
