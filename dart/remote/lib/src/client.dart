import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:web_socket_channel/io.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import 'address.dart';
import 'codec.dart';
import 'exception.dart';
import 'remote.dart';
import 'request_id.dart';
import 'status.dart';

/// Opens the connection of the streams at [url] with [headers].
typedef SocketConnector = WebSocketChannel Function(
  Uri url,
  Map<String, String> headers,
);

/// Asks where the host is.
typedef AddressFinder = Future<RemoteAddress> Function();

WebSocketChannel _connect(Uri url, Map<String, String> headers) =>
    IOWebSocketChannel.connect(
      url,
      headers: headers,
      // tells a connection that died without a word
      pingInterval: const Duration(seconds: 20),
      connectTimeout: const Duration(seconds: 10),
    );

/// A host reached over HTTP, with one WebSocket for all streams.
///
/// The connection is made when the first stream is followed, and closed after
/// the last one. While it is lost it is tried again, with a longer wait each
/// time; [reconnectNow] tries at once, for an app that comes back to the front
/// or finds a network.
final class RemoteClient implements Remote {
  /// A client of the host that [findAddress] finds.
  ///
  /// The address is asked for at the first call, before every new connection,
  /// and once more when the host refuses the token, since a host that was
  /// started again has another one.
  ///
  /// A call that takes longer than [timeout] fails. [firstWait] is the wait
  /// after a lost connection; it doubles up to [longestWait].
  RemoteClient(
    this._findAddress, {
    http.Client? httpClient,
    SocketConnector connect = _connect,
    this.timeout = const Duration(seconds: 30),
    this.firstWait = const Duration(seconds: 1),
    this.longestWait = const Duration(seconds: 30),
  }) : _http = httpClient ?? http.Client(),
       _connectSocket = connect;

  final AddressFinder _findAddress;
  final http.Client _http;
  final SocketConnector _connectSocket;

  /// How long a call may take.
  final Duration timeout;

  /// How long to wait after a connection is lost.
  final Duration firstWait;

  /// The longest wait between two tries.
  final Duration longestWait;

  final StreamController<RemoteStatus> _statuses = StreamController.broadcast();
  final Map<int, _Followed<Object?>> _streams = {};
  Future<RemoteAddress>? _address;
  WebSocketChannel? _socket;
  Timer? _retry;
  int _tries = 0;
  int _lastId = 0;

  /// Grows with every connection, so that an old one is not listened to.
  int _connection = 0;
  RemoteStatus _status = const RemoteIdle();

  /// The state of the connection now.
  RemoteStatus get status => _status;

  /// Every later state of the connection.
  Stream<RemoteStatus> get statuses => _statuses.stream;

  bool get _closed => _status is RemoteClosed;

  void _tell(RemoteStatus status) {
    if (_closed) return;
    _status = status;
    _statuses.add(status);
  }

  @override
  Future<T> call<T>(String method, Object? params, FromJson<T> read) async {
    if (_closed) throw StateError('the client is closed');
    final id = newRequestId();
    final body = jsonEncode({'rpc_id': id, 'args': params});
    var response = await _post(method, body);
    if (response.statusCode == 401) {
      // the host did not run the call, so it can be sent again
      _address = null;
      response = await _post(method, body);
    }
    if (response.statusCode != 200) {
      throw ApiException(
        ApiException.transportFailed,
        '$method: the host answered HTTP ${response.statusCode}',
      );
    }
    try {
      final reply = readFields(jsonDecode(utf8.decode(response.bodyBytes)));
      if (reply.read('rpc_id', readText) != id) {
        throw WireFormatException('expected the reply to $id', method);
      }
      switch (readVariant(reply.read('result', readAny))) {
        case ('ok', final result):
          final value = under('result', result, read);
          return value;
        case (_, final error):
          throw ApiException.fromJson(error);
      }
    } on FormatException catch (e) {
      throw ApiException(
        ApiException.transportFailed,
        '$method: the reply cannot be read',
        cause: e,
      );
    }
  }

  Future<http.Response> _post(String method, String body) async {
    try {
      final address = await (_address ??= _findAddress());
      return await _http
          .post(
            address.url.resolve('/api/$method'),
            headers: {
              ...address.headers,
              'content-type': 'application/json; charset=utf-8',
            },
            body: body,
          )
          .timeout(timeout);
    } on Exception catch (e) {
      _address = null;
      throw ApiException(
        ApiException.transportFailed,
        '$method: the host cannot be reached',
        cause: e,
      );
    }
  }

  @override
  Stream<T> follow<T>(String stream, Object? params, FromJson<T> read) {
    late final _Followed<T> followed;
    final items = StreamController<T>(
      onListen: () => _start(followed),
      onCancel: () => _stop(followed),
    );
    followed = _Followed(stream, params, read, items);
    return items.stream;
  }

