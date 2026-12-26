import 'dart:async';

import 'package:allied_harness/src/chats/data/chat_drafts.dart';
import 'package:allied_harness/src/chats/data/chat_repository.dart';
import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/send_mode.dart';
import 'package:allied_harness/src/chats/domain/sent_prompt.dart';
import 'package:allied_harness/src/chats/domain/transcript.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:flutter/foundation.dart';

/// One chat: what was said, what waits for the person, and all they can do.
class ChatViewModel extends ChangeNotifier {
  /// The chat [id] of [_chats]; it is followed until the view model goes.
  new(this.id, {required this._chats, required this._drafts}) {
    _following = _chats
        .follow(id)
        .listen(
          _take,
          onError: (Object _) {
            _lost = true;
            _tell();
          },
        );
  }

  /// The chat.
  final SessionId id;

  final ChatRepository _chats;
  final ChatDrafts _drafts;
  late final StreamSubscription<Conversation> _following;

  Conversation? _chat;
  List<SentPrompt> _sent = const [];

  /// The requests the person put off.
  final Set<int> _later = {};

  /// The requests whose answer is on its way.
  final Set<int> _answering = {};
  bool _lost = false;
  bool _refused = false;
  bool _seen = false;
  bool _disposed = false;

  /// The chat; null until the host has told of it.
  Conversation? get chat => _chat;

  /// What was said.
  Transcript get transcript => _chat?.transcript ?? const Transcript();

  /// Its title.
  String get title => transcript.info?.title ?? _chat?.row.info.title ?? '';

  /// Whether a turn goes on.
  bool get busy => transcript.busy;

  /// The prompts that wait for the turn to end.
  List<QueuedPrompt> get queue => _chat?.queue ?? const [];

  /// The prompts the host has not told of yet.
  List<SentPrompt> get sent => _sent;

  /// Whether the host no longer knows the chat, or refuses to show it.
  bool get lost => _lost;

  /// Whether the last act did not work.
  bool get refused => _refused;

  /// What is written and not sent.
  String get draft => _drafts.of(id);

  /// The request the person answers now: the first that waits and was not put
  /// off.
  Part? get request => transcript.waiting
      .where((part) => !_later.contains(part.seq))
      .firstOrNull;

  /// How many requests wait, put off or not.
  int get waiting => transcript.waiting.length;

  /// Puts [part] off without answering; the agent goes on waiting.
  void putOff(Part part) {
    _later.add(part.seq);
    _tell();
  }

  /// Brings back what was put off.
  void takeUp() {
    _later.clear();
    _tell();
  }

  /// Whether the answer to [part] is on its way.
  bool isAnswering(Part part) => _answering.contains(part.seq);

  void _take(Conversation chat) {
    _chat = chat;
    _lost = false;
    _sent = SentPrompt.open(_sent, chat.transcript);
    if (chat.row.unread && !_seen) {
      _seen = true;
      unawaited(_chats.mark(id, unread: false).catchError((Object _) {}));
    }
    _tell();
  }

  /// Keeps what is written, for when the person comes back.
  void write(String text) => _drafts.keep(id, text);

  /// Sends [text]; [mode] matters only while a turn goes on.
  Future<void> send(String text, {SendMode mode = SendMode.steer}) async {
    final words = text.trim();
    if (words.isEmpty) return;
    _drafts.keep(id, '');
    final joins = !busy || mode == SendMode.steer;
    if (busy && mode == SendMode.interrupt) await stop();
    await _deliver(
      SentPrompt(
        request: RequestId(newRequestId()),
        text: words,
        after: transcript.length,
        // queued, so that it cannot join the turn that is being stopped
        when: joins ? Delivery.steer : Delivery.queue,
      ),
    );
  }

  /// Sends a prompt again that did not reach the host.
  Future<void> resend(SentPrompt prompt) => _deliver(prompt);

  /// Forgets a prompt that did not reach the host.
  void drop(SentPrompt prompt) {
    _sent = [
      for (final other in _sent)
        if (other.request != prompt.request) other,
    ];
    _tell();
  }

  Future<void> _deliver(SentPrompt prompt) async {
    if (prompt.when == Delivery.queue) {
      // the queue shows it
      drop(prompt);
    } else {
      _mark(prompt.marked(failed: false));
    }
    try {
      await _chats.prompt(
        id,
        prompt.text,
        when: prompt.when,
        request: prompt.request,
      );
    } on ApiException {
      _mark(prompt.marked(failed: true));
    }
  }

  void _mark(SentPrompt prompt) {
    final known = _sent.any((other) => other.request == prompt.request);
    _sent = [
      for (final other in _sent)
        if (other.request == prompt.request) prompt else other,
      if (!known) prompt,
    ];
    _tell();
  }

  /// Stops the turn.
  Future<void> stop() => _act(() => _chats.cancel(id));

  /// Runs the last prompt again after a turn that failed or was stopped.
  Future<void> retry() => _act(() => _chats.retry(id));

  /// Allows or denies what [part] asks for.
  Future<void> approve(
    ApprovalPart part, {
    required bool allow,
    ApprovalScope scope = ApprovalScope.once,
  }) => _reply(
    part,
    () => _chats.approve(id, part.call, allow: allow, scope: scope),
  );

  /// Answers the question [part].
  Future<void> answer(QuestionPart part, String text) =>
      _reply(part, () => _chats.answer(id, part.id, text));

  Future<void> _reply(Part part, Future<void> Function() reply) async {
    if (!_answering.add(part.seq)) return;
    _tell();
    await _act(reply);
    _answering.remove(part.seq);
    _tell();
  }

  /// Changes a prompt that waits.
  Future<void> editQueued(QueuedPrompt prompt, String text) =>
      _act(() => _chats.editQueued(id, prompt.id, text));

  /// Sends a prompt that waits now.
  Future<void> sendQueued(QueuedPrompt prompt) =>
      _act(() => _chats.sendQueued(id, prompt.id));

  /// Lets the prompt before or after [prompt] change places with it.
  Future<void> moveQueued(QueuedPrompt prompt, {required bool later}) {
    final at = queue.indexWhere((other) => other.id == prompt.id);
    final before = later ? at + 2 : at - 1;
    if (at < 0 || before < 0) return Future.value();
    return _act(
      () => _chats.moveQueued(
        id,
        prompt.id,
        before: before < queue.length ? queue[before].id : null,
      ),
    );
  }

  /// Drops a prompt that waits.
  Future<void> removeQueued(QueuedPrompt prompt) =>
      _act(() => _chats.removeQueued(id, prompt.id));

  /// The person has read that the last act did not work.
  void forgive() {
    _refused = false;
    _tell();
  }

  Future<void> _act(Future<void> Function() act) async {
    try {
      await act();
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
    unawaited(_following.cancel());
    super.dispose();
  }
}
