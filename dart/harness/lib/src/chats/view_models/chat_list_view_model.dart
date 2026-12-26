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
    // a host that does not tell of changes still has a list
    _changes = _chats.changes.listen(
      (_) => unawaited(load()),
      onError: (Object _) {},
    );
  }

  final ChatRepository _chats;
  late final StreamSubscription<void> _changes;

  /// The clock.
  final DateTime Function() now;

  /// How long to wait for the next letter.
  final Duration typing;

  List<SessionRow> _rows = const [];
  Cursor? _next;
  String _query = '';
  final Set<ChatFilter> _filters = {};
  bool _archived = false;
  SessionRow? _putAway;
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

  /// Whether the archived chats are shown in place of the others.
  bool get archived => _archived;

  /// The chat that was archived last, to take it back at once.
  SessionRow? get putAway => _putAway;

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

  /// Shows the archived chats, or the others again.
  void showArchived({required bool on}) {
    _archived = on;
    _rows = const [];
    _next = null;
    unawaited(load());
  }

  /// Searches for [text] once the person stops typing.
  void search(String text) {
    _query = text.trim();
    _typed?.cancel();
    _typed = Timer(typing, () => unawaited(_read(shown: 0)));
    _tell();
  }

  /// Reads the list again, as far as it is shown.
  Future<void> load() => _read(shown: _rows.length);

  /// Reads one page more.
  Future<void> more() => _read(shown: _rows.length + 1);

  Future<void> _read({required int shown}) async {
    final run = ++_run;
    _loading = true;
    _tell();
    try {
      final rows = <SessionRow>[];
      Cursor? next;
      do {
        final page = await _chats.list(
          query: _query.isEmpty ? null : _query,
          cursor: next,
          archived: _archived,
        );
        if (run != _run) return;
        rows.addAll(page.items);
        next = page.next;
      } while (next != null && rows.length < shown);
      _rows = rows;
      _next = next;
      _failed = false;
    } on ApiException {
      if (run != _run) return;
      _failed = true;
    }
    _loading = false;
    _tell();
  }

  /// Pins [row], or lets it go.
  Future<void> pin(SessionRow row) =>
      _act(() => _chats.pin(row.info.id, pinned: !row.pinned));

  /// Puts [row] away, or takes it back when it is.
  Future<void> archive(SessionRow row) => _act(() async {
    await _chats.archive(row.info.id, archived: !row.archived);
    _putAway = row.archived ? null : row;
  });

  /// Takes back the chat that was archived last.
  Future<void> undoArchive() async {
    final row = _putAway;
    if (row == null) return;
    forgetArchive();
    await _act(() => _chats.archive(row.info.id, archived: false));
  }

  /// The time to take it back at once is over.
  void forgetArchive() {
    _putAway = null;
    _tell();
  }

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
    unawaited(_changes.cancel());
    super.dispose();
  }
}
