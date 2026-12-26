import 'dart:math';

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

  static const _group = 4;

  /// The fingerprint in groups of four, which a person compares more easily.
  String get grouped {
    final [kind, ...rest] = fingerprint.split(':');
    final value = rest.join(':');
    final groups = [
      for (var i = 0; i < value.length; i += _group)
        value.substring(i, min(i + _group, value.length)),
    ];
    return '$kind:${groups.join(' ')}';
  }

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
