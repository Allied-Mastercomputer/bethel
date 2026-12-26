import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_list_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chat_row.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The chats in their groups, or why there is none to show.
class ChatListBody extends StatelessWidget {
  /// The chats of [list].
  const new({required this.list, required this.onOpen, super.key});

  /// The list.
  final ChatListViewModel list;

  /// Opens a chat.
  final ValueChanged<SessionId> onOpen;

  Future<void> _delete(BuildContext context, SessionRow chat) async {
    final texts = HarnessLocalizations.of(context);
    final agreed = await showConfirmSheet(
      context: context,
      title: texts.deleteTitle,
      description: texts.deleteDetail,
      confirmLabel: texts.delete,
      cancelLabel: texts.deleteKeep,
      destructive: true,
    );
    if (agreed) await list.delete(chat);
  }

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final sections = list.sections;
    if (list.loading) return Center(child: Spinner(label: texts.loading));
    if (list.failed && sections.isEmpty) {
      return EmptyState(
        title: texts.chatsFailed,
        hint: texts.chatsFailedHint,
        action: Button(
          variant: ButtonVariant.secondary,
          onPressed: list.load,
          child: Text(texts.retry),
        ),
      );
    }
    if (sections.isEmpty && !list.hasMore) {
      return EmptyState(
        title: list.narrowed
            ? texts.noMatch
            : list.archived
            ? texts.noArchived
            : texts.noChats,
        hint: list.narrowed
            ? texts.noMatchHint
            : list.archived
            ? texts.archivedNote
            : texts.noChatsHint,
      );
    }
    final now = list.now();
    final last = [
      sections.waiting,
      sections.today,
      sections.earlier,
    ].where((chats) => chats.isNotEmpty).lastOrNull;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AlliedDensity.sectionGap,
      children: [
        for (final (title, chats) in [
          (texts.waitingForYou, sections.waiting),
          (texts.today, sections.today),
          (texts.earlier, sections.earlier),
        ])
          if (chats.isNotEmpty)
            ListSection(
              title: title,
              note: list.archived && identical(chats, last)
                  ? texts.archivedNote
                  : null,
              children: [
                for (final chat in chats)
                  ChatRow(
                    key: ValueKey(chat.info.id.value),
                    chat: chat,
                    now: now,
                    onOpen: () => onOpen(chat.info.id),
                    onPin: () => unawaited(list.pin(chat)),
                    onArchive: () => unawaited(list.archive(chat)),
                    onDelete: () => unawaited(_delete(context, chat)),
                  ),
              ],
            ),
        if (list.hasMore)
          Center(
            child: Button(
              variant: ButtonVariant.ghost,
              onPressed: list.more,
              child: Text(texts.showMore),
            ),
          ),
      ],
    );
  }
}
