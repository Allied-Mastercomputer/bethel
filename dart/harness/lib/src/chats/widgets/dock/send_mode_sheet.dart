import 'package:allied_harness/src/chats/domain/send_mode.dart';
import 'package:allied_harness/src/chats/widgets/sheet_rows.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Asks how a prompt is sent while the agent works; null when the person
/// leaves.
Future<SendMode?> askSendMode(BuildContext context) {
  final texts = HarnessLocalizations.of(context);
  return showBottomSheet<SendMode>(
    context: context,
    closeLabel: texts.close,
    builder: (sheet) => BottomSheet(
      title: texts.sendHow,
      children: [
        SheetRows(
          label: texts.sendHow,
          children: [
            for (final (mode, title, detail, icon) in [
              (
                SendMode.steer,
                texts.steer,
                texts.steerHint,
                LucideIcons.arrowRight,
              ),
              (
                SendMode.interrupt,
                texts.interrupt,
                texts.interruptHint,
                LucideIcons.pause,
              ),
              (SendMode.queue, texts.queue, texts.queueHint, LucideIcons.list),
            ])
              ListRow(
                title: Text(title),
                detail: Text(detail),
                leading: Icon(icon),
                opens: false,
                onSelect: () => Navigator.of(sheet).pop(mode),
              ),
          ],
        ),
      ],
    ),
  );
}
