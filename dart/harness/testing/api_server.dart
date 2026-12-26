import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:allied_remote/allied_remote.dart';

/// A host on this machine that answers calls and plays streams as a test sets.
class ApiServer {
  new _(this._server);

  /// Starts one.
  static Future<ApiServer> start() async {
    final server = ApiServer._(await HttpServer.bind('127.0.0.1', 0));
    server._server.listen(server._answer);
    return server;
  }

  final HttpServer _server;
  final List<WebSocket> _sockets = [];

  /// What each method gives.
  final Map<String, Object?> results = {};

  /// The items each stream begins with.
  final Map<String, List<Object?>> streams = {};

  /// The calls so far: the method and its arguments.
  final List<(String, Map<String, Object?>)> calls = [];

  /// A client of this host.
  RemoteClient client() => RemoteClient(
    () async => RemoteAddress(
      Uri.parse('http://127.0.0.1:${_server.port}'),
      token: 'token',
    ),
    firstWait: const Duration(milliseconds: 20),
  );

  /// Cuts every stream, as a lost network does.
  Future<void> cut() async {
    for (final socket in [..._sockets]) {
      await socket.close();
    }
    _sockets.clear();
  }

  Future<void> _answer(HttpRequest request) async {
    if (WebSocketTransformer.isUpgradeRequest(request)) {
      final socket = await WebSocketTransformer.upgrade(request);
      _sockets.add(socket);
      socket.listen((text) => _play(socket, jsonDecode(text as String) as Map));
      return;
    }
    final method = request.uri.path.replaceFirst('/api/', '');
    final asked = jsonDecode(await utf8.decodeStream(request)) as Map;
    calls.add((method, (asked['args'] as Map).cast()));
    request.response.write(
      jsonEncode({
        'rpc_id': asked['rpc_id'],
        'result': {
          'ok':
              results[method] ??
              {'request_id': (asked['args'] as Map)['request_id']},
        },
      }),
    );
    await request.response.close();
  }

  void _play(WebSocket socket, Map<Object?, Object?> frame) {
    if (frame['type'] != 'open') return;
    final items = streams[frame['method']] ?? const [];
    for (final (index, item) in items.indexed) {
      socket.add(
        jsonEncode({
          'type': 'item',
          'stream': frame['stream'],
          'seq': index + 1,
          'value': item,
        }),
      );
    }
  }

  /// Stops the host.
  Future<void> close() async {
    await cut();
    await _server.close(force: true);
  }
}
