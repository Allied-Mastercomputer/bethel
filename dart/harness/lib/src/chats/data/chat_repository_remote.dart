import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/data/transcript_folder.dart';
import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';

/// The chats of a host over its API.
class ChatRepositoryRemote implements ChatRepository {
  /// The chats of the host behind [remote].
  new(Remote remote)
    : _sessions = HarnessSessionApi(remote),
      _changes = HarnessChangesApi(remote);

  final HarnessSessionApi _sessions;
  final HarnessChangesApi _changes;

  static RequestId _once() => RequestId(newRequestId());

  @override
  Future<PageForSessionRow> list({
    String? query,
    Cursor? cursor,
    bool archived = false,
  }) => _sessions.list(
    SessionListParams(query: query, cursor: cursor, archived: archived),
  );

  @override
  Stream<void> get changes {
    ChangeMark? last;
    return _changes.follow().where((item) {
      final before = last;
      last = item.mark;
      return switch (item.change) {
        // the first item, and again after each reconnect
        HostChangeForChangeNothingReady() =>
          before != null && before != item.mark,
        HostChangeForChangeNothingSession() ||
        HostChangeForChangeNothingSessionGone() => true,
        _ => false,
      };
    });
  }

  @override
  Future<SessionRow> open(
    String title, {
    WorkspaceId? workspace,
    SessionSettings? settings,
  }) => _sessions.open(
    SessionOpenParams(
      requestId: _once(),
      title: title,
      workspace: workspace,
      settings: settings,
    ),
  );

  @override
  Stream<Conversation> follow(SessionId id) {
    var folder = TranscriptFolder();
    SessionRow? row;
    var queue = const <QueuedPrompt>[];
    // a map over the stream and no generator: a generator would hold the
    // stream open until its next item after the person has left the chat
    return _sessions.follow(SessionFollowParams(session: id)).expand((item) {
      switch (item) {
        case SessionFollowItemSnapshot(:final events):
          // the first item, and again after each reconnect: it has everything
          folder = TranscriptFolder(item.row.info);
          for (final Stamped(:event, :at) in events) {
            folder.add(event, at: at);
          }
          row = item.row;
          queue = item.queue;
        case SessionFollowItemEvent(:final event, :final at):
          folder.add(event, at: at);
        case SessionFollowItemQueue(:final items):
          queue = items;
        case SessionFollowItemUnrecognized():
          return const [];
      }
      return [
        if (row case final row?)
          Conversation(row: row, transcript: folder.transcript, queue: queue),
      ];
    });
  }

  @override
  Future<void> prompt(
    SessionId id,
    String text, {
    required Delivery when,
    required RequestId request,
  }) => _sessions.prompt(
    SessionPromptParams(
      session: id,
      text: text,
      when: when,
      requestId: request,
      attachments: const [],
    ),
  );

  @override
  Future<void> cancel(SessionId id) =>
      _sessions.cancel(SessionCancelParams(session: id, requestId: _once()));

  @override
  Future<void> retry(SessionId id) =>
      _sessions.retry(SessionRetryParams(session: id, requestId: _once()));

  @override
  Future<void> approve(
    SessionId id,
    CallId call, {
    required bool allow,
    ApprovalScope scope = ApprovalScope.once,
  }) => _sessions.approve(
    SessionApproveParams(
      session: id,
      call: call,
      allow: allow,
      scope: scope,
      requestId: _once(),
    ),
  );

  @override
  Future<void> answer(SessionId id, QuestionId question, String text) =>
      _sessions.answer(
        SessionAnswerParams(
          session: id,
          question: question,
          text: text,
          requestId: _once(),
        ),
      );

  @override
  Future<void> editQueued(SessionId id, QueueId prompt, String text) =>
      _sessions.queueEdit(
        SessionQueueEditParams(
          session: id,
          id: prompt,
          text: text,
          requestId: _once(),
        ),
      );

  @override
  Future<void> sendQueued(SessionId id, QueueId prompt) => _sessions.queueSend(
    SessionQueueSendParams(session: id, id: prompt, requestId: _once()),
  );

  @override
  Future<void> moveQueued(SessionId id, QueueId prompt, {QueueId? before}) =>
      _sessions.queueMove(
        SessionQueueMoveParams(
          session: id,
          id: prompt,
          before: before,
          requestId: _once(),
        ),
      );

  @override
  Future<void> removeQueued(SessionId id, QueueId prompt) =>
      _sessions.queueRemove(
        SessionQueueRemoveParams(session: id, id: prompt, requestId: _once()),
      );

  @override
  Future<SessionChoices> choices(SessionId id) =>
      _sessions.choices(SessionChoicesParams(session: id));

  @override
  Future<SessionChoices> choicesForNew({WorkspaceId? workspace}) =>
      _sessions.choices(SessionChoicesParams(workspace: workspace));

  @override
  Future<SessionSettings> configure(SessionId id, SessionSettings settings) =>
      _sessions.configure(
        SessionConfigureParams(
          session: id,
          settings: settings,
          requestId: _once(),
        ),
      );

  @override
  Future<SessionUsage> usage(SessionId id) =>
      _sessions.usage(SessionUsageParams(session: id));

  @override
  Future<SessionRow> fork(SessionId id, String title) => _sessions.fork(
    SessionForkParams(session: id, title: title, requestId: _once()),
  );

  @override
  Future<void> rename(SessionId id, String title) => _sessions.rename(
    SessionRenameParams(session: id, title: title, requestId: _once()),
  );

  @override
  Future<void> pin(SessionId id, {required bool pinned}) => _sessions.pin(
    SessionPinParams(session: id, pinned: pinned, requestId: _once()),
  );

  @override
  Future<void> archive(SessionId id, {required bool archived}) =>
      _sessions.archive(
        SessionArchiveParams(
          session: id,
          archived: archived,
          requestId: _once(),
        ),
      );

  @override
  Future<void> mark(SessionId id, {required bool unread}) => _sessions.mark(
    SessionMarkParams(session: id, unread: unread, requestId: _once()),
  );

  @override
  Future<void> delete(SessionId id) =>
      _sessions.delete(SessionDeleteParams(session: id, requestId: _once()));
}
