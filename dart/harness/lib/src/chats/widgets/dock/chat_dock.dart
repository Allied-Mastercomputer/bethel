import 'dart:async';

import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/dock/approval_request.dart';
import 'package:allied_harness/src/chats/widgets/dock/dock_frame.dart';
import 'package:allied_harness/src/chats/widgets/dock/question_request.dart';
import 'package:allied_harness/src/chats/widgets/dock/queue_view.dart';
import 'package:allied_harness/src/chats/widgets/dock/send_mode_sheet.dart';
import 'package:allied_harness/src/chats/widgets/settings_words.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The foot of a chat: what the agent waits for, or the composer with the
/// prompts that wait over it.
class ChatDock extends StatefulWidget {
  /// The foot of [chat].
  const new({
    required this.chat,
    required this.config,
    required this.onDetails,
    super.key,
  });

  /// The chat.
  final ChatViewModel chat;

  /// The app's words.
  final ChatsConfig config;

  /// Opens what the chat runs with.
  final VoidCallback onDetails;

  @override
  State<ChatDock> createState() => _ChatDockState();
}

class _ChatDockState extends State<ChatDock> {
  late final _words = TextEditingController(text: widget.chat.draft);

  @override
  void dispose() {
    _words.dispose();
    super.dispose();
  }

  Future<void> _ask(String text) async {
    final mode = await askSendMode(context);
    if (mode == null || !mounted) return;
    _words.clear();
    await widget.chat.send(text, mode: mode);
  }

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final ChatDock(:chat, :config) = widget;
    final settings = chat.chat?.row.settings;
    return switch (chat.request) {
      final ApprovalPart part => ApprovalRequest(
        key: ValueKey(part.seq),
        chat: chat,
        part: part,
        config: config,
      ),
      final QuestionPart part => QuestionRequest(
        key: ValueKey(part.seq),
        chat: chat,
        part: part,
      ),
      _ => DockFrame(
        above: [
          if (chat.waiting > 0)
            Button(
              variant: ButtonVariant.secondary,
              onPressed: chat.takeUp,
              child: Text(texts.requestsWait(chat.waiting)),
            ),
          if (chat.queue.isNotEmpty) QueueView(chat: chat),
        ],
        child: Composer(
          controller: _words,
          placeholder: config.placeholder,
          sendLabel: texts.send,
          stopLabel: texts.stop,
          onChanged: chat.write,
          onSend: (text) => unawaited(chat.send(text)),
          onSendHeld: chat.busy ? (text) => unawaited(_ask(text)) : null,
          onStop: chat.busy ? () => unawaited(chat.stop()) : null,
          tools: [
            Button(
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              onPressed: widget.onDetails,
              child: Text(
                [
                  settings?.model ?? texts.model,
                  if (settings?.effort case final effort?)
                    texts.effortOf(effort),
                ].join(' · '),
              ),
            ),
          ],
        ),
      ),
    };
  }
}
