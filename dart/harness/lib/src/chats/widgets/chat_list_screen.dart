import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_list_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chat_filters.dart';
import 'package:allied_harness/src/chats/widgets/chat_list_body.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The chats: search and filters, those that wait for the person first.
class ChatListScreen extends StatelessWidget {
  /// The screen of [list].
  const new({
    required this.list,
    required this.onOpen,
    required this.onNew,
    this.detail,
    this.actions = const [],
    this.banner,
    this.bottom,
    super.key,
  });

  /// The list.
  final ChatListViewModel list;

  /// Opens a chat.
  final ValueChanged<SessionId> onOpen;

  /// Begins a new one.
  final VoidCallback onNew;

  /// The line under the title, such as the work the chats are about.
  final String? detail;

  /// The app's own buttons beside the one for a new chat.
  final List<Widget> actions;

  /// What lasts, under the top bar: the connection is lost.
  final Widget? banner;

  /// The app's bottom bar.
  final Widget? bottom;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: list,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      return Screen(
        label: texts.chatsTitle,
        top: ScreenHeader(
          title: texts.chatsTitle,
          detail: detail,
          large: true,
          actions: [
            ...actions,
            Button.icon(
              icon: const Icon(LucideIcons.plus),
              label: texts.newChat,
              onPressed: onNew,
            ),
          ],
        ),
        banner: banner,
        bottom: bottom,
        toast: list.refused
            ? MobileToast(
                message: texts.actionFailed,
                status: RunStatus.error,
                onDone: list.forgive,
              )
            : list.putAway != null
            ? MobileToast(
                message: texts.chatArchived,
                action: Button(
                  variant: ButtonVariant.ghost,
                  size: ButtonSize.sm,
                  onPressed: () => unawaited(list.undoArchive()),
                  child: Text(texts.undo),
                ),
                onDone: list.forgetArchive,
              )
            : null,
        onRefresh: list.load,
        children: [
          ChatFilters(list: list),
          ChatListBody(list: list, onOpen: onOpen),
        ],
      );
    },
  );
}
