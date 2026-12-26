import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/host_info.dart';
import 'package:meta/meta.dart';

/// How the phone and the host stand to each other.
@immutable
sealed class LinkState {
  const new();
}

/// The first connection is being made.
final class LinkConnecting extends LinkState {
  /// A first try.
  const new();
}

/// The host answers.
final class LinkOpen extends LinkState {
  /// Connected to [host].
  const new(this.host);

  /// Who answers.
  final HostInfo host;
}

/// The connection was lost and is being made again.
final class LinkReconnecting extends LinkState {
  /// The try of [number], from 1.
  const new(this.number);

  /// Which try it is.
  final int number;
}

/// There is no connection, and the person may have to act.
final class LinkFailed extends LinkState {
  /// No connection because of [failure].
  const new(this.failure);

  /// Why.
  final ConnectionFailure failure;
}
