import 'dart:async';

import 'package:allied_harness/src/chats/domain/chat_status.dart';
import 'package:allied_harness/src/chats/view_models/chat_details_view_model.dart';
import 'package:allied_harness/src/chats/widgets/settings_rows.dart';
import 'package:allied_harness/src/chats/widgets/sheet_rows.dart';
import 'package:allied_harness/src/chats/widgets/words_sheet.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness/src/l10n/number_words.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// What a chat runs with, what it has used, and what can be done with it.
class ChatDetailsSheet extends StatelessWidget {
  /// The sheet of [details].
  const new({
    required this.details,
    required this.onForked,
    required this.onArchived,
    super.key,
  });

  /// The details.
  final ChatDetailsViewModel details;

  /// Opens the chat made from this one.
  final ValueChanged<SessionId> onForked;

  /// Leaves the chat, which was put away.
  final VoidCallback onArchived;

  Future<void> _rename(BuildContext context) async {
    final texts = HarnessLocalizations.of(context);
    final title = await askForWords(
      context,
      title: texts.rename,
      label: texts.chatName,
      action: texts.save,
      initial: details.title,
    );
    if (title != null) await details.rename(title);
  }

  Future<void> _fork(BuildContext context) async {
    final texts = HarnessLocalizations.of(context);
    final title = await askForWords(
      context,
      title: texts.forkTitle,
      label: texts.chatName,
      action: texts.fork,
      initial: texts.forkInitial(details.title),
    );
    if (title == null) return;
    final forked = await details.fork(title);
    if (forked == null || !context.mounted) return;
    Navigator.of(context).pop();
    onForked(forked.info.id);
  }

  Future<void> _archive(BuildContext context) async {
    final done = await details.archive();
    if (!done || !context.mounted) return;
    Navigator.of(context).pop();
    if (!details.row.archived) onArchived();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: details,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      final rests = ChatStatus.of(details.row).rests;
      return BottomSheet(
        title: texts.chatDetails,
        description: details.title,
        actions: [
          Button(
            variant: ButtonVariant.secondary,
            onPressed: () => unawaited(_fork(context)),
            child: Text(texts.fork),
          ),
          Button(
            variant: ButtonVariant.ghost,
            onPressed: () => unawaited(_rename(context)),
            child: Text(texts.rename),
          ),
          if (rests)
            Button(
              variant: ButtonVariant.ghost,
              onPressed: () => unawaited(_archive(context)),
              child: Text(
                details.row.archived ? texts.unarchive : texts.archive,
              ),
            ),
        ],
        children: [
          if (details.refused)
            Note(variant: NoteVariant.danger, child: Text(texts.actionFailed)),
          SheetRows(
            label: texts.chatDetails,
            children: [
              ...settingsRows(
                context,
                settings: details.settings,
                choices: details.choices,
                onChanged: (settings) => unawaited(details.configure(settings)),
              ),
              SwitchRow(
                title: Text(texts.filterPinned),
                checked: details.pinned,
                onCheckedChange: (pinned) =>
                    unawaited(details.pin(pinned: pinned)),
              ),
              ..._usage(texts),
            ],
          ),
        ],
      );
    },
  );

  List<Widget> _usage(HarnessLocalizations texts) {
    final usage = details.usage;
    if (usage == null) return const [];
    final tokens = usage.total.tokens;
    final all =
        tokens.input + tokens.output + tokens.cacheRead + tokens.cacheWrite;
    return [
      if (usage.context case final context? when context.limit > 0)
        ListRow(
          title: Text(texts.context),
          detail: Text(
            texts.contextOf(
              texts.share(context.used, context.limit),
              texts.few(context.limit),
            ),
          ),
          trailing: Text(texts.few(context.used)),
        ),
      if (usage.compacted > 0)
        ListRow(
          title: Text(texts.compactions),
          trailing: Text('${usage.compacted}'),
        ),
      ListRow(
        title: Text(texts.spent),
        detail: Text(
          '${texts.turns(usage.turns.length)} · '
          '${texts.tokensUsed(texts.few(all))}',
        ),
        trailing: switch (usage.total.costMicros) {
          final cost? => Text(texts.cost(cost)),
          null => null,
        },
      ),
    ];
  }
}
