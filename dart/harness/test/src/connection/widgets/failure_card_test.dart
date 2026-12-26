import 'package:allied_harness/allied_harness.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/stage.dart';

const _key = HostKey(type: 'ssh-ed25519', fingerprint: 'SHA256:abcd');

void main() {
  const failures = <ConnectionFailure>[
    ComputerUnreachable(),
    HostKeyChanged(trusted: _key, offered: _key),
    SignInRefused(),
    KeyUnreadable(),
    HostNotRunning(),
    HostNotInstalled('demo'),
    HostNotStarting(),
  ];
  for (final failure in failures) {
    for (final language in ['en', 'vi']) {
      testWidgets(
        '${failure.runtimeType} in $language fits at twice the size',
        (tester) async {
          tester.view
            ..physicalSize = const Size(390, 844)
            ..devicePixelRatio = 1;
          addTearDown(tester.view.reset);
          await tester.pumpWidget(
            Stage(
              language: language,
              textScale: 2,
              child: Screen(
                label: 'Demo',
                children: [
                  FailureCard(
                    failure: failure,
                    computer: 'Home PC',
                    profile: demo,
                    actions: [
                      Button(onPressed: () {}, child: const Text('Go')),
                    ],
                  ),
                ],
              ),
            ),
          );
          expect(tester.takeException(), isNull);
          expect(find.byType(Badge), findsOneWidget);
        },
      );
    }
  }
}
