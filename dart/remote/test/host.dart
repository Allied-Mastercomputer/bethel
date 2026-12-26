import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:allied_remote/allied_remote.dart';

/// A small host that speaks the protocol on a port of this machine.
final class FakeHost {
  FakeHost._(this._server, this.token) {
    _server.listen(_answer);
  }

  static Future<FakeHost> start({String token = 'one', int port = 0}) async =>
      FakeHost._(
        await HttpServer.bind(InternetAddress.loopbackIPv4, port),
        token,
      );

  final HttpServer _server;
  final String token;

  /// What each method answers: the outcome for its params.
  final Map<String, Object? Function(Object? params)> methods = {};

  /// The params of every call that was let in.
  final List<Object?> calls = [];

  /// The `host` header of every request.
  final List<String?> hosts = [];

  /// The frames the client sent, over every connection.
  final List<Map<String, Object?>> frames = [];

  final StreamController<Map<String, Object?>> _arrivals =
      StreamController.broadcast();
  final List<WebSocket> _sockets = [];

  int get port => _server.port;

  /// The connections made so far.
  int connections = 0;

  /// The answer to every upgrade, when it is not to be let in.
  int? refuse;

  RemoteAddress get address =>
      RemoteAddress(Uri.parse('http://127.0.0.1:$port'), token: token);

  /// The next frame of `type`.
  Future<Map<String, Object?>> next(String type) =>
      _arrivals.stream.firstWhere((frame) => frame['type'] == type);

  void send(Object? frame) => _sockets.last.add(jsonEncode(frame));

  void item(Object? stream, int seq, Object? value) =>
      send({'type': 'item', 'stream': stream, 'seq': seq, 'value': value});

  /// Ends the connections without ending the host.
  Future<void> cut() async {
    for (final socket in _sockets) {
      await socket.close();
    }
    _sockets.clear();
  }

  Future<void> stop() async {
    await cut();
    await _server.close(force: true);
  }

  Future<void> _answer(HttpRequest request) async {
    hosts.add(request.headers.value('host'));
    final response = request.response;
    final status = refuse;
    if (status != null ||
        request.headers.value('authorization') != 'Bearer $token') {
      response.statusCode = status ?? HttpStatus.unauthorized;
      await response.close();
      return;
    }
    if (request.uri.path == '/api/mux') {
      connections++;
      final socket = await WebSocketTransformer.upgrade(request);
      _sockets.add(socket);
      socket.listen((text) {
        final frame = jsonDecode(text as String) as Map<String, Object?>;
        frames.add(frame);
        _arrivals.add(frame);
      });
      return;
    }
    final body =
        jsonDecode(await utf8.decodeStream(request)) as Map<String, Object?>;
    calls.add(body['args']);
    final method = request.uri.path.substring('/api/'.length);
    response.headers.contentType = ContentType.json;
    response.write(
      jsonEncode({
        'rpc_id': body['rpc_id'],
        'result':
            methods[method]?.call(body['args']) ??
            {
              'error': {'code': 'method/unknown', 'message': 'no $method'},
            },
      }),
    );
    await response.close();
  }
}
