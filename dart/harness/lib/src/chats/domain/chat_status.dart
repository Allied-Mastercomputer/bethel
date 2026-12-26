import 'package:allied_harness_api/allied_harness_api.dart';

/// What a chat signals in the list, the most pressing first.
enum ChatStatus {
  /// The agent waits for the person.
  waiting,

  /// The agent works.
  running,

  /// There is an answer the person has not seen.
  unread,

  /// Nothing.
  quiet;

  /// Whether no turn is on: the host neither works nor waits.
  bool get rests => this == unread || this == quiet;

  /// What [row] signals.
  static ChatStatus of(SessionRow row) {
    if (row.waiting != null || row.info.state == SessionState.waiting) {
      return waiting;
    }
    if (row.info.state == SessionState.running) return running;
    return row.unread ? unread : quiet;
  }
}
