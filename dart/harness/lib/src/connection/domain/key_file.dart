import 'package:meta/meta.dart';

/// A private key the person picked.
@immutable
final class KeyFile {
  /// The file [name] that holds [pem].
  const new({required this.name, required this.pem});

  /// Its name.
  final String name;

  /// Its text.
  final String pem;
}
