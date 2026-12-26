import 'package:allied_harness/src/chats/data/chat_drafts.dart';
import 'package:allied_harness/src/chats/data/transcript_folder.dart';
import 'package:allied_harness/src/chats/domain/conversation.dart';
import 'package:allied_harness/src/chats/domain/send_mode.dart';
import 'package:allied_harness/src/chats/view_models/chat_view_model.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const id = SessionId('s');
  late FakeChats chats;
  late ChatDrafts drafts;
  late TranscriptFolder folder;

  setUp(() {
    chats = FakeChats();
    drafts = ChatDrafts();
    folder = TranscriptFolder();
  });

  Future<void> tell({
    SessionState state = SessionState.idle,
    List<String> prompts = const [],
    bool unread = false,
  }) async {
    folder.add(SessionEventState(state: state));
    for (final text in prompts) {
      folder.add(SessionEventPrompt(text: text));
    }
    chats.talk.add(
      Conversation(
        row: fakeChat('s', unread: unread),
        transcript: folder.transcript,
      ),
    );
    await pumpEventQueue();
  }

  ChatViewModel opened() {
    final chat = ChatViewModel(id, chats: chats, drafts: drafts);
    addTearDown(chat.dispose);
    return chat;
  }

  test('a prompt shows at once and gives way to its turn', () async {
    final chat = opened();
    await tell();
    await chat.send(' go ');
    expect(chats.asked, ['prompt s steer go']);
    expect(chat.sent.single.text, 'go');
    await tell(prompts: ['go']);
    expect(chat.sent, isEmpty);
  });

  test('the same words said before do not answer for a new prompt', () async {
    final chat = opened();
    await tell(prompts: ['go']);
    await chat.send('go');
    await tell();
    expect(chat.sent, hasLength(1));
  });

  test('a prompt that failed is sent again under its name', () async {
    final chat = opened();
    await tell();
    chats.broken = true;
    await chat.send('go');
    expect(chat.sent.single.failed, isTrue);
    chats.broken = false;
    await chat.resend(chat.sent.single);
    expect(chat.sent.single.failed, isFalse);
    expect(chats.requests, hasLength(2));
    expect(chats.requests.toSet(), hasLength(1));
  });

  test('a prompt for the queue is not lost when it fails', () async {
    final chat = opened();
    await tell(state: SessionState.running);
    chats.broken = true;
    await chat.send('later', mode: SendMode.queue);
    expect(chat.sent.single.failed, isTrue);
    chats.broken = false;
    await chat.resend(chat.sent.single);
    expect(chats.asked.last, 'prompt s queue later');
    expect(chat.sent, isEmpty);
  });

  test('an interruption stops the turn, then queues', () async {
    final chat = opened();
    await tell(state: SessionState.running);
    await chat.send('no, this', mode: SendMode.interrupt);
    expect(chats.asked, ['cancel s', 'prompt s queue no, this']);
  });

  test('a chat is marked read once', () async {
    opened();
    await tell(unread: true);
    await tell(unread: true);
    expect(chats.asked, ['mark s false']);
  });

  test('a draft is kept until it is sent', () async {
    final chat = opened();
    await tell();
    chat.write('half a tho');
    expect(opened().draft, 'half a tho');
    await chat.send('a thought');
    expect(chat.draft, isEmpty);
  });
}
