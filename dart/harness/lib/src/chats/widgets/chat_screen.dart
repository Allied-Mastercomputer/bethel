import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_details_view_model.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chat_details_sheet.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/dock/chat_dock.dart';
import 'package:allied_harness/src/chats/widgets/transcript/transcript_view.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// One chat: what was said, and the foot to answer from.
class ChatScreen extends StatelessWidget {
  /// The screen of [chat].
  const new({
    required this.chat,
    required this.config,
    required this.detailsOf,
    required this.onBack,
    required this.onOpen,
    this.place,
    this.banner,
    super.key,
  });

  /// The chat.
  final ChatViewModel chat;

  /// The app's words.
  final ChatsConfig config;

  /// Makes the details of a chat; the screen lets them go.
  final ChatDetailsViewModel Function(SessionRow row) detailsOf;

  /// Goes back to the list.
  final VoidCallback onBack;

  /// Opens another chat: the one made from this one.
  final ValueChanged<SessionId> onOpen;

  /// What the chat is about, such as a work's name.
  final String? place;

  /// What lasts, under the top bar: the connection is lost.
  final Widget? banner;

  Future<void> _details(BuildContext context, SessionRow row) async {
    final details = detailsOf(row);
    await showBottomSheet<void>(
      context: context,
      closeLabel: HarnessLocalizations.of(context).close,
      builder: (_) => ChatDetailsSheet(details: details, onForked: onOpen),
    );
    details.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: chat,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      final row = chat.chat?.row;
      final details = row == null
          ? null
          : () => unawaited(_details(context, row));
      final detail = [
        ?place,
        if (chat.waiting > 0)
          texts.filterWaiting
        else if (chat.busy)
          texts.chatRuns,
      ].join(' · ');
      return Screen.fill(
        label: chat.title,
        top: ScreenHeader(
          title: chat.title,
          detail: detail.isEmpty ? null : detail,
          leaveLabel: texts.back,
          onLeave: onBack,
          actions: [
            Button.icon(
              icon: const Icon(LucideIcons.ellipsis),
              label: texts.chatDetails,
              onPressed: details,
            ),
          ],
        ),
        banner: banner,
        toast: chat.refused
            ? MobileToast(
                message: texts.actionFailed,
                status: RunStatus.error,
                onDone: chat.forgive,
              )
            : null,
        bottom: details == null
            ? null
            : ChatDock(chat: chat, config: config, onDetails: details),
        body: row != null
            ? TranscriptView(chat: chat, config: config)
            : chat.lost
            ? EmptyState(title: texts.chatLost, hint: texts.chatLostHint)
            : Center(child: Spinner(label: texts.loading)),
      );
    },
  );
}
