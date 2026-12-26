import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';

/// Makes the chats of the host a client is connected to.
typedef ChatsConnector = ChatRepository Function(Remote client);

/// The chats of the host. Each call throws an `ApiException` when it fails.
abstract interface class ChatRepository {
  /// The chats, the pinned first and then the latest changed: those whose title
  /// fits [query], a page from [cursor]. The [archived] ones are a list of
  /// their own.
  Future<PageForSessionRow> list({
    String? query,
    Cursor? cursor,
    bool archived = false,
  });

  /// Tells that a chat of the list changed, whoever changed it.
  Stream<void> get changes;

  /// Opens an idle chat called [title] that works in [workspace], or in none.
  /// Its first turn runs with [settings], or with what the host picks.
  Future<SessionRow> open(
    String title, {
    WorkspaceId? workspace,
    SessionSettings? settings,
  });

  /// The chat [id] now, and again after each change. After a lost connection it
  /// begins anew with all that was said.
  Stream<Conversation> follow(SessionId id);

  /// Sends [text]. [request] names the sending: the host takes one that comes
  /// twice only once.
  Future<void> prompt(
    SessionId id,
    String text, {
    required Delivery when,
    required RequestId request,
  });

  /// Stops the turn in flight.
  Future<void> cancel(SessionId id);

  /// Runs the last prompt again after a turn that failed or was stopped.
  Future<void> retry(SessionId id);

  /// Allows or denies the tool [call].
  Future<void> approve(
    SessionId id,
    CallId call, {
    required bool allow,
    ApprovalScope scope = ApprovalScope.once,
  });

  /// Answers [question].
  Future<void> answer(SessionId id, QuestionId question, String text);

  /// Changes the text of a prompt that waits.
  Future<void> editQueued(SessionId id, QueueId prompt, String text);

  /// Sends a prompt that waits now.
  Future<void> sendQueued(SessionId id, QueueId prompt);

  /// Puts a prompt that waits before the prompt [before]; last without one.
  Future<void> moveQueued(SessionId id, QueueId prompt, {QueueId? before});

  /// Drops a prompt that waits.
  Future<void> removeQueued(SessionId id, QueueId prompt);

  /// The models, efforts and modes the chat may run with.
  Future<SessionChoices> choices(SessionId id);

  /// The same for a chat that is not there yet and will work in [workspace], or
  /// in none.
  Future<SessionChoices> choicesForNew({WorkspaceId? workspace});

  /// Sets what the next turns run with.
  Future<SessionSettings> configure(SessionId id, SessionSettings settings);

  /// What the chat has used.
  Future<SessionUsage> usage(SessionId id);

  /// Opens a chat called [title] that holds what [id] holds.
  Future<SessionRow> fork(SessionId id, String title);

  /// Calls the chat [title].
  Future<void> rename(SessionId id, String title);

  /// Keeps the chat at the top of the list, or not.
  Future<void> pin(SessionId id, {required bool pinned});

  /// Puts the chat away, or takes it back into the list. It keeps all that was
  /// said, and its next prompt takes it back by itself.
  Future<void> archive(SessionId id, {required bool archived});

  /// Marks the chat read or unread.
  Future<void> mark(SessionId id, {required bool unread});

  /// Removes the chat with all that was said.
  Future<void> delete(SessionId id);
}
