import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/sheet_rows.dart';
import 'package:allied_harness/src/chats/widgets/words_sheet.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

enum _Act { send, edit, earlier, later, remove }

/// The prompts of [chat] that wait for the turn to end; a tap on one opens what
/// can be done with it.
class QueueView extends StatelessWidget {
  /// The queue of [chat].
  const new({required this.chat, super.key});

  /// The chat.
  final ChatViewModel chat;

  Future<void> _open(BuildContext context, QueuedPrompt prompt) async {
    final texts = HarnessLocalizations.of(context);
    final act = await showBottomSheet<_Act>(
      context: context,
      closeLabel: texts.close,
      builder: (_) => _QueuedSheet(
        prompt: prompt,
        first: chat.queue.firstOrNull?.id == prompt.id,
        last: chat.queue.lastOrNull?.id == prompt.id,
      ),
    );
    if (act == null || !context.mounted) return;
    switch (act) {
      case _Act.send:
        await chat.sendQueued(prompt);
      case _Act.edit:
        final text = await askForWords(
          context,
          title: texts.edit,
          label: texts.queuedPrompt,
          action: texts.save,
          initial: prompt.text,
          long: true,
        );
        if (text != null) await chat.editQueued(prompt, text);
      case _Act.earlier:
        await chat.moveQueued(prompt, later: false);
      case _Act.later:
        await chat.moveQueued(prompt, later: true);
      case _Act.remove:
        await chat.removeQueued(prompt);
    }
  }

  @override
  Widget build(BuildContext context) => ListSection(
    title: HarnessLocalizations.of(context).queueTitle,
    children: [
      for (final prompt in chat.queue)
        ListRow(
          key: ValueKey(prompt.id.value),
          title: Text(prompt.text),
          trailing: const Icon(LucideIcons.ellipsis),
          opens: false,
          onSelect: () => unawaited(_open(context, prompt)),
        ),
    ],
  );
}

class _QueuedSheet extends StatelessWidget {
  const new({required this.prompt, required this.first, required this.last});

  final QueuedPrompt prompt;
  final bool first;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    return BottomSheet(
      title: texts.queuedPrompt,
      description: prompt.text,
      children: [
        SheetRows(
          label: texts.queuedPrompt,
          children: [
            for (final (act, title, icon) in [
              (_Act.send, texts.sendNow, LucideIcons.arrowRight),
              (_Act.edit, texts.edit, LucideIcons.pencil),
              if (!first)
                (_Act.earlier, texts.earlierInQueue, LucideIcons.arrowUp),
              if (!last)
                (_Act.later, texts.laterInQueue, LucideIcons.arrowDown),
              (_Act.remove, texts.remove, LucideIcons.trash2),
            ])
              ListRow(
                title: Text(title),
                leading: Icon(icon),
                opens: false,
                onSelect: () => Navigator.of(context).pop(act),
              ),
          ],
        ),
      ],
    );
  }
}
