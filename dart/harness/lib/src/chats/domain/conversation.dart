import 'package:allied_harness/src/chats/domain/transcript.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// A chat that is followed: its row, what was said, and what waits to be sent.
@immutable
final class Conversation {
  /// The chat of [row].
  const new({
    required this.row,
    required this.transcript,
    this.queue = const [],
  });

  /// The chat, as the list has it.
  final SessionRow row;

  /// What was said.
  final Transcript transcript;

  /// The prompts that wait for the turn to end.
  final List<QueuedPrompt> queue;
}
