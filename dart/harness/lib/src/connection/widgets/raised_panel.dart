import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A bordered block that stands out from the screen's ground.
class RaisedPanel extends StatelessWidget {
  /// A panel around [child].
  const new({required this.child, super.key});

  /// What it holds.
  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: context.colors.surfaceRaised,
      border: Border.all(color: context.colors.lineSubtle),
      borderRadius: BorderRadius.circular(AlliedRadius.card),
    ),
    child: Padding(
      padding: const EdgeInsets.all(AlliedDensity.panelPadding),
      child: child,
    ),
  );
}
