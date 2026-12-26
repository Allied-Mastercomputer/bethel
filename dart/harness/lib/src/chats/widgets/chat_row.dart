import 'package:allied_harness/src/chats/domain/chat_sections.dart';
import 'package:allied_harness/src/chats/domain/chat_status.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness/src/l10n/time_words.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A chat in the list: its state, its name, and what it waits for or when it
/// last changed. A swipe pins it, archives it or removes it.
class ChatRow extends StatelessWidget implements RuledRow {
  /// The row of [chat] as of [now].
  const new({
    required this.chat,
    required this.now,
    required this.onOpen,
    required this.onPin,
    required this.onArchive,
    required this.onDelete,
    super.key,
  });

  /// The chat.
  final SessionRow chat;

  /// The moment its time is told from.
  final DateTime now;

  /// Opens it.
  final VoidCallback onOpen;

  /// Pins it, or lets it go.
  final VoidCallback onPin;

  /// Archives it, or takes it back.
  final VoidCallback onArchive;

  /// Asks to remove it.
  final VoidCallback onDelete;

  /// Where the line under a row with an icon starts.
  @override
  double get ruleStart => const ListRow(
    title: SizedBox.shrink(),
    leading: SizedBox.shrink(),
  ).ruleStart;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final status = ChatStatus.of(chat);
    final changed = ChatSections.changed(chat);
    // three actions do not fit beside each other in larger texts; the details
    // of a chat archive it too
    final size = AlliedType.body.fontSize!;
    final larger = MediaQuery.textScalerOf(context).scale(size) > size;
    return RowActions(
      actions: [
        if (!chat.archived)
          RowAction(
            label: chat.pinned ? texts.unpin : texts.pin,
            icon: chat.pinned ? LucideIcons.pinOff : LucideIcons.pin,
            onSelect: onPin,
          ),
        // the host puts away only a chat that is at rest
        if (status.rests && !larger)
          RowAction(
            label: chat.archived ? texts.unarchive : texts.archive,
            icon: chat.archived
                ? LucideIcons.archiveRestore
                : LucideIcons.archive,
            onSelect: onArchive,
          ),
        RowAction(
          label: texts.delete,
          icon: LucideIcons.trash2,
          danger: true,
          onSelect: onDelete,
        ),
      ],
      child: ListRow(
        title: Text(chat.info.title),
        detail: Text(switch (status) {
          ChatStatus.waiting when chat.waiting == Waiting.question =>
            texts.chatAsks,
          ChatStatus.waiting => texts.chatNeedsApproval,
          ChatStatus.running => texts.chatRuns,
          ChatStatus.unread => texts.chatAnswered,
          ChatStatus.quiet when changed != null => texts.since(
            changed,
            now: now,
          ),
          ChatStatus.quiet => '',
        }),
        leading: switch (status) {
          ChatStatus.waiting => const StatusIcon(status: RunStatus.waiting),
          ChatStatus.running => const StatusIcon(status: RunStatus.running),
          ChatStatus.unread => const StatusIcon(status: RunStatus.success),
          ChatStatus.quiet => Icon(
            chat.pinned ? LucideIcons.pin : LucideIcons.messageSquare,
          ),
        },
        onSelect: onOpen,
      ),
    );
  }
}
