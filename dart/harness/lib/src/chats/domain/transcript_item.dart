import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/turn.dart';
import 'package:meta/meta.dart';

/// One row of the transcript, so that a long turn is built piece by piece.
@immutable
sealed class TranscriptItem {
  const new(this.turn);

  /// The turn it belongs to.
  final Turn turn;

  /// The rows of [turn]. Changes to files that follow each other share a row.
  static List<TranscriptItem> of(Turn turn) {
    final items = <TranscriptItem>[
      if (turn.prompt case final prompt?) PromptItem(turn, prompt),
    ];
    var changes = <DiffPart>[];
    for (final part in turn.parts) {
      if (part is DiffPart) {
        if (changes.isEmpty) items.add(ChangesItem(turn, changes));
        changes.add(part);
      } else {
        changes = <DiffPart>[];
        items.add(PartItem(turn, part));
      }
    }
    return items..add(EndItem(turn));
  }

  /// What tells the row from the others of its chat.
  String get key;
}

/// What the person wrote.
final class PromptItem extends TranscriptItem {
  /// The prompt [text] of a turn.
  const new(super.turn, this.text);

  /// The words.
  final String text;

  @override
  String get key => 'prompt ${turn.seq}';
}

/// One thing the agent did.
final class PartItem extends TranscriptItem {
  /// The row of [part].
  const new(super.turn, this.part);

  /// What it did.
  final Part part;

  /// Whether the agent is still at it.
  bool get live => turn.end == null && identical(turn.parts.last, part);

  @override
  String get key => 'part ${part.seq}';
}

/// Files the agent changed, one after the other.
final class ChangesItem extends TranscriptItem {
  /// The row of [changes].
  const new(super.turn, this.changes);

  /// The changes.
  final List<DiffPart> changes;

  @override
  String get key => 'part ${changes.first.seq}';
}

/// How the turn ended, or that it goes on.
final class EndItem extends TranscriptItem {
  /// The end of a turn.
  const new(super.turn);

  @override
  String get key => 'end ${turn.seq}';
}
