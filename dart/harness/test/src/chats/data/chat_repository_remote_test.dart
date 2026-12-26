import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:allied_harness/src/chats/data/chat_repository_remote.dart';
import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/api_server.dart';

/// The items of the contract's own example of a running chat.
List<Object?> _live() {
  final file = File('../../web/harness/fixtures/harness/session/follow.json');
  final scripts = (jsonDecode(file.readAsStringSync()) as Map)['scripts'];
  final live = (scripts as List).cast<Map<String, Object?>>().firstWhere(
    (script) => script['name'] == 'live',
  );
  return [for (final item in live['items']! as List) (item as Map)['value']];
}

void main() {
  late ApiServer server;
  late ChatRepositoryRemote chats;
  const id = SessionId('s1');

  setUp(() async {
    server = await ApiServer.start();
    final client = server.client();
    chats = ChatRepositoryRemote(client);
    addTearDown(() async {
      await client.close();
      await server.close();
    });
  });

  test('only what touches a chat counts as a change', () async {
    server.streams['harness/changes/follow'] = [
      for (final (mark, change) in [
        ('1', {'type': 'ready'}),
        ('2', {'type': 'settings'}),
        ('3', {'type': 'session_gone', 'session': 's2'}),
      ])
        {'mark': mark, 'change': change},
    ];
    var told = 0;
    final listening = chats.changes.listen((_) => told++);
    await Future<void>.delayed(const Duration(milliseconds: 200));
    await listening.cancel();
    expect(told, 1);
  });

  test('a running chat is followed to where it waits', () async {
    final items = _live();
    server.streams['harness/session/follow'] = items;
    final chat = await chats.follow(id).elementAt(items.length - 1);
    expect(chat.queue, hasLength(1));
    expect(chat.transcript.state, SessionState.waiting);
    expect(
      [
        for (final turn in chat.transcript.turns)
          for (final part in turn.parts) part.runtimeType,
      ],
      [
        ThinkingPart,
        ToolPart,
        NoticePart,
        NoticePart,
        CompactedPart,
        TextPart,
        DiffPart,
        QuestionPart,
        ApprovalPart,
      ],
    );
  });

  test('after a lost connection the chat begins anew, not twice', () async {
    server.streams['harness/session/follow'] = _live().take(1).toList();
    final seen = <Conversation>[];
    final again = Completer<void>();
    final following = chats.follow(id).listen((chat) {
      seen.add(chat);
      if (seen.length == 2) again.complete();
    });
    addTearDown(following.cancel);
    while (seen.isEmpty) {
      await Future<void>.delayed(const Duration(milliseconds: 5));
    }
    await server.cut();
    await again.future;
    expect(
      seen.last.transcript.turns.length,
      seen.first.transcript.turns.length,
    );
  });

  test('leaving a chat ends its stream at once', () async {
    server.streams['harness/session/follow'] = _live().take(1).toList();
    final shown = Completer<void>();
    final following = chats.follow(id).listen((_) => shown.complete());
    await shown.future;
    await following.cancel().timeout(const Duration(seconds: 1));
  });

  test('a prompt carries the name of its sending', () async {
    await chats.prompt(
      id,
      'go',
      when: Delivery.steer,
      request: const RequestId('r1'),
    );
    final (method, args) = server.calls.single;
    expect(method, 'harness/session/prompt');
    expect(args, {
      'session': 's1',
      'text': 'go',
      'when': 'steer',
      'request_id': 'r1',
      'attachments': <Object?>[],
    });
  });

  test('a new chat is asked for with its settings and its workspace', () async {
    server.results['harness/session/choices'] = const SessionChoices(
      defaults: SessionSettings(model: 'writer'),
      efforts: [],
      models: [],
      modes: [],
    ).toJson();
    const book = WorkspaceId('book');
    final choices = await chats.choicesForNew(workspace: book);
    expect(choices.defaults.model, 'writer');
    expect(server.calls.last.$2, {'workspace': 'book'});
    await expectLater(
      chats.open(
        'go',
        workspace: book,
        settings: const SessionSettings(mode: Mode.plan),
      ),
      throwsA(isA<ApiException>()),
    );
    final (method, args) = server.calls.last;
    expect(method, 'harness/session/open');
    expect(args, containsPair('workspace', 'book'));
    expect(jsonEncode(args), contains('"mode":"plan"'));
  });

  test('a failed call throws what the host said', () async {
    server.results['harness/session/usage'] = 'no usage';
    await expectLater(chats.usage(id), throwsA(isA<ApiException>()));
  });
}
