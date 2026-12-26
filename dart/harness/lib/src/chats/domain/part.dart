import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// One piece of a turn, as the transcript shows it.
@immutable
sealed class Part {
  const new(this.seq);

  /// The place in the session of the event that opened it.
  final int seq;
}

/// What the agent says, in markdown.
final class TextPart extends Part {
  /// The [text] said so far.
  const new(super.seq, this.text);

  /// The text.
  final String text;
}

/// What the agent thinks.
final class ThinkingPart extends Part {
  /// The [text] thought so far.
  const new(super.seq, this.text);

  /// The text.
  final String text;
}

/// A tool the agent used.
final class ToolPart extends Part {
  /// The [call] of the tool [name] on [detail].
  const new(
    super.seq, {
    required this.call,
    required this.name,
    required this.detail,
    this.output = '',
    this.result = '',
    this.outcome,
  });

  /// The call.
  final CallId call;

  /// The tool.
  final String name;

  /// The one argument worth showing.
  final String detail;

  /// The lines it wrote while it ran.
  final String output;

  /// What it gave at its end.
  final String result;

  /// How it ended; null while it runs.
  final ToolOutcome? outcome;

  /// The same call with [line] written.
  ToolPart writing(String line) => ToolPart(
    seq,
    call: call,
    name: name,
    detail: detail,
    output: output.isEmpty ? line : '$output\n$line',
    result: result,
    outcome: outcome,
  );

  /// The same call, ended with [outcome] and [result].
  ToolPart ended(ToolOutcome outcome, String result) => ToolPart(
    seq,
    call: call,
    name: name,
    detail: detail,
    output: output,
    result: result,
    outcome: outcome,
  );
}

/// A change to a file.
final class DiffPart extends Part {
  /// The change of [path] in [lines].
  const new(super.seq, {required this.path, required this.lines});

  /// The file.
  final String path;

  /// The lines around the change.
  final List<DiffRow> lines;
}

/// A tool call that needs the person's word.
final class ApprovalPart extends Part {
  /// The wait of [call], which is the tool [name] on [detail].
  const new(
    super.seq, {
    required this.call,
    required this.name,
    required this.detail,
    this.reason,
    this.canAlways = false,
    this.allowed,
  });

  /// The call.
  final CallId call;

  /// The tool.
  final String name;

  /// What it would do.
  final String detail;

  /// Why it asks.
  final String? reason;

  /// Whether the person's word may hold for every later call of the tool in the
  /// chat. The host asks about some tools each time.
  final bool canAlways;

  /// The person's word; null while it waits.
  final bool? allowed;

  /// The same wait, answered.
  ApprovalPart answered({required bool allowed}) => ApprovalPart(
    seq,
    call: call,
    name: name,
    detail: detail,
    reason: reason,
    canAlways: canAlways,
    allowed: allowed,
  );
}

/// A question of the agent.
final class QuestionPart extends Part {
  /// The question [id]; without [options] the answer is free.
  const new(
    super.seq, {
    required this.id,
    required this.text,
    required this.options,
    this.answer,
  });

  /// The question.
  final QuestionId id;

  /// What is asked.
  final String text;

  /// The answers offered.
  final List<String> options;

  /// The person's answer; null while it waits.
  final String? answer;

  /// The same question with [answer].
  QuestionPart answeredWith(String answer) =>
      QuestionPart(seq, id: id, text: text, options: options, answer: answer);
}

/// From here on the agent works from a summary of what was said before.
final class CompactedPart extends Part {
  /// The place where the chat was shortened for [reason].
  const new(super.seq, {required this.reason, this.summary});

  /// Why it was.
  final CompactReason reason;

  /// The summary, in markdown; null when the host does not tell it.
  final String? summary;
}

/// A line of the host, not of the agent.
final class NoticePart extends Part {
  /// The line [text] of [level].
  const new(super.seq, {required this.level, required this.text});

  /// How grave it is.
  final Level level;

  /// The line.
  final String text;
}
