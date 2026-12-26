import 'package:meta/meta.dart';

/// The key a computer proves itself with.
@immutable
final class HostKey {
  /// A key of [type], told by its [fingerprint].
  const new({required this.type, required this.fingerprint});

  /// The algorithm, such as `ssh-ed25519`.
  final String type;

  /// The fingerprint, as `ssh-keygen -l` shows it: `SHA256:…`.
  final String fingerprint;

  @override
  bool operator ==(Object other) =>
      other is HostKey &&
      other.type == type &&
      other.fingerprint == fingerprint;

  @override
  int get hashCode => Object.hash(type, fingerprint);

  @override
  String toString() => '$type $fingerprint';
}
