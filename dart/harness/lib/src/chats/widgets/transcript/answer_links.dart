import 'package:allied_harness/src/chats/domain/unit_link.dart';
import 'package:allied_harness/src/chats/widgets/chats_config.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
import 'package:flutter/widgets.dart';

/// The links in the answers of a chat: to the app's own pages and to the web.
@immutable
class AnswerLinks {
  /// The links of a chat that works in [home], opened as [config] says.
  const new({required this.config, required this.home});

  /// The app's part.
  final ChatsConfig config;

  /// The chat's workspace.
  final WorkspaceId? home;

  VoidCallback? _page(BuildContext context, String address) {
    final unit = UnitLink.read(address)?.within(home);
    return unit == null ? null : config.unitPage(context, unit);
  }

  /// The markdown [text], with the words alone where a unit has no page.
  String shown(BuildContext context, String text) =>
      UnitLink.plain(text, opens: (address) => _page(context, address) != null);

  /// Opens [address]; false when nothing does.
  Future<bool> open(BuildContext context, String address) {
    if (!UnitLink.isUnit(address)) return config.openLink(address);
    final page = _page(context, address);
    page?.call();
    return Future.syncValue(page != null);
  }
}
