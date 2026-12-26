import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/turn.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// What stands after a turn: that it goes on, that it was stopped, or why it
/// failed.
class TurnEnd extends StatelessWidget {
  /// The end of [turn].
  const new({
    required this.turn,
    required this.working,
    this.onRetry,
    super.key,
  });

  /// The turn.
  final Turn turn;

  /// Whether the agent is at it now.
  final bool working;

  /// Runs the prompt again; set only for the last turn.
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final last = turn.parts.lastOrNull;
    return switch (turn.end) {
      TurnOutcomeFailed(:final reason) => ErrorCard(
        title: texts.turnFailed,
        hint: reason,
        action: onRetry == null
            ? null
            : Button(
                variant: ButtonVariant.secondary,
                icon: const Icon(LucideIcons.rotateCcw),
                onPressed: onRetry,
                child: Text(texts.retry),
              ),
      ),
      TurnOutcomeCancelled() => Note(
        action: onRetry == null
            ? null
            : Button(
                variant: ButtonVariant.ghost,
                size: ButtonSize.sm,
                onPressed: onRetry,
                child: Text(texts.retry),
              ),
        child: Text(texts.turnStopped),
      ),
      // text, thinking and a tool that run show it themselves
      null
          when working &&
              last is! TextPart &&
              last is! ThinkingPart &&
              !(last is ToolPart && last.outcome == null) =>
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: LoadingDots(label: texts.working),
        ),
      _ => const SizedBox.shrink(),
    };
  }
}
