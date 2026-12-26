import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;

/// Names what a chat runs with. A word of a newer host is shown as it came.
extension SettingsWords on HarnessLocalizations {
  /// How much it thinks.
  String effortOf(Effort? effort) => switch (effort) {
    Effort.low => effortLow,
    Effort.medium => effortMedium,
    Effort.high => effortHigh,
    Effort.unrecognized || null => byDefault,
  };

  /// How far it goes on its own.
  String modeOf(Mode? mode) => switch (mode) {
    Mode.ask => modeAsk,
    Mode.plan => modePlan,
    Mode.auto => modeAuto,
    Mode.unrecognized || null => byDefault,
  };

  /// What a mode means.
  String? modeHintOf(Mode? mode) => switch (mode) {
    Mode.ask => modeAskHint,
    Mode.plan => modePlanHint,
    Mode.auto => modeAutoHint,
    Mode.unrecognized || null => null,
  };
}
