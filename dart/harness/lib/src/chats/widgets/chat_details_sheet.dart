import 'dart:async';

import 'package:allied_harness/src/chats/view_models/chat_details_view_model.dart';
import 'package:allied_harness/src/chats/widgets/settings_words.dart';
import 'package:allied_harness/src/chats/widgets/sheet_rows.dart';
import 'package:allied_harness/src/chats/widgets/words_sheet.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness/src/l10n/number_words.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// What a chat runs with, what it has used, and what can be done with it.
class ChatDetailsSheet extends StatelessWidget {
  /// The sheet of [details].
  const new({required this.details, required this.onForked, super.key});

  /// The details.
  final ChatDetailsViewModel details;

  /// Opens the chat made from this one.
  final ValueChanged<SessionId> onForked;

  Future<void> _pick<T>(
    BuildContext context, {
    required String title,
    required T? value,
    required List<(T, String, String?)> choices,
    required Future<void> Function(T) onPick,
  }) async {
    final picked = await showBottomSheet<T>(
      context: context,
      closeLabel: HarnessLocalizations.of(context).close,
      builder: (sheet) => BottomSheet(
        title: title,
        children: [
          ChoiceList<T?>(
            label: title,
            value: value,
            onValueChange: (picked) => Navigator.of(sheet).pop(picked),
            children: [
              for (final (choice, name, detail) in choices)
                ChoiceRow<T?>(
                  value: choice,
                  title: Text(name),
                  detail: detail == null ? null : Text(detail),
                ),
            ],
          ),
        ],
      ),
    );
    if (picked != null && picked != value) await onPick(picked);
  }

  Future<void> _rename(BuildContext context) async {
    final texts = HarnessLocalizations.of(context);
    final title = await askForWords(
      context,
      title: texts.rename,
      label: texts.chatName,
      action: texts.save,
      initial: details.title,
    );
    if (title != null) await details.rename(title);
  }

  Future<void> _fork(BuildContext context) async {
    final texts = HarnessLocalizations.of(context);
    final title = await askForWords(
      context,
      title: texts.forkTitle,
      label: texts.chatName,
      action: texts.fork,
      initial: texts.forkInitial(details.title),
    );
    if (title == null) return;
    final forked = await details.fork(title);
    if (forked == null || !context.mounted) return;
    Navigator.of(context).pop();
    onForked(forked.info.id);
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: details,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      return BottomSheet(
        title: texts.chatDetails,
        description: details.title,
        actions: [
          Button(
            variant: ButtonVariant.secondary,
            onPressed: () => unawaited(_fork(context)),
            child: Text(texts.fork),
          ),
          Button(
            variant: ButtonVariant.ghost,
            onPressed: () => unawaited(_rename(context)),
            child: Text(texts.rename),
          ),
        ],
        children: [
          if (details.refused)
            Note(variant: NoteVariant.danger, child: Text(texts.actionFailed)),
          SheetRows(
            label: texts.chatDetails,
            children: [..._settings(context, texts), ..._usage(texts)],
          ),
        ],
      );
    },
  );

  List<Widget> _settings(BuildContext context, HarnessLocalizations texts) {
    final settings = details.settings;
    final choices = details.choices;
    return [
      SelectRow(
        title: Text(texts.model),
        value: settings.model ?? texts.byDefault,
        onOpen: choices == null
            ? null
            : () => unawaited(
                _pick<String>(
                  context,
                  title: texts.model,
                  value: settings.model,
                  choices: [
                    for (final model in choices.models)
                      (
                        model.name,
                        model.name,
                        model.summary ??
                            (model.backend.isEmpty ? null : model.backend),
                      ),
                  ],
                  onPick: details.setModel,
                ),
              ),
      ),
      SelectRow(
        title: Text(texts.effort),
        value: texts.effortOf(settings.effort),
        onOpen: choices == null
            ? null
            : () => unawaited(
                _pick<Effort>(
                  context,
                  title: texts.effort,
                  value: settings.effort,
                  choices: [
                    for (final effort in choices.efforts)
                      if (effort != Effort.unrecognized)
                        (effort, texts.effortOf(effort), null),
                  ],
                  onPick: details.setEffort,
                ),
              ),
      ),
      SelectRow(
        title: Text(texts.mode),
        detail: switch (texts.modeHintOf(settings.mode)) {
          final hint? => Text(hint),
          null => null,
        },
        value: texts.modeOf(settings.mode),
        onOpen: choices == null
            ? null
            : () => unawaited(
                _pick<Mode>(
                  context,
                  title: texts.mode,
                  value: settings.mode,
                  choices: [
                    for (final mode in choices.modes)
                      if (mode != Mode.unrecognized)
                        (mode, texts.modeOf(mode), texts.modeHintOf(mode)),
                  ],
                  onPick: details.setMode,
                ),
              ),
      ),
    ];
  }

  List<Widget> _usage(HarnessLocalizations texts) {
    final usage = details.usage;
    if (usage == null) return const [];
    final tokens = usage.total.tokens;
    final all =
        tokens.input + tokens.output + tokens.cacheRead + tokens.cacheWrite;
    return [
      if (usage.context case final context? when context.limit > 0)
        ListRow(
          title: Text(texts.context),
          detail: Text(
            texts.contextOf(
              texts.share(context.used, context.limit),
              texts.few(context.limit),
            ),
          ),
          trailing: Text(texts.few(context.used)),
        ),
      ListRow(
        title: Text(texts.spent),
        detail: Text(
          '${texts.turns(usage.turns.length)} · '
          '${texts.tokensUsed(texts.few(all))}',
        ),
        trailing: switch (usage.total.costMicros) {
          final cost? => Text(texts.cost(cost)),
          null => null,
        },
      ),
    ];
  }
}
