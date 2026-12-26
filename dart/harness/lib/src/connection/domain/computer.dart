import 'package:meta/meta.dart';

/// A computer that runs the host of the harness.
@immutable
final class Computer {
  /// The computer [name], reached over SSH at [address] as [user].
  const new({
    required this.name,
    required this.address,
    required this.user,
    this.port = 22,
    this.startsHost = true,
  });

  /// What the person calls it.
  final String name;

  /// Its host name or IP address.
  final String address;

  /// The port of its SSH server.
  final int port;

  /// The account to sign in to.
  final String user;

  /// Whether the phone may start the host when it does not run.
  final bool startsHost;

  /// What tells it from every other computer.
  String get id => '$user@$address:$port';

  @override
  bool operator ==(Object other) =>
      other is Computer &&
      other.name == name &&
      other.id == id &&
      other.startsHost == startsHost;

  @override
  int get hashCode => Object.hash(name, id, startsHost);
}
