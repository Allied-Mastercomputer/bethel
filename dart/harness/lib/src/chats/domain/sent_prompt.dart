import 'package:allied_harness/src/chats/domain/transcript.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// A prompt that is shown at once, before the host tells of it.
@immutable
final class SentPrompt {
  /// The [text] sent as [request] after [after] events.
  const new({
    required this.request,
    required this.text,
    required this.after,
    this.when = Delivery.steer,
    this.failed = false,
  });

  /// The name of the sending. Sending again under the same name is safe: the
  /// host takes it once.
  final RequestId request;

  /// What the person wrote.
  final String text;

  /// How long the chat was when it was sent; its own event comes later.
  final int after;

  /// When the agent reads it.
  final Delivery when;

  /// Whether it did not reach the host.
  final bool failed;

  /// The same prompt, [failed] or on its way again.
  SentPrompt marked({required bool failed}) => SentPrompt(
    request: request,
    text: text,
    after: after,
    when: when,
    failed: failed,
  );

  /// Those of [sent] that [transcript] does not tell of yet. A turn answers for
  /// one prompt only, in order; a failed one stays until the person acts.
  static List<SentPrompt> open(List<SentPrompt> sent, Transcript transcript) {
    final told = <int>{};
    return [
      for (final prompt in sent)
        if (prompt.failed || !_take(prompt, transcript, told)) prompt,
    ];
  }

  static bool _take(SentPrompt sent, Transcript transcript, Set<int> told) {
    for (final turn in transcript.turns) {
      if (turn.seq > sent.after &&
          turn.prompt == sent.text &&
          told.add(turn.seq)) {
        return true;
      }
    }
    return false;
  }
}
