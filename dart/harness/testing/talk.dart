import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/src/chats/data/transcript_folder.dart';
import 'package:allied_harness/testing.dart';
import 'package:allied_harness_api/allied_harness_api.dart';

/// A chat whose events a test tells one after the other.
class Talk {
  /// The chat `s` of [_chats].
  new(this._chats);

  final FakeChats _chats;
  final TranscriptFolder _folder = TranscriptFolder();

  /// Tells [events] at once, with the prompts that wait in [queue].
  void tell(List<SessionEvent> events, {List<String> queue = const []}) {
    events.forEach(_folder.add);
    _chats.talk.add(
      Conversation(
        row: fakeChat('s', title: 'Plan'),
        transcript: _folder.transcript,
        queue: [
          for (final (index, text) in queue.indexed)
            QueuedPrompt(attachments: const [], id: QueueId(index), text: text),
        ],
      ),
    );
  }
}
