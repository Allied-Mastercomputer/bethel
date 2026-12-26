import 'dart:async';

import 'package:allied_harness/src/chats/view_models/new_chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/dock/dock_frame.dart';
import 'package:allied_harness/src/chats/widgets/settings_rows.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Where a chat begins: a few openings and the composer. The chat is there once
/// something is sent.
class NewChatScreen extends StatefulWidget {
  /// The screen of [start].
  const new({
    required this.start,
    required this.config,
    required this.onClose,
    required this.onStarted,
    this.place,
    this.about = const [],
    super.key,
  });

  /// What opens the chat.
  final NewChatViewModel start;

  /// The app's words.
  final ChatsConfig config;

  /// Leaves without a chat.
  final VoidCallback onClose;

  /// Goes on to the chat.
  final ValueChanged<SessionId> onStarted;

  /// What the chat is about, such as a work's name.
  final String? place;

  /// The app's rows that say what the chat is about.
  final List<Widget> about;

  @override
  State<NewChatScreen> createState() => _NewChatScreenState();
}

class _NewChatScreenState extends State<NewChatScreen> {
  final _words = TextEditingController();

  @override
  void dispose() {
    _words.dispose();
    super.dispose();
  }

  Future<void> _send(String text) async {
    final id = await widget.start.start(text);
    if (!mounted) return;
    if (id == null) {
      // the composer has let go of the words
      if (_words.text.isEmpty) _words.text = text;
    } else {
      widget.onStarted(id);
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.start,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      final openings = widget.config.openings;
      return Screen(
        label: texts.newChat,
        top: ScreenHeader(
          title: texts.newChat,
          detail: widget.place,
          leave: ScreenLeave.close,
          leaveLabel: texts.close,
          onLeave: widget.onClose,
        ),
        toast: widget.start.refused
            ? MobileToast(
                message: texts.actionFailed,
                status: RunStatus.error,
                onDone: widget.start.forgive,
              )
            : null,
        bottom: DockFrame(
          child: Composer(
            controller: _words,
            placeholder: widget.config.placeholder,
            sendLabel: texts.send,
            onSend: (text) => unawaited(_send(text)),
          ),
        ),
        children: [
          if (widget.start.starting)
            Center(child: Spinner(label: texts.loading)),
          if (widget.about.isNotEmpty)
            ListSection(title: texts.about, children: widget.about),
          ListSection(
            title: texts.runsWith,
            children: settingsRows(
              context,
              settings: widget.start.settings,
              choices: widget.start.choices,
              onChanged: widget.start.configure,
            ),
          ),
          if (openings.isEmpty)
            EmptyState(title: texts.newChat, hint: texts.newChatHint)
          else
            ListSection(
              title: texts.beginWith,
              children: [
                for (final opening in openings)
                  ListRow(
                    title: Text(opening.text),
                    detail: switch (opening.detail) {
                      final detail? => Text(detail),
                      null => null,
                    },
                    opens: false,
                    onSelect: () => _words.text = opening.text,
                  ),
              ],
            ),
        ],
      );
    },
  );
}
