import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/stage.dart';
import '../../../../testing/talk.dart';

const _running = SessionEventState(state: SessionState.running);

void main() {
  late FakeChats chats;
  late Talk talk;
  late ChatViewModel chat;
  late List<String> opened;
  late int left;

  setUp(() {
    opened = [];
    left = 0;
    chats = FakeChats();
    talk = Talk(chats);
    chat = ChatViewModel(
      const SessionId('s'),
      chats: chats,
      drafts: ChatDrafts(),
    );
  });

  // the work of an agent moves for ever, so nothing settles
  Future<void> rest(WidgetTester tester) async {
    for (var frame = 0; frame < 6; frame++) {
      await tester.pump(const Duration(milliseconds: 200));
    }
  }

  Future<void> show(
    WidgetTester tester,
    List<SessionEvent> events, {
    List<String> queue = const [],
    String language = 'en',
    double textScale = 1,
  }) async {
    tester.view
      ..physicalSize = const Size(390, 844)
      ..devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    addTearDown(chat.dispose);
    await tester.pumpWidget(
      Stage(
        language: language,
        textScale: textScale,
        child: ChatScreen(
          chat: chat,
          config: ChatsConfig(
            placeholder: 'Write',
            openLink: (address) async {
              opened.add(address);
              return address.startsWith('https:');
            },
            unitPage: (_, unit) => unit.kind == 'section'
                ? () => opened.add('${unit.workspace?.value} ${unit.key}')
                : null,
          ),
          detailsOf: (row) => ChatDetailsViewModel(row, chats: chats),
          onBack: () => left++,
          onOpen: (_) {},
        ),
      ),
    );
    talk.tell(events, queue: queue);
    await rest(tester);
  }

  /// Turns whose texts fill more than a screen.
  List<SessionEvent> long(int turns) => [
    for (var turn = 1; turn <= turns; turn++) ...[
      SessionEventPrompt(text: 'ask $turn'),
      SessionEventText(text: 'answer $turn\n\n' * 5),
      const SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ],
  ];

  ScrollPosition scroll(WidgetTester tester) => tester
      .state<ScrollableState>(
        find
            .descendant(
              of: find.byType(CustomScrollView),
              matching: find.byType(Scrollable),
            )
            .first,
      )
      .position;

  testWidgets('a long chat opens at its end and builds what is seen', (
    tester,
  ) async {
    await show(tester, long(200));
    expect(find.text('ask 200'), findsOneWidget);
    expect(scroll(tester).extentAfter, 0);
    expect(find.text('ask 100', skipOffstage: false), findsNothing);
  });

  testWidgets('the end is followed while the answer grows', (tester) async {
    await show(tester, [...long(5), const SessionEventPrompt(text: 'more')]);
    for (var piece = 0; piece < 5; piece++) {
      talk.tell([_running, SessionEventText(text: 'a piece\n\n' * 10)]);
      await rest(tester);
      expect(scroll(tester).extentAfter, 0);
    }
  });

  testWidgets('reading further up is not disturbed', (tester) async {
    await show(tester, long(20));
    await tester.drag(find.byType(CustomScrollView), const Offset(0, 900));
    await rest(tester);
    final before = scroll(tester).pixels;
    talk.tell(long(3));
    await rest(tester);
    expect(scroll(tester).pixels, before);
    await tester.tap(find.bySemanticsLabel('Go to the end'));
    await rest(tester);
    expect(scroll(tester).extentAfter, 0);
  });

  testWidgets('an approval takes the place of the composer', (tester) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventToolCall(call: CallId(1), name: 'write', detail: 'a.md'),
      SessionEventApproval(
        call: CallId(1),
        name: 'write',
        detail: 'a.md',
        always: true,
      ),
      SessionEventState(state: SessionState.waiting),
    ]);
    expect(find.byType(Composer), findsNothing);
    await tester.tap(find.text('Allow for this chat'));
    await rest(tester);
    expect(chats.asked, contains('approve s 1 true always'));
  });

  testWidgets('a tool the host asks about each time is allowed once only', (
    tester,
  ) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventToolCall(call: CallId(1), name: 'write', detail: 'a.md'),
      SessionEventApproval(call: CallId(1), name: 'write', detail: 'a.md'),
      SessionEventState(state: SessionState.waiting),
    ]);
    expect(find.text('Allow for this chat'), findsNothing);
    await tester.tap(find.text('Allow once'));
    await rest(tester);
    expect(chats.asked, contains('approve s 1 true once'));
  });

  testWidgets('the mark of a shortened chat opens the summary under it', (
    tester,
  ) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventCompacted(
        reason: CompactReason.auto,
        summary: 'They seek the **lamp**.',
      ),
      SessionEventText(text: 'On we go.'),
      SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ]);
    final summary = find.textContaining(
      'They seek the lamp',
      findRichText: true,
    );
    expect(summary, findsNothing);
    await tester.tap(find.text('Earlier messages shortened'));
    await rest(tester);
    expect(summary, findsOneWidget);
    expect(find.textContaining('grown too long'), findsOneWidget);
    await tester.tap(find.text('Earlier messages shortened'));
    await rest(tester);
    expect(summary, findsNothing);
  });

  testWidgets('a chat the person shortened does not say it was too long', (
    tester,
  ) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventCompacted(reason: CompactReason.manual, summary: 'So far.'),
      SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ]);
    await tester.tap(find.text('Earlier messages shortened'));
    await rest(tester);
    expect(find.textContaining('From here on'), findsOneWidget);
    expect(find.textContaining('grown too long'), findsNothing);
  });

  testWidgets('a link to a unit opens its page, or is plain text', (
    tester,
  ) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventText(
        text:
            'See [the third](unit:section/3?workspace=book) '
            'and [a note](unit:note/x?workspace=book).',
      ),
      SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ]);
    await tester.tapOnText(find.textRange.ofSubstring('the third'));
    await rest(tester);
    await tester.tapOnText(find.textRange.ofSubstring('a note'));
    await rest(tester);
    expect(opened, ['book 3']);
    expect(find.text('This link does not open on the phone.'), findsNothing);
  });

  testWidgets('a request that is put off can be taken up', (tester) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventQuestion(
        id: QuestionId(4),
        text: 'Who holds the lamp?',
        options: ['The keeper', 'The child'],
      ),
      SessionEventState(state: SessionState.waiting),
    ]);
    await tester.tap(find.bySemanticsLabel('Later'));
    await rest(tester);
    expect(find.byType(Composer), findsOneWidget);
    await tester.tap(find.text('1 request waits for you'));
    await rest(tester);
    await tester.tap(find.text('The child'));
    await rest(tester);
    await tester.tap(find.text('Answer'));
    await rest(tester);
    expect(chats.asked, contains('answer s 4 The child'));
  });

  testWidgets('a question that is skipped gets an empty answer', (
    tester,
  ) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventQuestion(id: QuestionId(4), text: 'Who?', options: []),
      SessionEventState(state: SessionState.waiting),
    ]);
    await tester.tap(find.text('Skip'));
    await rest(tester);
    expect(chats.asked, contains('answer s 4 '));
    talk.tell(const [
      SessionEventAnswered(id: QuestionId(4), text: ''),
      _running,
    ]);
    await rest(tester);
    expect(find.text('You skipped this question.'), findsOneWidget);
    expect(find.byType(Composer), findsOneWidget);
  });

  testWidgets('a link opens, and one that does not is told', (tester) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventText(text: '[site](https://example.com/a)\n\n[file](a.md)'),
      SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ]);
    const told = 'This link does not open on the phone.';
    await tester.tapOnText(find.textRange.ofSubstring('site'));
    await rest(tester);
    expect(find.text(told), findsNothing);
    await tester.tapOnText(find.textRange.ofSubstring('file'));
    await rest(tester);
    expect(opened, ['https://example.com/a', 'a.md']);
    expect(find.text(told), findsOneWidget);
    await tester.pump(const Duration(seconds: 10));
    await rest(tester);
    expect(find.text(told), findsNothing);
  });

  testWidgets('a long press on send asks how', (tester) async {
    await show(tester, const [SessionEventPrompt(text: 'go'), _running]);
    await tester.enterText(find.byType(EditableText), 'wait');
    await rest(tester);
    await tester.longPress(find.bySemanticsLabel('Send'));
    await rest(tester);
    await tester.tap(find.text('Queue'));
    await rest(tester);
    expect(chats.asked, contains('prompt s queue wait'));
    expect(find.text('wait'), findsNothing);
  });

  testWidgets('a queued prompt can be put later', (tester) async {
    await show(
      tester,
      const [SessionEventPrompt(text: 'go'), _running],
      queue: ['one', 'two'],
    );
    await tester.tap(find.text('one'));
    await rest(tester);
    expect(find.text('Earlier'), findsNothing);
    await tester.tap(find.text('Later'));
    await rest(tester);
    expect(chats.asked, contains('move s 0 null'));
  });

  testWidgets('a turn that failed says why and runs again', (tester) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventTurnEnd(outcome: TurnOutcomeFailed(reason: 'No model.')),
      SessionEventState(state: SessionState.idle),
    ]);
    expect(find.text('No model.'), findsOneWidget);
    await tester.tap(find.text('Try again'));
    await rest(tester);
    expect(chats.asked, contains('retry s'));
  });

  testWidgets('a changed file opens', (tester) async {
    await show(tester, const [
      SessionEventPrompt(text: 'go'),
      SessionEventDiff(
        path: 'plan/outline.md',
        lines: [
          DiffRow(change: Change.removed, text: 'the old line', old: 1),
          DiffRow(change: Change.added, text: 'the new line', new_: 1),
        ],
      ),
      SessionEventTurnEnd(outcome: TurnOutcomeDone()),
    ]);
    await tester.tap(find.textContaining('outline.md'));
    await rest(tester);
    expect(find.textContaining('the new line'), findsOneWidget);
  });

  testWidgets('the details set the model and keep the rest', (tester) async {
    chats.choice = const SessionChoices(
      defaults: SessionSettings(),
      efforts: Effort.values,
      models: [ModelChoice(backend: 'home', name: 'writer')],
      modes: Mode.values,
    );
    await show(tester, long(1));
    await tester.tap(find.bySemanticsLabel('Chat details'));
    await rest(tester);
    await tester.tap(find.text('Model').last);
    await rest(tester);
    await tester.tap(find.text('writer'));
    await rest(tester);
    expect(chats.asked, contains('configure s writer null null'));
    await tester.tap(find.text('Pinned'));
    await rest(tester);
    expect(chats.asked, contains('pin s true'));
    await tester.tap(find.text('Archive'));
    await rest(tester);
    expect(chats.asked, contains('archive s true'));
    expect(left, 1);
  });

  for (final language in ['en', 'vi']) {
    testWidgets('every part fits in $language at twice the size', (
      tester,
    ) async {
      await show(
        tester,
        const [
          SessionEventPrompt(text: 'go on with the plan of the second part'),
          SessionEventThinking(text: 'hm'),
          SessionEventToolCall(
            call: CallId(1),
            name: 'a_tool_with_a_long_name',
            detail: 'a/very/long/path/to/a/file/that/does/not/fit.md',
          ),
          SessionEventNotice(level: Level.warn, text: 'Careful.'),
          SessionEventCompacted(reason: CompactReason.auto, summary: 'So far.'),
          SessionEventDiff(path: 'a/very/long/path/outline.md', lines: []),
          SessionEventTurnEnd(outcome: TurnOutcomeCancelled()),
          SessionEventPrompt(text: 'again'),
          _running,
        ],
        queue: ['a prompt that waits for the end of this turn'],
        language: language,
        textScale: 2,
      );
      expect(tester.takeException(), isNull);
    });
  }
}
