import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_ui/allied_ui.dart' show FilterChip;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/stage.dart';

void main() {
  late FakeChats chats;
  SessionId? opened;

  setUp(() {
    opened = null;
    chats = FakeChats()
      ..rows = [
        fakeChat('a', title: 'A very long name of a chat that does not fit'),
        fakeChat('b', title: 'Plan', waiting: Waiting.approval),
        fakeChat('c', title: 'Pace', state: SessionState.running),
        fakeChat('d', title: 'Names', unread: true),
        fakeChat('e', title: 'Old', archived: true),
      ];
  });

  Future<void> show(
    WidgetTester tester, {
    String language = 'en',
    double textScale = 1,
    double width = 390,
  }) async {
    tester.view
      ..physicalSize = Size(width, 844)
      ..devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final list = ChatListViewModel(chats, now: () => DateTime(2026, 1, 9));
    addTearDown(list.dispose);
    await tester.pumpWidget(
      Stage(
        language: language,
        textScale: textScale,
        child: ChatListScreen(
          list: list,
          onOpen: (id) => opened = id,
          onNew: () {},
        ),
      ),
    );
    // a running chat turns its icon for ever, so nothing settles
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
  }

  testWidgets('each chat says what it does, and opens', (tester) async {
    await show(tester);
    expect(find.text('Needs your OK'), findsOneWidget);
    expect(find.text('New answer'), findsOneWidget);
    await tester.tap(find.text('Plan'));
    expect(opened, const SessionId('b'));
  });

  testWidgets('a list without chats says so', (tester) async {
    chats.rows = [];
    await show(tester);
    expect(find.text('No chats yet'), findsOneWidget);
  });

  testWidgets('a list that cannot be read can be read again', (tester) async {
    chats.broken = true;
    await show(tester);
    expect(find.text('The chats cannot be read'), findsOneWidget);
    chats.broken = false;
    await tester.tap(find.text('Try again'));
    await tester.pump();
    await tester.pump();
    expect(find.text('Plan'), findsOneWidget);
  });

  testWidgets('a chat is removed only after a yes', (tester) async {
    chats.rows = [fakeChat('a', title: 'Plan')];
    await show(tester);
    await tester.drag(find.text('Plan'), const Offset(-300, 0));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Keep it'));
    await tester.pumpAndSettle();
    expect(chats.asked, isNot(contains('delete a')));
  });

  testWidgets('a chat is archived by a swipe and taken back', (tester) async {
    chats.rows = [fakeChat('a', title: 'Plan')];
    await show(tester);
    await tester.drag(find.text('Plan'), const Offset(-300, 0));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Archive'));
    await tester.pumpAndSettle();
    expect(find.text('Plan'), findsNothing);
    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(find.text('Plan'), findsOneWidget);
    expect(
      chats.asked,
      containsAllInOrder(['archive a true', 'archive a false']),
    );
  });

  testWidgets('a chat that works cannot be archived', (tester) async {
    chats.rows = [fakeChat('c', title: 'Pace', state: SessionState.running)];
    await show(tester);
    expect(find.text('Archive', skipOffstage: false), findsNothing);
    expect(find.text('Delete', skipOffstage: false), findsOneWidget);
  });

  testWidgets('the archived chats say what they keep', (tester) async {
    await show(tester);
    const note =
        'An archived chat keeps everything. Writing in it brings it back.';
    expect(find.text(note), findsNothing);
    await tester.tap(find.text('Archived'));
    await tester.pumpAndSettle();
    expect(find.text('Old'), findsOneWidget);
    expect(find.text(note), findsOneWidget);
    final chips = tester.widgetList<FilterChip>(find.byType(FilterChip));
    expect(chips.first.label, 'Archived');
  });

  testWidgets('without archived chats the list says so', (tester) async {
    chats.rows = [fakeChat('a', title: 'Plan')];
    await show(tester);
    await tester.tap(find.text('Archived'));
    await tester.pumpAndSettle();
    expect(find.text('No archived chats'), findsOneWidget);
  });

  for (final (language, textScale, width) in [
    ('en', 1.0, 360.0),
    ('vi', 1.0, 360.0),
    ('en', 2.0, 390.0),
    ('vi', 2.0, 390.0),
  ]) {
    testWidgets('it fits in $language at $textScale', (tester) async {
      await show(
        tester,
        language: language,
        textScale: textScale,
        width: width,
      );
      expect(tester.takeException(), isNull);
      await tester.tap(find.byType(FilterChip).last);
      await tester.pump();
      await tester.pump();
      expect(tester.takeException(), isNull);
    });
  }
}
