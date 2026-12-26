import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/widgets/fingerprint.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Asks whether [key] is the one the computer at [address] shows; true when the
/// person agrees.
Future<bool> showTrustSheet(
  BuildContext context, {
  required String address,
  required HostKey key,
}) {
  final texts = HarnessLocalizations.of(context);
  final kind = key.type.replaceFirst('ssh-', '').split('-').first;
  return showConfirmSheet(
    context: context,
    title: texts.trustTitle,
    description: texts.trustDetail(address),
    confirmLabel: texts.trustConfirm,
    cancelLabel: texts.cancel,
    children: [
      Fingerprint(key),
      Builder(
        builder: (context) => Text(
          texts.trustHow('ssh-keygen -lf /etc/ssh/ssh_host_${kind}_key.pub'),
          style: AlliedType.copy14.copyWith(
            color: context.colors.textSecondary,
          ),
        ),
      ),
    ],
  );
}
