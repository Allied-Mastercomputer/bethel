import 'package:allied_harness_api/allied_harness_api.dart';

/// What the person has written and not sent, by chat, for as long as the app
/// runs.
class ChatDrafts {
  final Map<SessionId, String> _drafts = {};

  /// The draft of [id]; empty when there is none.
  String of(SessionId id) => _drafts[id] ?? '';

  /// Keeps [text] for [id].
  void keep(SessionId id, String text) {
    if (text.isEmpty) {
      _drafts.remove(id);
    } else {
      _drafts[id] = text;
    }
  }
}
