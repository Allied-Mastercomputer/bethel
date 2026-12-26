import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// A prompt and what the agent did with it.
@immutable
final class Turn {
  /// The turn that starts at [seq] with [prompt].
  const new({
    required this.seq,
    this.prompt,
    this.parts = const [],
    this.usage,
    this.end,
    this.startedAt,
    this.endedAt,
  });

  /// The place of the prompt in the session; 0 for what came before the first.
  final int seq;

  /// What the person wrote; null for what came without a prompt.
  final String? prompt;

  /// What the agent did, in order.
  final List<Part> parts;

  /// What it cost so far.
  final SessionEventUsage? usage;

  /// How it ended; null while it goes on.
  final TurnOutcome? end;

  /// When it started.
  final DateTime? startedAt;

  /// When it ended.
  final DateTime? endedAt;

  /// The same turn with [parts].
  Turn withParts(List<Part> parts) => Turn(
    seq: seq,
    prompt: prompt,
    parts: parts,
    usage: usage,
    end: end,
    startedAt: startedAt,
    endedAt: endedAt,
  );

  /// The same turn with its [usage] so far.
  Turn costing(SessionEventUsage usage) => Turn(
    seq: seq,
    prompt: prompt,
    parts: parts,
    usage: usage,
    end: end,
    startedAt: startedAt,
    endedAt: endedAt,
  );

  /// The same turn, ended.
  Turn ended(TurnOutcome end, DateTime? at) => Turn(
    seq: seq,
    prompt: prompt,
    parts: parts,
    usage: usage,
    end: end,
    startedAt: startedAt,
    endedAt: at,
  );
}
