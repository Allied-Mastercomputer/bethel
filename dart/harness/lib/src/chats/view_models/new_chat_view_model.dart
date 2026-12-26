import 'package:allied_harness/src/chats/data/chat_drafts.dart';
import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/domain/first_title.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter/foundation.dart';

/// A chat that is not there yet: it is opened by its first message.
class NewChatViewModel extends ChangeNotifier {
  /// A new chat among [_chats].
  new({required this._chats, required this._drafts});

  final ChatRepository _chats;
  final ChatDrafts _drafts;

  bool _starting = false;
  bool _refused = false;
  bool _disposed = false;

  /// Whether the first message is on its way.
  bool get starting => _starting;

  /// Whether the chat could not be opened.
  bool get refused => _refused;

  /// Opens a chat with [text] and gives its name; null when it did not work or
  /// one is being opened. A message that does not arrive becomes the draft of
  /// the chat.
  Future<SessionId?> start(String text) async {
    if (_starting || text.trim().isEmpty) return null;
    _starting = true;
    _refused = false;
    notifyListeners();
    try {
      final id = (await _chats.open(firstTitle(text))).info.id;
      try {
        await _chats.prompt(
          id,
          text.trim(),
          when: Delivery.steer,
          request: RequestId(newRequestId()),
        );
      } on ApiException {
        _drafts.keep(id, text);
      }
      return id;
    } on ApiException {
      _refused = true;
      return null;
    } finally {
      _starting = false;
      if (!_disposed) notifyListeners();
    }
  }

  /// The person has read that it did not work.
  void forgive() {
    _refused = false;
    notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
