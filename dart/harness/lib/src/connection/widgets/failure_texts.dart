import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/harness_profile.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';

/// What a person reads about a failed connection.
typedef FailureTexts = ({
  String badge,
  BadgeVariant tone,
  String title,
  String detail,
});

/// Puts a [ConnectionFailure] into words.
extension DescribeFailure on HarnessLocalizations {
  /// What to say of [failure] on [computer], which runs [profile].
  FailureTexts describe(
    ConnectionFailure failure, {
    required String computer,
    required HarnessProfile profile,
  }) => switch (failure) {
    ComputerUnreachable() => (
      badge: unreachableBadge,
      tone: BadgeVariant.danger,
      title: unreachableTitle(computer),
      detail: unreachableDetail,
    ),
    HostNotRunning() => (
      badge: stoppedBadge(profile.name),
      tone: BadgeVariant.warning,
      title: stoppedTitle(profile.name),
      detail: stoppedDetail(profile.startCommand.join(' ')),
    ),
    HostNotInstalled(:final program) => (
      badge: missingBadge(profile.name),
      tone: BadgeVariant.danger,
      title: missingTitle(program),
      detail: missingDetail(profile.name),
    ),
    HostNotStarting() => (
      badge: slowBadge(profile.name),
      tone: BadgeVariant.danger,
      title: slowTitle(profile.name),
      detail: slowDetail,
    ),
    SignInRefused() => (
      badge: refusedBadge,
      tone: BadgeVariant.danger,
      title: refusedTitle,
      detail: refusedDetail,
    ),
    KeyUnreadable() => (
      badge: keyBadge,
      tone: BadgeVariant.danger,
      title: keyTitle,
      detail: keyDetail,
    ),
    HostKeyChanged() || HostKeyUnknown() => (
      badge: changedBadge,
      tone: BadgeVariant.danger,
      title: changedTitle(computer),
      detail: changedDetail,
    ),
  };
}
