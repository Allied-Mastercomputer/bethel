import 'dart:async';

import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A tool call that needs the person's word, in the composer's place.
class ApprovalRequest extends StatelessWidget {
  /// The request [part] of [chat].
  const new({
    required this.chat,
    required this.part,
    required this.config,
    super.key,
  });

  /// The chat.
  final ChatViewModel chat;

  /// What it asks for.
  final ApprovalPart part;

  /// The app's words.
  final ChatsConfig config;

  void _reply({
    required bool allow,
    ApprovalScope scope = ApprovalScope.once,
  }) => unawaited(chat.approve(part, allow: allow, scope: scope));

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final waits = chat.isAnswering(part);
    return RequestCard(
      title: texts.approvalTitle(config.toolLabel(part.name)),
      closeLabel: texts.later,
      onClose: () => chat.putOff(part),
      actions: [
        Button(
          onPressed: waits ? null : () => _reply(allow: true),
          child: Text(texts.allowOnce),
        ),
        if (part.canAlways)
          Button(
            variant: ButtonVariant.secondary,
            onPressed: waits
                ? null
                : () => _reply(allow: true, scope: ApprovalScope.always),
            child: Text(texts.allowAlways),
          ),
        Button(
          variant: ButtonVariant.ghost,
          onPressed: waits ? null : () => _reply(allow: false),
          child: Text(texts.decline),
        ),
      ],
      children: [
        Text(part.detail, style: AlliedType.copy13Mono),
        if (part.reason case final reason?) Text(reason),
      ],
    );
  }
}
