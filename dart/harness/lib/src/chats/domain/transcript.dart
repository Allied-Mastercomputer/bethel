import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/turn.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// A chat as its screen shows it.
@immutable
final class Transcript {
  /// The [turns] of the session [info] in [state].
  const new({this.info, this.state = SessionState.idle, this.turns = const []});

  /// The session; null before it is known.
  final SessionInfo? info;

  /// What the session does now.
  final SessionState state;

  /// The turns, oldest first.
  final List<Turn> turns;

  /// The approvals and questions that wait for the person, in the order the
  /// agent asked. The first is answered first.
  List<Part> get waiting => [
    for (final turn in turns)
      for (final part in turn.parts)
        if (part case ApprovalPart(allowed: null) || QuestionPart(answer: null))
          part,
  ];
}
