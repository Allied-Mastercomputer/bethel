import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_details_view_model.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chat_details_sheet.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/dock/chat_dock.dart';
import 'package:allied_harness/src/chats/widgets/transcript/answer_links.dart';
import 'package:allied_harness/src/chats/widgets/transcript/transcript_view.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// One chat: what was said, and the foot to answer from.
class ChatScreen extends StatefulWidget {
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

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  bool _linkFailed = false;

  Future<void> _openLink(AnswerLinks links, String address) async {
    final opened = await links.open(context, address);
    if (mounted && !opened) setState(() => _linkFailed = true);
  }

  Future<void> _details(BuildContext context, SessionRow row) async {
    final details = widget.detailsOf(row);
    await showBottomSheet<void>(
      context: context,
      closeLabel: HarnessLocalizations.of(context).close,
      builder: (_) => ChatDetailsSheet(
        details: details,
        onForked: widget.onOpen,
        onArchived: widget.onBack,
      ),
    );
    details.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.chat,
    builder: (context, _) {
      final ChatScreen(:chat, :config, :place) = widget;
      final texts = HarnessLocalizations.of(context);
      final row = chat.chat?.row;
      final details = row == null
          ? null
          : () => unawaited(_details(context, row));
      final links = AnswerLinks(config: config, home: row?.workspace);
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
          onLeave: widget.onBack,
          actions: [
            Button.icon(
              icon: const Icon(LucideIcons.ellipsis),
              label: texts.chatDetails,
              onPressed: details,
            ),
          ],
        ),
        banner: widget.banner,
        toast: chat.refused
            ? MobileToast(
                message: texts.actionFailed,
                status: RunStatus.error,
                onDone: chat.forgive,
              )
            : _linkFailed
            ? MobileToast(
                message: texts.linkNotOpened,
                status: RunStatus.error,
                onDone: () => setState(() => _linkFailed = false),
              )
            : null,
        bottom: details == null
            ? null
            : ChatDock(chat: chat, config: config, onDetails: details),
        body: row != null
            ? TranscriptView(
                chat: chat,
                config: config,
                links: links,
                onOpenLink: (address) => unawaited(_openLink(links, address)),
              )
            : chat.lost
            ? EmptyState(title: texts.chatLost, hint: texts.chatLostHint)
            : Center(child: Spinner(label: texts.loading)),
      );
    },
  );
}
