import 'dart:async';

import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/transcript_item.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness/src/chats/widgets/transcript/answer_links.dart';
import 'package:allied_harness/src/chats/widgets/transcript/changes_view.dart';
import 'package:allied_harness/src/chats/widgets/transcript/follow_scroll.dart';
import 'package:allied_harness/src/chats/widgets/transcript/part_view.dart';
import 'package:allied_harness/src/chats/widgets/transcript/sent_view.dart';
import 'package:allied_harness/src/chats/widgets/transcript/turn_end.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// What was said in [chat], and what is on its way.
class TranscriptView extends StatefulWidget {
  /// The transcript of [chat].
  const new({
    required this.chat,
    required this.config,
    required this.links,
    required this.onOpenLink,
    super.key,
  });

  /// The chat.
  final ChatViewModel chat;

  /// The app's words.
  final ChatsConfig config;

  /// Which links open.
  final AnswerLinks links;

  /// Opens the address of a link.
  final ValueChanged<String> onOpenLink;

  @override
  State<TranscriptView> createState() => _TranscriptViewState();
}

class _TranscriptViewState extends State<TranscriptView> {
  final _follow = GlobalKey<FollowScrollState>();

  /// The place of the turn that was the last when the chat opened: it may still
  /// grow, those before it do not.
  late final int _opened = widget.chat.transcript.turns.lastOrNull?.seq ?? 0;

  late int _sent = widget.chat.sent.length;

  @override
  void didUpdateWidget(TranscriptView old) {
    super.didUpdateWidget(old);
    final sent = widget.chat.sent.length;
    if (sent > _sent) {
      // who sends wants to see the answer
      WidgetsBinding.instance.addPostFrameCallback(
        (_) => _follow.currentState?.toEnd(),
      );
    }
    _sent = sent;
  }

  @override
  Widget build(BuildContext context) {
    final before = <TranscriptItem>[];
    final after = <TranscriptItem>[];
    for (final turn in widget.chat.transcript.turns) {
      (turn.seq < _opened ? before : after).addAll(TranscriptItem.of(turn));
    }
    final sent = widget.chat.sent;
    return ReadingSelection(
      child: FollowScroll(
        key: _follow,
        beforeCount: before.length,
        before: (context, index) => _row(before[before.length - 1 - index]),
        afterCount: after.length + sent.length,
        after: (context, index) {
          if (index < after.length) return _row(after[index]);
          final prompt = sent[index - after.length];
          return Padding(
            key: ValueKey(prompt.request.value),
            padding: const EdgeInsets.only(bottom: AlliedDensity.stackGap),
            child: SentView(
              prompt: prompt,
              onResend: () => unawaited(widget.chat.resend(prompt)),
              onDrop: () => widget.chat.drop(prompt),
            ),
          );
        },
      ),
    );
  }

  Widget _row(TranscriptItem item) {
    final chat = widget.chat;
    final last = identical(item.turn, chat.transcript.turns.lastOrNull);
    return Padding(
      key: ValueKey(item.key),
      padding: EdgeInsets.only(bottom: _gap(item)),
      child: switch (item) {
        PromptItem(:final text) => Message(
          sender: MessageSender.user,
          child: Text(text),
        ),
        PartItem() => PartView(
          item: item,
          config: widget.config,
          links: widget.links,
          onOpenLink: widget.onOpenLink,
        ),
        ChangesItem(:final changes) => ChangesView(changes: changes),
        EndItem(:final turn) => TurnEnd(
          turn: turn,
          working: last && chat.busy && chat.waiting == 0,
          onRetry: last && !chat.busy ? () => unawaited(chat.retry()) : null,
        ),
      },
    );
  }

  /// The space under a row; none under a row that shows nothing.
  double _gap(TranscriptItem item) => switch (item) {
    PartItem(part: ApprovalPart(allowed: null) || QuestionPart(answer: null)) =>
      0,
    PartItem(part: ToolPart()) => AlliedDensity.rowGap,
    _ => AlliedDensity.stackGap,
  };
}
