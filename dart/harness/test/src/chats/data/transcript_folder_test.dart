import 'package:allied_harness/src/chats/data/transcript_folder.dart';
import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/transcript.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter_test/flutter_test.dart';

Transcript _fold(List<Map<String, Object?>> events) {
  final folder = TranscriptFolder();
  events.map(SessionEvent.fromJson).forEach(folder.add);
  return folder.transcript;
}

void main() {
  test('pieces join, and a tool gets its output and its result', () {
    final turn = _fold([
      {'type': 'prompt', 'text': 'go'},
      {'type': 'text', 'text': 'a'},
      {'type': 'text', 'text': 'b'},
      {'type': 'tool_call', 'call': 1, 'name': 'read', 'detail': 'x'},
      {'type': 'tool_output', 'call': 1, 'text': 'line 1'},
      {'type': 'tool_output', 'call': 1, 'text': 'line 2'},
      {'type': 'tool_done', 'call': 1, 'outcome': 'ok', 'text': 'done'},
      {
        'type': 'turn_end',
        'outcome': {'outcome': 'done'},
      },
    ]).turns.single;
    expect((turn.seq, turn.prompt), (1, 'go'));
    expect(turn.end, isA<TurnOutcomeDone>());
    final [text as TextPart, tool as ToolPart] = turn.parts;
    expect((text.seq, text.text), (2, 'ab'));
    expect((tool.seq, tool.name, tool.detail), (4, 'read', 'x'));
    expect(tool.output, 'line 1\nline 2');
    expect((tool.outcome, tool.result), (ToolOutcome.ok, 'done'));
  });

  test('an answer closes its approval or its question', () {
    final transcript = _fold([
      {'type': 'prompt', 'text': 'go'},
      {'type': 'approval', 'call': 2, 'name': 'change', 'detail': 'd'},
      {
        'type': 'question',
        'id': 4,
        'text': 'q',
        'options': ['a', 'b'],
      },
      {'type': 'approved', 'call': 2, 'allow': false},
      {'type': 'answered', 'id': 4, 'text': 'b'},
    ]);
    final [approval as ApprovalPart, question as QuestionPart] =
        transcript.turns.single.parts;
    expect(approval.allowed, isFalse);
    expect(question.answer, 'b');
    expect(transcript.waiting, isEmpty);
  });

  test('open requests wait in the order they were asked', () {
    final transcript = _fold([
      {'type': 'prompt', 'text': 'go'},
      {'type': 'question', 'id': 4, 'text': 'a?', 'options': <String>[]},
      {'type': 'answered', 'id': 4, 'text': 'b'},
      {'type': 'approval', 'call': 2, 'name': 'change', 'detail': 'd'},
      {
        'type': 'question',
        'id': 5,
        'text': 'c?',
        'options': ['x'],
      },
    ]);
    expect(transcript.waiting.map((part) => part.seq), [4, 5]);
  });

  test('a turn starts after an ended one, and before any prompt', () {
    final transcript = _fold([
      {'type': 'notice', 'level': 'info', 'text': 'hello'},
      {'type': 'state', 'state': 'running'},
      {'type': 'prompt', 'text': 'one'},
      {
        'type': 'turn_end',
        'outcome': {'outcome': 'cancelled'},
      },
      {'type': 'text', 'text': 'late'},
    ]);
    expect(transcript.state, SessionState.running);
    expect(transcript.turns.map((turn) => (turn.seq, turn.prompt)), [
      (0, null),
      (3, 'one'),
      (5, null),
    ]);
  });

  test('an event of a newer host becomes a notice with its name', () {
    final transcript = _fold([
      {'type': 'compacted', 'kept': 3},
    ]);
    final notice = transcript.turns.single.parts.single as NoticePart;
    expect(notice.text, 'compacted');
  });

  test('a turn that did not change is the same object', () {
    final folder = TranscriptFolder()
      ..add(const SessionEventPrompt(text: 'one'))
      ..add(const SessionEventTurnEnd(outcome: TurnOutcomeDone()))
      ..add(const SessionEventPrompt(text: 'two'));
    final before = folder.transcript;
    folder.add(const SessionEventText(text: 'a'));
    final after = folder.transcript;
    expect(after.turns.first, same(before.turns.first));
    expect(after.turns.last, isNot(same(before.turns.last)));
    expect(before.turns.last.parts, isEmpty);
  });
}
