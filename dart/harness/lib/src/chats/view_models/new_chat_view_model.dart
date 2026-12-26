import 'dart:async';

import 'package:allied_harness/src/chats/data/chat_drafts.dart';
import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/domain/first_title.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter/foundation.dart';

/// A chat that is not there yet: it is opened by its first message.
class NewChatViewModel extends ChangeNotifier {
  /// A new chat among [_chats] that will work in [workspace], or in none.
  new({required this._chats, required this._drafts, this.workspace}) {
    unawaited(_load());
  }

  /// The workspace the chat will work in.
  final WorkspaceId? workspace;

  final ChatRepository _chats;
  final ChatDrafts _drafts;

  SessionSettings _settings = const SessionSettings();
  SessionChoices? _choices;
  bool _starting = false;
  bool _refused = false;
  bool _disposed = false;

  /// What the person picked for the first turn; the host picks the rest.
  SessionSettings get settings => _settings;

  /// What the chat may run with; null until the host has told.
  SessionChoices? get choices => _choices;

  /// Sets what the first turn runs with.
  void configure(SessionSettings settings) {
    _settings = settings;
    notifyListeners();
  }

  Future<void> _load() async {
    try {
      _choices = await _chats.choicesForNew(workspace: workspace);
    } on ApiException {
      // the chat opens with what the host picks
      return;
    }
    if (!_disposed) notifyListeners();
  }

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
      final picked =
          (_settings.model ?? _settings.effort ?? _settings.mode) != null;
      final row = await _chats.open(
        firstTitle(text),
        workspace: workspace,
        settings: picked ? _settings : null,
      );
      final id = row.info.id;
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
