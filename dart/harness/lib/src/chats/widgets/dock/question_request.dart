import 'dart:async';

import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A question of the agent, in the composer's place: its answers to pick from,
/// or the person's own words, which count before a picked one.
class QuestionRequest extends StatefulWidget {
  /// The question [part] of [chat].
  const new({required this.chat, required this.part, super.key});

  /// The chat.
  final ChatViewModel chat;

  /// The question.
  final QuestionPart part;

  @override
  State<QuestionRequest> createState() => _QuestionRequestState();
}

class _QuestionRequestState extends State<QuestionRequest> {
  final _own = TextEditingController();
  String? _picked;

  @override
  void dispose() {
    _own.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final QuestionPart(:text, :options) = widget.part;
    return RequestCard(
      title: texts.questionTitle,
      closeLabel: texts.later,
      onClose: () => widget.chat.putOff(widget.part),
      actions: [
        ListenableBuilder(
          listenable: _own,
          builder: (context, _) {
            final own = _own.text.trim();
            final answer = own.isEmpty ? _picked : own;
            return Button(
              onPressed: answer == null || widget.chat.isAnswering(widget.part)
                  ? null
                  : () => unawaited(widget.chat.answer(widget.part, answer)),
              child: Text(texts.answerAction),
            );
          },
        ),
        // an empty answer: the agent goes on without one
        Button(
          variant: ButtonVariant.ghost,
          onPressed: widget.chat.isAnswering(widget.part)
              ? null
              : () => unawaited(widget.chat.answer(widget.part, '')),
          child: Text(texts.skip),
        ),
      ],
      children: [
        Text(text),
        if (options.isNotEmpty)
          ChoiceList<String?>(
            label: texts.answers,
            value: _picked,
            onValueChange: (picked) => setState(() => _picked = picked),
            children: [
              for (final option in options)
                ChoiceRow<String?>(value: option, title: Text(option)),
            ],
          ),
        Textarea(
          label: texts.ownAnswer,
          controller: _own,
          placeholder: options.isEmpty ? texts.ownAnswer : texts.ownAnswerHint,
        ),
      ],
    );
  }
}
