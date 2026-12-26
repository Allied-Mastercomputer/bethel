import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late FakeChats chats;

  setUp(() => chats = FakeChats());

  Future<ChatListViewModel> listed() async {
    final list = ChatListViewModel(
      chats,
      now: () => DateTime(2026, 1, 2, 18),
      typing: const Duration(milliseconds: 1),
    );
    addTearDown(list.dispose);
    await pumpEventQueue();
    return list;
  }

  Iterable<String> ids(List<SessionRow> rows) =>
      rows.map((row) => row.info.id.value);

  test('chats that wait come first, then today, then the rest', () async {
    chats.rows = [
      fakeChat('today', updated: '2026-01-02T12:00:00'),
      fakeChat('old', updated: '2025-12-30T12:00:00'),
      fakeChat(
        'asks',
        waiting: Waiting.question,
        updated: '2025-12-01T12:00:00',
      ),
    ];
    final sections = (await listed()).sections;
    expect(ids(sections.waiting), ['asks']);
    expect(ids(sections.today), ['today']);
    expect(ids(sections.earlier), ['old']);
  });

  test('two filters leave what passes both', () async {
    chats.rows = [
      fakeChat('a', pinned: true),
      fakeChat('b', pinned: true, state: SessionState.running),
      fakeChat('c', state: SessionState.running),
    ];
    final list = await listed()
      ..filter(ChatFilter.pinned, on: true)
      ..filter(ChatFilter.running, on: true);
    expect(ids(list.sections.today), ['b']);
  });

  test('the forks are found', () async {
    const origin = SessionOrigin(at: Seq(3), session: SessionId('a'));
    chats.rows = [fakeChat('a'), fakeChat('b', forked: origin)];
    final list = await listed()
      ..filter(ChatFilter.forked, on: true);
    expect(ids(list.sections.today), ['b']);
  });

  test('a chat is archived, taken back at once, and found again', () async {
    chats.rows = [fakeChat('a'), fakeChat('b')];
    final list = await listed();
    await list.archive(chats.rows.first);
    expect(ids(list.sections.today), ['b']);
    await list.undoArchive();
    expect(list.putAway, isNull);
    expect(ids(list.sections.today), ['a', 'b']);
    await list.archive(chats.rows.first);
    list.showArchived(on: true);
    expect(list.loading, isTrue);
    await pumpEventQueue();
    expect(ids(list.sections.today), ['a']);
    await list.archive(chats.rows.first);
    expect(list.putAway, isNull);
    expect(list.sections.isEmpty, isTrue);
  });

  test('a search asks the host once, after the last letter', () async {
    chats.rows = [fakeChat('a', title: 'pace'), fakeChat('b', title: 'names')];
    final list = await listed()
      ..search('p')
      ..search('pa');
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(chats.asked, ['list', 'list pa']);
    expect(ids(list.sections.today), ['a']);
  });

  test('the next page is added to the first', () async {
    chats
      ..rows = [fakeChat('a')]
      ..later = [fakeChat('b')];
    final list = await listed();
    expect(list.hasMore, isTrue);
    await list.more();
    expect(ids(list.sections.today), ['a', 'b']);
    expect(list.hasMore, isFalse);
  });

  test('a change on the host is read by itself', () async {
    final list = await listed();
    chats
      ..rows = [fakeChat('a')]
      ..changed.add(null);
    await pumpEventQueue();
    expect(ids(list.sections.today), ['a']);
  });

  test('chats that were read stay when the host goes away', () async {
    chats.rows = [fakeChat('a')];
    final list = await listed();
    chats.broken = true;
    await list.load();
    expect(list.failed, isTrue);
    expect(ids(list.sections.today), ['a']);
  });

  test('an act that fails is told until it is read', () async {
    chats.rows = [fakeChat('a')];
    final list = await listed();
    chats.broken = true;
    await list.pin(chats.rows.single);
    expect(list.refused, isTrue);
    list.forgive();
    expect(list.refused, isFalse);
  });
}
