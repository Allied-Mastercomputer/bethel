import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Asks for a few words in a sheet; null when the person leaves it or writes
/// nothing. [long] words get a field of several lines.
Future<String?> askForWords(
  BuildContext context, {
  required String title,
  required String label,
  required String action,
  required String initial,
  bool long = false,
}) => showBottomSheet<String>(
  context: context,
  closeLabel: HarnessLocalizations.of(context).close,
  builder: (_) => _WordsSheet(
    title: title,
    label: label,
    action: action,
    initial: initial,
    long: long,
  ),
);

class _WordsSheet extends StatefulWidget {
  const new({
    required this.title,
    required this.label,
    required this.action,
    required this.initial,
    required this.long,
  });

  final String title;
  final String label;
  final String action;
  final String initial;
  final bool long;

  @override
  State<_WordsSheet> createState() => _WordsSheetState();
}

class _WordsSheetState extends State<_WordsSheet> {
  late final _words = TextEditingController(text: widget.initial);

  @override
  void dispose() {
    _words.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BottomSheet(
    title: widget.title,
    actions: [
      ListenableBuilder(
        listenable: _words,
        builder: (context, _) {
          final words = _words.text.trim();
          return Button(
            onPressed: words.isEmpty
                ? null
                : () => Navigator.of(context).pop(words),
            child: Text(widget.action),
          );
        },
      ),
    ],
    children: [
      if (widget.long)
        Textarea(label: widget.label, controller: _words, autofocus: true)
      else
        Input(label: widget.label, controller: _words, autofocus: true),
    ],
  );
}
