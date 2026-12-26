import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:intl/intl.dart';

/// Writes numbers as the person's language does.
extension NumberWords on HarnessLocalizations {
  /// A count in few digits: 48.6K.
  String few(int count) =>
      NumberFormat.compact(locale: localeName).format(count);

  /// How much of [whole] the part [part] is: 38%.
  String share(int part, int whole) =>
      NumberFormat.percentPattern(localeName).format(part / whole);

  /// A cost in millionths of a dollar; a small one keeps more digits.
  String cost(int micros) => NumberFormat.currency(
    locale: localeName,
    symbol: r'$',
    decimalDigits: micros < 10000 ? 4 : 2,
  ).format(micros / 1000000);
}
