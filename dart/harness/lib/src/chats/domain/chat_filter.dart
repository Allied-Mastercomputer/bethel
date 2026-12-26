import 'package:allied_harness/src/chats/domain/chat_status.dart';
import 'package:allied_harness_api/allied_harness_api.dart';

/// What narrows the list of chats.
enum ChatFilter {
  /// The agent works.
  running,

  /// The agent waits for the person.
  waiting,

  /// The person pinned it.
  pinned,

  /// It was made from another chat.
  forked;

  /// Whether [row] passes.
  bool fits(SessionRow row) => switch (this) {
    running => ChatStatus.of(row) == ChatStatus.running,
    waiting => ChatStatus.of(row) == ChatStatus.waiting,
    pinned => row.pinned,
    forked => row.forked != null,
  };
}
