import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/stage.dart';

void main() {
  late FakeChats chats;
  SessionId? started;

  setUp(() {
    started = null;
    chats = FakeChats()
      ..choice = const SessionChoices(
        defaults: SessionSettings(model: 'writer', effort: Effort.medium),
        efforts: Effort.values,
        models: [
          ModelChoice(backend: 'home', name: 'writer'),
          ModelChoice(backend: 'home', name: 'thinker'),
        ],
        modes: Mode.values,
      );
  });

  Future<void> show(
    WidgetTester tester, {
    String language = 'en',
    double textScale = 1,
  }) async {
    tester.view
      ..physicalSize = const Size(390, 844)
      ..devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final start = NewChatViewModel(chats: chats, drafts: ChatDrafts());
    addTearDown(start.dispose);
    await tester.pumpWidget(
      Stage(
        language: language,
        textScale: textScale,
        child: NewChatScreen(
          start: start,
          config: const ChatsConfig(placeholder: 'Write'),
          onClose: () {},
          onStarted: (id) => started = id,
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('it shows what the host picks, and another can be picked', (
    tester,
  ) async {
    await show(tester);
    expect(find.text('writer'), findsOneWidget);
    await tester.tap(find.text('Model'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('thinker'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(EditableText), 'go');
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Send'));
    await tester.pumpAndSettle();
    expect(chats.asked, contains('open go thinker null null'));
    expect(started, isNotNull);
  });

  testWidgets('a host that offers nothing still opens a chat', (tester) async {
    chats.broken = true;
    await show(tester);
    chats.broken = false;
    await tester.enterText(find.byType(EditableText), 'go');
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Send'));
    await tester.pumpAndSettle();
    expect(chats.asked, contains('open go'));
  });

  for (final language in ['en', 'vi']) {
    testWidgets('it fits in $language at twice the size', (tester) async {
      await show(tester, language: language, textScale: 2);
      expect(tester.takeException(), isNull);
    });
  }
}
