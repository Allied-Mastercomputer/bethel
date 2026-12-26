import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness/src/same_day.dart';
import 'package:intl/intl.dart';

/// Says when something was.
extension TimeWords on HarnessLocalizations {
  /// How long before [now] the moment [at] was; from the day before on, its
  /// date.
  String since(DateTime at, {required DateTime now}) {
    final past = now.difference(at);
    if (past.inMinutes < 1) return justNow;
    if (past.inHours < 1) return minutesAgo(past.inMinutes);
    if (isSameDay(at, now)) return hoursAgo(past.inHours);
    return at.year == now.year
        ? DateFormat.MMMd(localeName).format(at)
        : DateFormat.yMMMd(localeName).format(at);
  }
}
