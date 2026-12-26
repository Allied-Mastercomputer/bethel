import 'package:allied_harness/src/chats/domain/chat_status.dart';
import 'package:allied_harness/src/same_day.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// The chats in the order a person looks for them.
@immutable
final class ChatSections {
  /// Three groups.
  const new({
    required this.waiting,
    required this.today,
    required this.earlier,
  });

  /// Sorts [rows] as of [now]; inside a group they keep their order.
  factory of(Iterable<SessionRow> rows, {required DateTime now}) {
    final waiting = <SessionRow>[];
    final today = <SessionRow>[];
    final earlier = <SessionRow>[];
    for (final row in rows) {
      if (ChatStatus.of(row) == ChatStatus.waiting) {
        waiting.add(row);
      } else if (isSameDay(changed(row), now)) {
        today.add(row);
      } else {
        earlier.add(row);
      }
    }
    return ChatSections(waiting: waiting, today: today, earlier: earlier);
  }

  /// The chats that wait for the person.
  final List<SessionRow> waiting;

  /// The others that changed today.
  final List<SessionRow> today;

  /// The rest.
  final List<SessionRow> earlier;

  /// Whether there is none.
  bool get isEmpty => waiting.isEmpty && today.isEmpty && earlier.isEmpty;

  /// When [row] last changed, on the phone's clock.
  static DateTime? changed(SessionRow row) =>
      DateTime.tryParse(row.updated)?.toLocal();
}
