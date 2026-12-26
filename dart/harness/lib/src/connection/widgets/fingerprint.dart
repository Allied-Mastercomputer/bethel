import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A computer's key in groups of four, to compare with the computer's screen.
class Fingerprint extends StatelessWidget {
  /// The fingerprint of [hostKey].
  const new(this.hostKey, {super.key});

  /// The key.
  final HostKey hostKey;

  @override
  Widget build(BuildContext context) => Card(
    child: Text(
      '${hostKey.type}\n${hostKey.grouped}',
      semanticsLabel: hostKey.toString(),
      style: AlliedType.copy13Mono,
    ),
  );
}
