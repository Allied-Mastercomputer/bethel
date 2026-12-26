import 'dart:async';

import 'package:allied_remote/allied_remote.dart';
import 'package:allied_remote/codec.dart';
import 'package:test/test.dart';

import 'host.dart';

void main() {
  late FakeHost host;
  late RemoteClient client;
  var asked = 0;

  RemoteClient clientOf(RemoteAddress Function() address) => RemoteClient(
    () async {
      asked++;
      return address();
    },
    firstWait: const Duration(milliseconds: 20),
    longestWait: const Duration(milliseconds: 80),
    timeout: const Duration(seconds: 5),
  );

  setUp(() async {
    asked = 0;
    host = await FakeHost.start();
    client = clientOf(() => host.address);
  });

  tearDown(() async {
    await client.close();
    await host.stop();
  });

  group('a call', () {
    test('sends its params and reads its result', () async {
      host.methods['note/get'] = (params) => {
        'ok': {'text': 'Đêm', 'of': params},
      };
      final read = await client.call('note/get', {'id': 3}, mapOf(readAny));
      expect(read, {
        'text': 'Đêm',
        'of': {'id': 3},
      });
      await client.call('note/get', null, readAny);
      expect(asked, 1, reason: 'a known address is kept');
    });

    test('throws the error of the method, with its details', () async {
      host.methods['run/cancel'] = (_) => {
        'error': {
          'code': 'run/over',
          'message': 'it ended',
          'details': {'at': 1},
        },
      };
      await expectLater(
        client.call('run/cancel', null, readAny),
        throwsA(
          isA<ApiException>()
              .having((e) => e.code, 'code', 'run/over')
              .having((e) => e.message, 'message', 'it ended')
              .having((e) => e.details, 'details', {'at': 1})
              .having((e) => e.isTransport, 'isTransport', isFalse),
        ),
      );
    });

    test('names the host itself when it goes through a tunnel', () async {
      host.methods['a/b'] = (_) => {'ok': null};
      final through = clientOf(
        () => RemoteAddress(
          host.address.url,
          token: host.token,
          host: '127.0.0.1:7000',
        ),
      );
      addTearDown(through.close);
      await through.call('a/b', null, readAny);
      expect(host.hosts, ['127.0.0.1:7000']);
    });

    test('asks for the address again when the token is refused', () async {
      host.methods['a/b'] = (_) => {'ok': 1};
      var token = 'old';
      final late = clientOf(() {
        final address = RemoteAddress(host.address.url, token: token);
        token = host.token;
        return address;
      });
      addTearDown(late.close);
      expect(await late.call('a/b', null, readInt), 1);
      expect(asked, 2);
      expect(host.calls, hasLength(1), reason: 'the command ran once');
    });

    test('fails as transport when the host is gone or strange', () async {
      final transport = throwsA(
        isA<ApiException>().having((e) => e.isTransport, 'isTransport', isTrue),
      );
      host.methods['a/b'] = (_) => {'ok': 'no number'};
      await expectLater(client.call('a/b', null, readInt), transport);
      await host.stop();
      await expectLater(client.call('a/b', null, readInt), transport);
      host = await FakeHost.start(token: 'two');
      host.methods['a/b'] = (_) => {'ok': 2};
      expect(await client.call('a/b', null, readInt), 2);
    });

    test('after reconnectNow asks for the address anew', () async {
      host.methods['a/b'] = (_) => {'ok': 1};
      await client.call('a/b', null, readInt);
      client.reconnectNow();
      await client.call('a/b', null, readInt);
      expect(asked, 2);
    });
  });

  group('a stream', () {
    test('gives its items in order until it is left', () async {
      final items = <int>[];
      final open = host.next('open');
      final heard = client
          .follow('notes/follow', {'id': 3}, readInt)
          .listen(items.add);
      final frame = await open;
      expect(frame['method'], 'notes/follow');
      expect(frame['params'], {'id': 3});
      expect(client.status, isA<RemoteOpen>());
      host
        ..item(frame['stream'], 1, 10)
        ..item(frame['stream'], 2, 20);
      await pumpEventQueue(times: 50);
      await _until(() => items.length == 2);
      expect(items, [10, 20]);
      final cancel = host.next('cancel');
      await heard.cancel();
      expect(client.status, isA<RemoteIdle>());
      await cancel.timeout(const Duration(seconds: 2));
    });

    test('starts again from a snapshot after a gap', () async {
      final items = <int>[];
      final open = host.next('open');
      final heard = client.follow('a/b', null, readInt).listen(items.add);
      final first = (await open)['stream'];
      final again = host.next('open');
      host
        ..item(first, 1, 1)
        ..item(first, 3, 3);
      final second = (await again)['stream'];
      expect(second, isNot(first));
      host
        ..item(first, 4, 4)
        ..item(second, 1, 100);
      await _until(() => items.length == 2);
      expect(items, [1, 100]);
      await heard.cancel();
    });

    test('goes on over a new connection, with a new token', () async {
      final items = <int>[];
      final statuses = <RemoteStatus>[];
      client.statuses.listen(statuses.add);
      final open = host.next('open');
      final heard = client.follow('a/b', null, readInt).listen(items.add);
      host.item((await open)['stream'], 1, 1);
      await _until(() => items.isNotEmpty);
      final port = host.port;
      await host.stop();
      await _until(() => statuses.whereType<RemoteWaiting>().length > 1);
      host = await FakeHost.start(token: 'two', port: port);
      host.item((await host.next('open'))['stream'], 1, 2);
      await _until(() => items.length == 2);
      expect(items, [1, 2]);
      final waits = statuses.whereType<RemoteWaiting>().map((s) => s.delay);
      expect(waits.first, const Duration(milliseconds: 20));
      expect(waits.elementAt(1), const Duration(milliseconds: 40));
      expect(waits.last, lessThanOrEqualTo(client.longestWait));
      await heard.cancel();
    });

    test('says why it waits when it is not let in', () async {
      host.refuse = 401;
      final waiting = client.statuses.firstWhere((s) => s is RemoteWaiting);
      final heard = client.follow('a/b', null, readInt).listen(null);
      expect(((await waiting) as RemoteWaiting).cause, isNotNull);
      final open = host.next('open');
      host.refuse = null;
      client.reconnectNow();
      await open.timeout(const Duration(seconds: 2));
      await heard.cancel();
    });

    test('ends with the error of the host, and the others go on', () async {
      final frames = host.next('open');
      final failing = client.follow('a/b', null, readInt).toList();
      final first = (await frames)['stream'];
      final more = host.next('open');
      final items = <int>[];
      final heard = client.follow('a/c', null, readInt).listen(items.add);
      final second = (await more)['stream'];
      host
        ..send({
          'type': 'error',
          'stream': first,
          'error': {'code': 'request/invalid', 'message': 'no'},
        })
        ..item(second, 1, 7);
      await expectLater(failing, throwsA(isA<ApiException>()));
      await _until(() => items.isNotEmpty);
      expect(items, [7]);
      expect(host.connections, 1);
      await heard.cancel();
    });

    test('ends when the host ends it, or the client is closed', () async {
      final open = host.next('open');
      final ended = client.follow('a/b', null, readInt).toList();
      host.send({'type': 'end', 'stream': (await open)['stream']});
      expect(await ended, isEmpty);
      final later = host.next('open');
      final closed = client.follow('a/b', null, readInt).toList();
      await later;
      await client.close();
      expect(await closed, isEmpty);
      expect(client.status, isA<RemoteClosed>());
      expect(client.call('a/b', null, readInt), throwsStateError);
    });

    test('that nobody listens to makes no connection', () async {
      client.follow('a/b', null, readInt);
      await pumpEventQueue();
      expect(client.status, isA<RemoteIdle>());
      expect(host.connections, 0);
    });
  });

  test('an address keeps its token to itself', () {
    expect('${host.address}', isNot(contains(host.token)));
  });
}

/// Waits for [done], and fails after two seconds.
Future<void> _until(bool Function() done) async {
  final end = DateTime.now().add(const Duration(seconds: 2));
  while (!done()) {
    if (DateTime.now().isAfter(end)) fail('it did not happen');
    await Future<void>.delayed(const Duration(milliseconds: 5));
  }
}
