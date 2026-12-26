import 'dart:async';

import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/domain/chat_filter.dart';
import 'package:allied_harness/src/chats/domain/chat_sections.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter/foundation.dart';

/// The list of chats: what is searched, what is shown, and what is done to one.
class ChatListViewModel extends ChangeNotifier {
  /// The list of [_chats]; it starts loading at once. A search waits [typing]
  /// after the last letter.
  new(
    this._chats, {
    this.now = DateTime.now,
    this.typing = const Duration(milliseconds: 300),
  }) {
    unawaited(load());
  }

  final ChatRepository _chats;

  /// The clock.
  final DateTime Function() now;

  /// How long to wait for the next letter.
  final Duration typing;

  List<SessionRow> _rows = const [];
  Cursor? _next;
  String _query = '';
  final Set<ChatFilter> _filters = {};
  bool _loading = true;
  bool _failed = false;
  bool _refused = false;
  bool _disposed = false;
  Timer? _typed;

  /// Grows with every load, so that an older answer is not taken.
  int _run = 0;

  /// The chats that pass the search and the filters.
  ChatSections get sections => ChatSections.of(
    _rows.where((row) => _filters.every((filter) => filter.fits(row))),
    now: now(),
  );

  /// What is searched.
  String get query => _query;

  /// Whether the first page is on its way and nothing is shown yet.
  bool get loading => _loading && _rows.isEmpty;

  /// Whether the chats could not be read.
  bool get failed => _failed;

  /// Whether the last act on a chat did not work.
  bool get refused => _refused;

  /// Whether there are chats after the last one.
  bool get hasMore => _next != null;

  /// Whether the person narrowed the list.
  bool get narrowed => _query.isNotEmpty || _filters.isNotEmpty;

  /// Whether [filter] is on.
  bool isOn(ChatFilter filter) => _filters.contains(filter);

  /// Turns [filter] on or off.
  void filter(ChatFilter filter, {required bool on}) {
    if (on) {
      _filters.add(filter);
    } else {
      _filters.remove(filter);
    }
    _tell();
  }

  /// Searches for [text] once the person stops typing.
  void search(String text) {
    _query = text.trim();
    _typed?.cancel();
    _typed = Timer(typing, () => unawaited(load()));
    _tell();
  }

  /// Reads the first page.
  Future<void> load() => _read(null);

  /// Reads the next page.
  Future<void> more() async {
    if (_next case final next?) await _read(next);
  }

  Future<void> _read(Cursor? cursor) async {
    final run = ++_run;
    _loading = true;
    _tell();
    try {
      final page = await _chats.list(
        query: _query.isEmpty ? null : _query,
        cursor: cursor,
      );
      if (run != _run) return;
      _rows = [if (cursor != null) ..._rows, ...page.items];
      _next = page.next;
      _failed = false;
    } on ApiException {
      if (run != _run) return;
      _failed = true;
    }
    _loading = false;
    _tell();
  }

  /// Opens a new chat called [title]; null when it did not work.
  Future<SessionRow?> open(String title) async {
    try {
      return await _chats.open(title);
    } on ApiException {
      _refused = true;
      _tell();
      return null;
    }
  }

  /// Pins [row], or lets it go.
  Future<void> pin(SessionRow row) =>
      _act(() => _chats.pin(row.info.id, pinned: !row.pinned));

  /// Removes [row] with all that was said.
  Future<void> delete(SessionRow row) => _act(() => _chats.delete(row.info.id));

  /// The person has read that the last act did not work.
  void forgive() {
    _refused = false;
    _tell();
  }

  Future<void> _act(Future<void> Function() act) async {
    try {
      await act();
      await load();
    } on ApiException {
      _refused = true;
      _tell();
    }
  }

  void _tell() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _typed?.cancel();
    super.dispose();
  }
}
