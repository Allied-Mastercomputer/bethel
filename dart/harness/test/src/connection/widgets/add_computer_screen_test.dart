import 'package:allied_harness/allied_harness.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/fake_computers.dart';
import '../../../../testing/fake_ssh.dart';
import '../../../../testing/stage.dart';

void main() {
  late FakeSsh ssh;
  late FakeComputers computers;
  late AddComputerViewModel form;
  SavedComputer? added;

  setUp(() {
    ssh = FakeSsh();
    computers = FakeComputers();
    added = null;
    form = AddComputerViewModel(
      computers: computers,
      connect: (saved) => HostConnection(
        saved: saved,
        connector: ssh,
        launcher: const HostLauncher(demo),
      ),
    );
    addTearDown(form.dispose);
  });

  Future<void> fill(WidgetTester tester) async {
    await tester.pumpWidget(
      Stage(
        child: AddComputerScreen(
          form: form,
          profile: demo,
          onAdded: (saved) => added = saved,
        ),
      ),
    );
    await tester.tap(find.text('Password'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(Input).at(0), '192.168.1.20:2222');
    await tester.enterText(find.byType(Input).at(1), 'writer');
    await tester.enterText(find.byType(Input).at(2), 'secret');
    await tester.pump();
    await tester.tap(find.text('Test and connect'));
    await tester.pumpAndSettle();
  }

  testWidgets('a computer is saved once its key is agreed to', (tester) async {
    await fill(tester);
    expect(find.text('Trust this PC?'), findsOneWidget);
    expect(computers.kept, isEmpty);

    await tester.tap(find.text('Trust and connect'));
    await tester.pumpAndSettle();
    expect(added?.computer.id, 'writer@192.168.1.20:2222');
    expect(computers.kept.single.trusted, ssh.key);
  });

  testWidgets('a key that is not agreed to saves nothing', (tester) async {
    await fill(tester);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(added, isNull);
    expect(computers.kept, isEmpty);
    expect(find.text('Test and connect'), findsOneWidget);
  });

  testWidgets('a failure is told on the form', (tester) async {
    ssh.failure = const SignInRefused();
    await fill(tester);
    expect(find.text('The PC did not let the phone in'), findsOneWidget);
    expect(find.text('Trust this PC?'), findsNothing);
  });
}
