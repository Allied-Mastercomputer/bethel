import 'package:allied_harness/allied_harness.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The harness of the tests.
const demo = HarnessProfile(
  name: 'Demo',
  stateFolder: 'demo',
  startCommand: ['demo', 'serve'],
);

/// Shows [child] as an app would, in [language], with text at [textScale].
class Stage extends StatelessWidget {
  /// A stage for [child].
  const new({
    required this.child,
    this.language = 'en',
    this.textScale = 1,
    super.key,
  });

  /// What is shown.
  final Widget child;

  /// The language code.
  final String language;

  /// The person's text size.
  final double textScale;

  @override
  Widget build(BuildContext context) => WidgetsApp(
    color: AlliedPalette.neutral.light.colors.accentDefault,
    locale: Locale(language),
    localizationsDelegates: HarnessLocalizations.localizationsDelegates,
    supportedLocales: HarnessLocalizations.supportedLocales,
    pageRouteBuilder: alliedPageRoute,
    builder: (context, app) => MediaQuery(
      data: MediaQuery.of(context)
          .copyWith(textScaler: TextScaler.linear(textScale)),
      child: AlliedScope(child: app!),
    ),
    home: child,
  );
}
