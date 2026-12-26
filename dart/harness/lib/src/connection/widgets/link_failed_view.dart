import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/view_models/host_link_view_model.dart';
import 'package:allied_harness/src/connection/widgets/failure_card.dart';
import 'package:allied_harness/src/harness_profile.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A link that failed, with the way on: start the host, try again, or take
/// another computer.
class LinkFailedView extends StatelessWidget {
  /// What to do about [failure] of [link].
  const new({
    required this.link,
    required this.failure,
    required this.profile,
    required this.onSwitch,
    super.key,
  });

  /// The link.
  final HostLinkViewModel link;

  /// Why it failed.
  final ConnectionFailure failure;

  /// The harness.
  final HarnessProfile profile;

  /// Goes to the other computers.
  final VoidCallback onSwitch;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    return FailureCard(
      failure: failure,
      computer: link.computer,
      profile: profile,
      actions: [
        if (failure is HostNotRunning)
          Button(
            onPressed: link.startHost,
            child: Text(texts.start(profile.name)),
          )
        else
          Button(
            variant: ButtonVariant.secondary,
            onPressed: link.connect,
            child: Text(texts.retry),
          ),
        Button(
          variant: ButtonVariant.ghost,
          onPressed: onSwitch,
          child: Text(texts.switchComputer),
        ),
      ],
    );
  }
}
