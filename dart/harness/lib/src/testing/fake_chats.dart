import 'dart:async';

import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';

/// A chat for a test.
SessionRow fakeChat(
  String id, {
  String? title,
  SessionState state = SessionState.idle,
  Waiting? waiting,
  bool pinned = false,
  bool unread = false,
  bool archived = false,
  SessionOrigin? forked,
  String updated = '2026-01-02T10:00:00Z',
}) => SessionRow(
  info: SessionInfo(id: SessionId(id), title: title ?? id, state: state),
  settings: const SessionSettings(),
  usage: const UsageTotals(
    tokens: Tokens(cacheRead: 0, cacheWrite: 0, input: 0, output: 0),
  ),
  waiting: waiting,
  pinned: pinned,
  archived: archived,
  forked: forked,
  unread: unread,
  updated: updated,
);

/// Chats kept in memory; a test sets what they give and reads what was asked.
class FakeChats implements ChatRepository {
  /// The chats there are.
  List<SessionRow> rows = [];

  /// Chats after the first page.
  List<SessionRow> later = [];

  /// Whether every call fails.
  bool broken = false;

  /// What was asked, in words: `pin s1`, `prompt s1 steer go`.
  final List<String> asked = [];

  /// The names of the sendings, in order.
  final List<RequestId> requests = [];

  /// What a followed chat tells.
  final StreamController<Conversation> talk = StreamController.broadcast();

  /// Tells that the list changed.
  final StreamController<void> changed = StreamController.broadcast();

  /// What a chat may run with.
  SessionChoices choice = const SessionChoices(
    defaults: SessionSettings(),
    efforts: Effort.values,
    models: [],
    modes: Mode.values,
  );

  Future<void> _ask(String what) async {
    asked.add(what);
    if (broken) {
      throw const ApiException(ApiException.transportFailed, 'no host');
    }
  }

  @override
  Future<PageForSessionRow> list({
    String? query,
    Cursor? cursor,
    bool archived = false,
  }) async {
    await _ask(['list', if (archived) 'archived', ?query].join(' '));
    if (cursor != null) return PageForSessionRow(items: later);
    return PageForSessionRow(
      items: [
        for (final row in rows)
          if (row.archived == archived)
            if (query == null || row.info.title.contains(query)) row,
      ],
      next: later.isEmpty ? null : const Cursor('next'),
    );
  }

  @override
  Stream<void> get changes => changed.stream;

  @override
  Future<SessionRow> open(
    String title, {
    WorkspaceId? workspace,
    SessionSettings? settings,
  }) async {
    await _ask(['open', title, ?workspace?.value, ?_words(settings)].join(' '));
    final row = fakeChat('new', title: title);
    rows = [row, ...rows];
    return row;
  }

  @override
  Stream<Conversation> follow(SessionId id) => talk.stream;

  @override
  Future<void> prompt(
    SessionId id,
    String text, {
    required Delivery when,
    required RequestId request,
  }) {
    requests.add(request);
    return _ask('prompt ${id.value} ${when.wire} $text');
  }

  @override
  Future<void> cancel(SessionId id) => _ask('cancel ${id.value}');

  @override
  Future<void> retry(SessionId id) => _ask('retry ${id.value}');

  @override
  Future<void> approve(
    SessionId id,
    CallId call, {
    required bool allow,
    ApprovalScope scope = ApprovalScope.once,
  }) => _ask('approve ${id.value} ${call.value} $allow ${scope.wire}');

  @override
  Future<void> answer(SessionId id, QuestionId question, String text) =>
      _ask('answer ${id.value} ${question.value} $text');

  @override
  Future<void> editQueued(SessionId id, QueueId prompt, String text) =>
      _ask('edit ${id.value} ${prompt.value} $text');

  @override
  Future<void> sendQueued(SessionId id, QueueId prompt) =>
      _ask('send ${id.value} ${prompt.value}');

  @override
  Future<void> moveQueued(SessionId id, QueueId prompt, {QueueId? before}) =>
      _ask('move ${id.value} ${prompt.value} ${before?.value}');

  @override
  Future<void> removeQueued(SessionId id, QueueId prompt) =>
      _ask('unqueue ${id.value} ${prompt.value}');

  @override
  Future<SessionChoices> choices(SessionId id) async {
    await _ask('choices ${id.value}');
    return choice;
  }

  @override
  Future<SessionChoices> choicesForNew({WorkspaceId? workspace}) async {
    await _ask(['choices', 'new', ?workspace?.value].join(' '));
    return choice;
  }

  static String? _words(SessionSettings? settings) => settings == null
      ? null
      : '${settings.model} ${settings.effort?.wire} ${settings.mode?.wire}';

  @override
  Future<SessionSettings> configure(
    SessionId id,
    SessionSettings settings,
  ) async {
    await _ask('configure ${id.value} ${_words(settings)}');
    return settings;
  }

  @override
  Future<SessionUsage> usage(SessionId id) async {
    await _ask('usage ${id.value}');
    return const SessionUsage(
      total: UsageTotals(
        tokens: Tokens(cacheRead: 0, cacheWrite: 0, input: 0, output: 0),
      ),
      turns: [],
      compacted: 0,
    );
  }

  @override
  Future<SessionRow> fork(SessionId id, String title) async {
    await _ask('fork ${id.value} $title');
    return fakeChat('fork', title: title);
  }

  @override
  Future<void> rename(SessionId id, String title) =>
      _ask('rename ${id.value} $title');

  @override
  Future<void> pin(SessionId id, {required bool pinned}) =>
      _ask('pin ${id.value} $pinned');

  @override
  Future<void> archive(SessionId id, {required bool archived}) async {
    await _ask('archive ${id.value} $archived');
    rows = [
      for (final row in rows)
        if (row.info.id == id)
          fakeChat(id.value, title: row.info.title, archived: archived)
        else
          row,
    ];
  }

  @override
  Future<void> mark(SessionId id, {required bool unread}) =>
      _ask('mark ${id.value} $unread');

  @override
  Future<void> delete(SessionId id) async {
    await _ask('delete ${id.value}');
    rows = [
      for (final row in rows)
        if (row.info.id != id) row,
    ];
  }
}
