import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/widgets/failure_texts.dart';
import 'package:allied_harness/src/connection/widgets/raised_panel.dart';
import 'package:allied_harness/src/harness_profile.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Says why there is no connection, with what can be done about it.
class FailureCard extends StatelessWidget {
  /// The card of [failure] on [computer], which runs [profile].
  const new({
    required this.failure,
    required this.computer,
    required this.profile,
    this.actions = const [],
    super.key,
  });

  /// Why.
  final ConnectionFailure failure;

  /// The computer's name.
  final String computer;

  /// The harness.
  final HarnessProfile profile;

  /// The buttons, the main one first.
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context)
        .describe(failure, computer: computer, profile: profile);
    return RaisedPanel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: AlliedDensity.stackGap,
        children: [
          Badge(variant: texts.tone, small: true, child: Text(texts.badge)),
          Text(texts.title, style: AlliedType.heading20),
          Text(
            texts.detail,
            style: AlliedType.copy14.copyWith(
              color: context.colors.textSecondary,
            ),
          ),
          if (actions.isNotEmpty)
            Wrap(
              spacing: AlliedPhone.touchGap,
              runSpacing: AlliedPhone.touchGap,
              children: actions,
            ),
        ],
      ),
    );
  }
}
