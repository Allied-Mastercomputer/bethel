import 'package:meta/meta.dart';

/// Who answered.
@immutable
final class HostInfo {
  /// The harness [app] of [version].
  const new({required this.app, required this.version});

  /// The harness's name.
  final String app;

  /// The harness's version.
  final String version;
}