  void _start(_Followed<Object?> followed) {
    if (_closed) {
      followed.fail(StateError('the client is closed'));
      return;
    }
    _open(followed);
    if (_socket == null && _retry == null && _streams.length == 1) {
      unawaited(_reach());
    }
  }

  void _open(_Followed<Object?> followed) {
    final id = ++_lastId;
    _streams[id] = followed;
    followed.last = 0;
    if (_status is RemoteOpen) _sendOpen(id, followed);
  }

  void _sendOpen(int id, _Followed<Object?> followed) => _send({
    'type': 'open',
    'stream': id,
    'method': followed.method,
    'params': followed.params,
  });

  void _stop(_Followed<Object?> followed) {
    _streams.removeWhere((id, known) {
      final it = identical(known, followed);
      if (it && _status is RemoteOpen) _send({'type': 'cancel', 'stream': id});
      return it;
    });
    if (_streams.isEmpty && !_closed) {
      _drop();
      _tell(const RemoteIdle());
    }
  }

  void _send(Map<String, Object?> frame) =>
      _socket?.sink.add(jsonEncode(frame));

  /// Ends the connection and any wait for the next one.
  void _drop() {
    _connection++;
    _retry?.cancel();
    _retry = null;
    _tries = 0;
    final socket = _socket;
    _socket = null;
    if (socket != null) unawaited(socket.sink.close());
  }

  /// Makes a connection, and opens every stream on it.
  Future<void> _reach() async {
    final connection = ++_connection;
    _tell(const RemoteConnecting());
    try {
      final address = await (_address = _findAddress());
      if (connection != _connection) return;
      final url = address.url.resolve('/api/mux');
      final socket = _connectSocket(
        url.replace(scheme: url.scheme == 'https' ? 'wss' : 'ws'),
        address.headers,
      );
      _socket = socket;
      await socket.ready;
      if (connection != _connection) return;
      _tries = 0;
      _tell(const RemoteOpen());
      for (final MapEntry(key: id, value: followed) in _streams.entries) {
        followed.last = 0;
        _sendOpen(id, followed);
      }
      socket.stream.listen(
        (frame) {
          if (connection == _connection) _receive(frame);
        },
        onError: (Object e) => _lost(connection, e),
        onDone: () => _lost(connection, null),
        cancelOnError: true,
      );
    } on Exception catch (e) {
      _lost(connection, e is WebSocketChannelException ? e.inner ?? e : e);
    }
  }

  void _lost(int connection, Object? cause) {
    if (connection != _connection || _closed) return;
    _connection++;
    _socket = null;
    _address = null;
    final wait = firstWait * (1 << _tries.clamp(0, 16));
    final delay = wait < longestWait ? wait : longestWait;
    _tries++;
    _tell(RemoteWaiting(delay, cause: cause));
    _retry = Timer(delay, () {
      _retry = null;
      unawaited(_reach());
    });
  }

  void _receive(Object? text) {
    final int id;
    final Fields frame;
    try {
      frame = readFields(jsonDecode(readText(text)));
      id = frame.read('stream', readInt);
    } on FormatException {
      // no frame of this protocol
      return;
    }
    final followed = _streams[id];
    if (followed == null) return;
    try {
      switch (frame.read('type', readText)) {
        case 'item':
          final seq = frame.read('seq', readInt);
          if (seq == followed.last + 1) {
            followed.last = seq;
            followed.add(frame);
          } else if (seq > followed.last) {
            // some were missed: a new snapshot has them
            _streams.remove(id);
            _send({'type': 'cancel', 'stream': id});
            _open(followed);
          }
        case 'end':
          followed.end();
        case 'error':
          followed.fail(frame.read('error', ApiException.fromJson));
      }
    } on FormatException catch (e) {
      followed.fail(
        ApiException(
          ApiException.transportFailed,
          '${followed.method}: an item cannot be read',
          cause: e,
        ),
      );
    }
  }

  /// Forgets where the host was, and tries the connection again now when
  /// streams are followed: one that waits for its next try, and one that seems
  /// open and may be dead.
  void reconnectNow() {
    if (_closed) return;
    _address = null;
    if (_streams.isEmpty) return;
    _drop();
    unawaited(_reach());
  }

  /// Ends every stream and the connection. The client is of no use after it.
  Future<void> close() async {
    if (_closed) return;
    _drop();
    _tell(const RemoteClosed());
    for (final followed in _streams.values.toList()) {
      followed.end();
    }
    _streams.clear();
    _http.close();
    await _statuses.close();
  }
}

/// A stream someone listens to.
final class _Followed<T> {
  _Followed(this.method, this.params, this._read, this._items);

  final String method;
  final Object? params;
  final FromJson<T> _read;
  final StreamController<T> _items;

  /// The number of the last item; 0 before the first.
  int last = 0;

  void add(Fields frame) => _items.add(frame.read('value', _read));

  void end() => unawaited(_items.close());

  void fail(Object error) {
    _items.addError(error);
    end();
  }
}
