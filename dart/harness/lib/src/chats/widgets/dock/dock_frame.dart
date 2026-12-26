import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The room around a composer at the foot of a screen, with a line over it.
class DockFrame extends StatelessWidget {
  /// Puts [above] over [child].
  const new({required this.child, this.above = const [], super.key});

  /// What stands over the composer.
  final List<Widget> above;

  /// The composer.
  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      border: Border(top: BorderSide(color: context.colors.lineSubtle)),
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ...above,
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AlliedMobile.marginCompact,
            AlliedDensity.inset,
            AlliedMobile.marginCompact,
            AlliedDensity.cardPadding,
          ),
          child: child,
        ),
      ],
    ),
  );
}
