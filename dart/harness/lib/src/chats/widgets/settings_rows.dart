import 'dart:async';

import 'package:allied_harness/src/chats/widgets/settings_words.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The rows of what a chat runs with: its model, how hard it thinks and how far
/// it goes on its own. Where [settings] pick nothing, a row shows what the host
/// picks. The rows open once [choices] are there; [onChanged] takes the
/// settings with one changed.
List<Widget> settingsRows(
  BuildContext context, {
  required SessionSettings settings,
  required SessionChoices? choices,
  required ValueChanged<SessionSettings> onChanged,
}) {
  final texts = HarnessLocalizations.of(context);
  void change({String? model, Effort? effort, Mode? mode}) => onChanged(
    SessionSettings(
      model: model ?? settings.model,
      effort: effort ?? settings.effort,
      mode: mode ?? settings.mode,
    ),
  );
  final model = settings.model ?? choices?.defaults.model;
  final effort = settings.effort ?? choices?.defaults.effort;
  final mode = settings.mode ?? choices?.defaults.mode;
  return [
    SelectRow(
      title: Text(texts.model),
      value: model ?? texts.byDefault,
      onOpen: choices == null
          ? null
          : () => unawaited(
              _pick<String>(
                context,
                title: texts.model,
                value: model,
                choices: [
                  for (final model in choices.models)
                    (
                      model.name,
                      model.name,
                      model.summary ??
                          (model.backend.isEmpty ? null : model.backend),
                    ),
                ],
                onPick: (model) => change(model: model),
              ),
            ),
    ),
    SelectRow(
      title: Text(texts.effort),
      value: texts.effortOf(effort),
      onOpen: choices == null
          ? null
          : () => unawaited(
              _pick<Effort>(
                context,
                title: texts.effort,
                value: effort,
                choices: [
                  for (final effort in choices.efforts)
                    if (effort != Effort.unrecognized)
                      (effort, texts.effortOf(effort), null),
                ],
                onPick: (effort) => change(effort: effort),
              ),
            ),
    ),
    SelectRow(
      title: Text(texts.mode),
      detail: switch (texts.modeHintOf(mode)) {
        final hint? => Text(hint),
        null => null,
      },
      value: texts.modeOf(mode),
      onOpen: choices == null
          ? null
          : () => unawaited(
              _pick<Mode>(
                context,
                title: texts.mode,
                value: mode,
                choices: [
                  for (final mode in choices.modes)
                    if (mode != Mode.unrecognized)
                      (mode, texts.modeOf(mode), texts.modeHintOf(mode)),
                ],
                onPick: (mode) => change(mode: mode),
              ),
            ),
    ),
  ];
}

Future<void> _pick<T>(
  BuildContext context, {
  required String title,
  required T? value,
  required List<(T, String, String?)> choices,
  required ValueChanged<T> onPick,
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
  if (picked != null && picked != value) onPick(picked);
}
