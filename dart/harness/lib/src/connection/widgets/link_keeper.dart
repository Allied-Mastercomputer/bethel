import 'package:allied_harness/src/connection/view_models/host_link_view_model.dart';
import 'package:flutter/widgets.dart';

/// Connects [link] and looks after it each time the app comes to the front: a
/// phone cuts the connections of an app that lies in the background.
class LinkKeeper extends StatefulWidget {
  /// Keeps [link] while [child] is shown.
  const new({required this.link, required this.child, super.key});

  /// The link.
  final HostLinkViewModel link;

  /// What needs it.
  final Widget child;

  @override
  State<LinkKeeper> createState() => _LinkKeeperState();
}

class _LinkKeeperState extends State<LinkKeeper> {
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(onResume: () => widget.link.resume());
    WidgetsBinding.instance.addPostFrameCallback((_) => widget.link.connect());
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
