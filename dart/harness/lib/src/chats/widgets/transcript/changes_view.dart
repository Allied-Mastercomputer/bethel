import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The files changed in a row; one opens as a screen of its own.
class ChangesView extends StatelessWidget {
  /// The view of [changes].
  const new({required this.changes, super.key});

  /// The changes.
  final List<DiffPart> changes;

  static int _count(DiffPart change, Change kind) =>
      change.lines.where((line) => line.change == kind).length;

  @override
  Widget build(BuildContext context) {
    final files = {
      for (final change in changes)
        ChangedFile(
          path: change.path,
          added: _count(change, Change.added),
          removed: _count(change, Change.removed),
        ): change,
    };
    return ChangeSummary(
      title: HarnessLocalizations.of(context).filesChanged(files.length),
      files: files.keys.toList(),
      onOpen: (file) => Navigator.of(context).push(
        alliedPageRoute<void>(
          const RouteSettings(),
          (_) => ChangeScreen(change: files[file]!),
        ),
      ),
    );
  }
}

/// The change to one file, line by line.
class ChangeScreen extends StatelessWidget {
  /// The screen of [change].
  const new({required this.change, super.key});

  /// The change.
  final DiffPart change;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final cut = change.path.lastIndexOf('/');
    return Screen.fill(
      label: change.path,
      top: ScreenHeader(
        title: change.path.substring(cut + 1),
        detail: cut < 0 ? null : change.path.substring(0, cut),
        leaveLabel: texts.back,
        onLeave: () => Navigator.of(context).pop(),
      ),
      body: DiffView(
        lines: [
          for (final line in change.lines)
            if (line.change != Change.hunk)
              DiffLine(
                switch (line.change) {
                  Change.added => DiffKind.added,
                  Change.removed => DiffKind.removed,
                  _ => DiffKind.context,
                },
                line.text,
                number: line.new_ ?? line.old,
              ),
        ],
        foldLabel: texts.linesUnchanged,
        addedLabel: texts.lineAdded,
        removedLabel: texts.lineRemoved,
      ),
    );
  }
}
