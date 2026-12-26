import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The rows of a sheet, in the room the sheet leaves them.
class SheetRows extends StatelessWidget {
  /// The rows [children], named [label] for assistive technology.
  const new({required this.label, required this.children, super.key});

  /// What the rows are.
  final String label;

  /// The rows.
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    label: label,
    child: RowGroup(children: children),
  );
}
