import 'package:allied_harness/src/chats/domain/sent_prompt.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A prompt the host has not told of yet; one that failed can be sent again.
class SentView extends StatelessWidget {
  /// The view of [prompt].
  const new({
    required this.prompt,
    required this.onResend,
    required this.onDrop,
    super.key,
  });

  /// The prompt.
  final SentPrompt prompt;

  /// Sends it again.
  final VoidCallback onResend;

  /// Forgets it.
  final VoidCallback onDrop;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AlliedDensity.rowGap,
      children: [
        Message(sender: MessageSender.user, child: Text(prompt.text)),
        if (prompt.failed) ...[
          Note(variant: NoteVariant.danger, child: Text(texts.notSent)),
          Wrap(
            alignment: WrapAlignment.end,
            spacing: AlliedMobile.touchGap,
            children: [
              Button(
                variant: ButtonVariant.ghost,
                onPressed: onDrop,
                child: Text(texts.discard),
              ),
              Button(
                variant: ButtonVariant.secondary,
                onPressed: onResend,
                child: Text(texts.sendAgain),
              ),
            ],
          ),
        ],
      ],
    );
  }
}
