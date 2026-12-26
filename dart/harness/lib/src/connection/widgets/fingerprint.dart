import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/widgets/raised_panel.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A computer's key in groups of four, to compare with the computer's screen.
class Fingerprint extends StatelessWidget {
  /// The fingerprint of [hostKey].
  const new(this.hostKey, {super.key});

  /// The key.
  final HostKey hostKey;

  String get _grouped {
    final [kind, ...rest] = hostKey.fingerprint.split(':');
    final value = rest.join(':');
    final groups = [
      for (var i = 0; i < value.length; i += 4)
        value.substring(i, (i + 4).clamp(0, value.length)),
    ];
    return '$kind:${groups.join(' ')}';
  }

  @override
  Widget build(BuildContext context) => RaisedPanel(
    child: Text(
      '${hostKey.type}\n$_grouped',
      semanticsLabel: hostKey.toString(),
      style: AlliedType.copy13Mono,
    ),
  );
}
