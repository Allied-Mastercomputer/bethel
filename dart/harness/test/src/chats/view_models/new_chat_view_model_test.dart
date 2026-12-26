import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/src/chats/domain/first_title.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('the first message opens the chat, once', () async {
    final chats = FakeChats();
    final start = NewChatViewModel(chats: chats, drafts: ChatDrafts());
    addTearDown(start.dispose);
    await Future.wait([start.start('go\non'), start.start('go\non')]);
    expect(chats.asked, ['choices new', 'open go', 'prompt new steer go\non']);
  });

  test('what is picked goes with the first message', () async {
    final chats = FakeChats();
    final start = NewChatViewModel(
      chats: chats,
      drafts: ChatDrafts(),
      workspace: const WorkspaceId('book'),
    );
    addTearDown(start.dispose);
    await pumpEventQueue();
    expect(start.choices, isNotNull);
    start.configure(const SessionSettings(mode: Mode.plan));
    await start.start('go');
    expect(chats.asked, contains('choices new book'));
    expect(chats.asked, contains('open go book null null plan'));
  });

  test('a chat that cannot be opened is told', () async {
    final start = NewChatViewModel(
      chats: FakeChats()..broken = true,
      drafts: ChatDrafts(),
    );
    addTearDown(start.dispose);
    expect(await start.start('go'), isNull);
    expect(start.refused, isTrue);
  });

  test('a long first message is cut at a word', () {
    final title = firstTitle('word ' * 30);
    expect(title, endsWith('word…'));
    expect(title.length, lessThanOrEqualTo(60));
  });
}
