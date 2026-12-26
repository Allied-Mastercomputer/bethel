import 'dart:async';

import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Tells where the agent began to work from a summary of the chat, and opens
/// the summary.
class CompactedView extends StatelessWidget {
  /// The mark of [part].
  const new({required this.part, super.key});

  /// Where the chat was summed up.
  final CompactedPart part;

  Future<void> _summary(BuildContext context, String summary) {
    final texts = HarnessLocalizations.of(context);
    return showBottomSheet<void>(
      context: context,
      closeLabel: texts.close,
      builder: (_) => BottomSheet(
        title: texts.summary,
        children: [
          Markdown(
            text: summary,
            copyLabel: texts.copy,
            copiedLabel: texts.copied,
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final summary = part.summary ?? '';
    return Note(
      small: true,
      action: summary.isEmpty
          ? null
          : Button(
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              onPressed: () => unawaited(_summary(context, summary)),
              child: Text(texts.summary),
            ),
      child: Text(switch (part.reason) {
        CompactReason.auto => texts.compactedFull,
        CompactReason.manual || CompactReason.unrecognized => texts.compacted,
      }),
    );
  }
}
