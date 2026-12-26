import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/chats/domain/transcript.dart';
import 'package:allied_harness/src/chats/domain/turn.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:allied_remote/codec.dart';

/// Folds the events of a session, in order from its first, into turns.
///
/// Pieces of text and of thinking that follow each other join into one part; a
/// tool's output and an answer change the part they belong to. An event this
/// version does not know becomes a notice with its name. A turn that did not
/// change stays the same object, so that its widget is not built again.
class TranscriptFolder {
  /// A folder for the session [_info], before its first event.
  new([this._info]) : _state = _info?.state ?? SessionState.idle;

  SessionInfo? _info;
  SessionState _state;
  final List<Turn> _turns = [];

  /// The place of the last event: its position in the session, from 1.
  int _seq = 0;

  /// The chat after the events so far.
  Transcript get transcript => Transcript(
    info: _info,
    state: _state,
    turns: List.unmodifiable(_turns),
    length: _seq,
  );

  /// Takes the next [event], recorded [at].
  void add(SessionEvent event, {Timestamp? at}) {
    _seq++;
    final time = at == null ? null : DateTime.tryParse(at.value);
    switch (event) {
      case SessionEventAttached(:final info):
        _info = info;
        _state = info.state;
      case SessionEventState(:final state):
        _state = state;
      case SessionEventPrompt(:final text):
        _turns.add(Turn(seq: _seq, prompt: text, startedAt: time));
      case SessionEventText(:final text):
        _grow(time, text, thinking: false);
      case SessionEventThinking(:final text):
        _grow(time, text, thinking: true);
      case SessionEventToolCall(:final call, :final name, :final detail):
        _append(time, ToolPart(_seq, call: call, name: name, detail: detail));
      case SessionEventToolOutput(:final call, :final text):
        _change<ToolPart>((p) => p.call == call, (p) => p.writing(text));
      case SessionEventToolDone(:final call, :final outcome, :final text):
        _change<ToolPart>((p) => p.call == call, (p) => p.ended(outcome, text));
      case SessionEventDiff(:final path, :final lines):
        _append(time, DiffPart(_seq, path: path, lines: lines));
      case SessionEventApproval():
        _append(
          time,
          ApprovalPart(
            _seq,
            call: event.call,
            name: event.name,
            detail: event.detail,
            reason: event.reason,
            canAlways: event.always ?? false,
          ),
        );
      case SessionEventApproved(:final call, :final allow):
        _change<ApprovalPart>(
          (p) => p.call == call,
          (p) => p.answered(allowed: allow),
        );
      case SessionEventQuestion(:final id, :final text, :final options):
        _append(time, QuestionPart(_seq, id: id, text: text, options: options));
      case SessionEventAnswered(:final id, :final text):
        _change<QuestionPart>((p) => p.id == id, (p) => p.answeredWith(text));
      case SessionEventUsage():
        _turn(time);
        _turns.last = _turns.last.costing(event);
      case SessionEventCompacting():
        break;
      case SessionEventCompactFailed(:final error):
        _append(time, NoticePart(_seq, level: Level.warn, text: error));
      case SessionEventCompacted(:final reason, :final summary):
        _append(time, CompactedPart(_seq, reason: reason, summary: summary));
      case SessionEventNotice(:final level, :final text):
        _append(time, NoticePart(_seq, level: level, text: text));
      case SessionEventTurnEnd(:final outcome):
        _turn(time);
        _turns.last = _turns.last.ended(outcome, time);
      case SessionEventUnrecognized(:final value):
        final name = readFields(value).read('type', readText);
        _append(time, NoticePart(_seq, level: Level.info, text: name));
    }
  }

  /// Sees to it that the last turn is one that goes on.
  void _turn(DateTime? time) {
    if (_turns.isEmpty) {
      _turns.add(Turn(seq: 0, startedAt: time));
    } else if (_turns.last.end != null) {
      _turns.add(Turn(seq: _seq, startedAt: time));
    }
  }

  void _append(DateTime? time, Part part) {
    _turn(time);
    _turns.last = _turns.last.withParts([..._turns.last.parts, part]);
  }

  void _grow(DateTime? time, String text, {required bool thinking}) {
    _turn(time);
    final parts = _turns.last.parts;
    final grown = switch (parts.lastOrNull) {
      TextPart(:final seq, text: final before) when !thinking => TextPart(
        seq,
        before + text,
      ),
      ThinkingPart(:final seq, text: final before) when thinking =>
        ThinkingPart(seq, before + text),
      _ => null,
    };
    _turns.last = _turns.last.withParts(
      grown == null
          ? [
              ...parts,
              if (thinking) ThinkingPart(_seq, text) else TextPart(_seq, text),
            ]
          : [...parts.take(parts.length - 1), grown],
    );
  }

  /// Changes the last part of type [P] in the last turn that [fits].
  void _change<P extends Part>(
    bool Function(P part) fits,
    P Function(P part) change,
  ) {
    if (_turns.isEmpty) return;
    final parts = [..._turns.last.parts];
    final at = parts.lastIndexWhere((part) => part is P && fits(part));
    if (at < 0) return;
    parts[at] = change(parts[at] as P);
    _turns.last = _turns.last.withParts(parts);
  }
}
