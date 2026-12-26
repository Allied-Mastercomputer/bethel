import 'dart:async';

import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter/foundation.dart';

/// What a chat runs with and what it has used.
class ChatDetailsViewModel extends ChangeNotifier {
  /// The details of [row]; they start loading at once.
  new(this.row, {required this._chats})
    : _settings = row.settings,
      _title = row.info.title {
    unawaited(load());
  }

  /// The chat.
  final SessionRow row;

  final ChatRepository _chats;

  SessionSettings _settings;
  String _title;
  SessionChoices? _choices;
  SessionUsage? _usage;
  bool _refused = false;
  bool _disposed = false;

  SessionId get _id => row.info.id;

  /// What the next turns run with.
  SessionSettings get settings => _settings;

  /// The chat's title.
  String get title => _title;

  /// What it may run with; null until the host has told.
  SessionChoices? get choices => _choices;

  /// What it has used; null until the host has told.
  SessionUsage? get usage => _usage;

  /// Whether the last act did not work.
  bool get refused => _refused;

  /// Reads the choices and the use.
  Future<void> load() async {
    await Future.wait([
      _act(() async => _choices = await _chats.choices(_id)),
      _act(() async => _usage = await _chats.usage(_id)),
    ]);
  }

  /// Sets the model; the rest stays.
  Future<void> setModel(String model) => _configure(
    SessionSettings(
      model: model,
      effort: _settings.effort,
      mode: _settings.mode,
    ),
  );

  /// Sets how hard it thinks; the rest stays.
  Future<void> setEffort(Effort effort) => _configure(
    SessionSettings(
      model: _settings.model,
      effort: effort,
      mode: _settings.mode,
    ),
  );

  /// Sets what it may do without asking; the rest stays.
  Future<void> setMode(Mode mode) => _configure(
    SessionSettings(
      model: _settings.model,
      effort: _settings.effort,
      mode: mode,
    ),
  );

  Future<void> _configure(SessionSettings settings) => _act(() async {
    _settings = await _chats.configure(_id, settings);
  });

  /// Calls the chat [title].
  Future<void> rename(String title) => _act(() async {
    await _chats.rename(_id, title);
    _title = title;
  });

  /// Opens a chat called [title] that goes on from this one; null when it did
  /// not work.
  Future<SessionRow?> fork(String title) async {
    SessionRow? forked;
    await _act(() async => forked = await _chats.fork(_id, title));
    return forked;
  }

  Future<void> _act(Future<void> Function() act) async {
    _refused = false;
    try {
      await act();
    } on ApiException {
      _refused = true;
    }
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
