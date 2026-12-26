import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/transcript_item.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/transcript/answer_links.dart';
import 'package:allied_harness/src/chats/widgets/transcript/compacted_view.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// One thing the agent did, as the transcript shows it.
class PartView extends StatelessWidget {
  /// The view of [item].
  const new({
    required this.item,
    required this.config,
    required this.links,
    required this.onOpenLink,
    super.key,
  });

  /// What it did.
  final PartItem item;

  /// The app's words.
  final ChatsConfig config;

  /// Which links open.
  final AnswerLinks links;

  /// Opens the address of a link.
  final ValueChanged<String> onOpenLink;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    return switch (item.part) {
      TextPart(:final text) => Message(
        sender: MessageSender.assistant,
        actions: [
          if (!item.live)
            CopyButton(
              text: text,
              label: texts.copy,
              copiedLabel: texts.copied,
            ),
        ],
        child: Markdown(
          text: links.shown(context, text),
          streaming: item.live,
          onOpenLink: onOpenLink,
          copyLabel: texts.copy,
          copiedLabel: texts.copied,
        ),
      ),
      ThinkingPart(:final text) => Reasoning(
        label: item.live ? texts.thinking : texts.thought,
        text: text,
        streaming: item.live,
      ),
      final ToolPart tool => _tool(texts, tool),
      // it stands in the composer's place until it is answered
      ApprovalPart(allowed: null) ||
      QuestionPart(answer: null) => const SizedBox.shrink(),
      ApprovalPart(:final name, allowed: final allowed?) => Note(
        small: true,
        child: Text(
          allowed
              ? texts.youAllowed(config.toolLabel(name))
              : texts.youDeclined(config.toolLabel(name)),
        ),
      ),
      QuestionPart(:final text, answer: final answer?) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AlliedDensity.stackGap,
        children: [
          Message(sender: MessageSender.assistant, child: Text(text)),
          if (answer.isEmpty)
            Note(small: true, child: Text(texts.youSkipped))
          else
            Message(sender: MessageSender.user, child: Text(answer)),
        ],
      ),
      final CompactedPart part => CompactedView(part: part),
      NoticePart(:final level, :final text) => Note(
        variant: switch (level) {
          Level.info || Level.unrecognized => NoteVariant.plain,
          Level.warn => NoteVariant.warning,
          Level.fail => NoteVariant.danger,
        },
        child: Text(text),
      ),
      DiffPart() => throw StateError('a change has a row of its own'),
    };
  }

  Widget _tool(HarnessLocalizations texts, ToolPart tool) {
    final parts = [
      (texts.toolInput, tool.detail),
      (texts.toolOutput, tool.output),
      (texts.toolResult, tool.result),
    ];
    return ToolCall(
      name: config.toolLabel(tool.name),
      status: switch (tool.outcome) {
        ToolOutcome.ok || ToolOutcome.unrecognized => RunStatus.success,
        ToolOutcome.failed || ToolOutcome.denied => RunStatus.error,
        null when item.turn.end != null => RunStatus.error,
        null when _asks(tool.call) => RunStatus.waiting,
        null => RunStatus.running,
      },
      summary: tool.detail,
      children: [
        for (final (label, text) in parts)
          if (text.isNotEmpty) ToolSection(label: label, text: text),
      ],
    );
  }

  bool _asks(CallId call) => item.turn.parts.any(
    (part) => part is ApprovalPart && part.call == call && part.allowed == null,
  );
}
