import 'package:allied_harness/src/connection/domain/link_state.dart';
import 'package:allied_harness/src/connection/view_models/host_link_view_model.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// Says under the top bar that the connection is being made again. It takes no
/// room while there is nothing to say.
class LinkBanner extends StatelessWidget {
  /// The banner of [link].
  const new({required this.link, super.key});

  /// The link.
  final HostLinkViewModel link;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: link,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      return switch (link.state) {
        LinkReconnecting(:final number) => StatusBanner(
          tone: BannerTone.warning,
          icon: const Icon(LucideIcons.wifi),
          message: texts.reconnecting(link.computer),
          action: Text(
            texts.tryNumber(number),
            style: AlliedType.copy14.copyWith(
              color: context.colors.textSecondary,
            ),
          ),
        ),
        _ => const SizedBox.shrink(),
      };
    },
  );
}
