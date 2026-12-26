import 'package:allied_harness/src/connection/domain/host_key.dart';

/// Why the host is not reached.
sealed class ConnectionFailure implements Exception {
  const new();
}

/// The computer does not answer: asleep, off, or on another network.
final class ComputerUnreachable extends ConnectionFailure {
  /// No answer; [cause] is what the network said.
  const new([this.cause]);

  /// What the network said.
  final Object? cause;
}

/// The computer shows [key] and the person has not agreed to it yet.
final class HostKeyUnknown extends ConnectionFailure {
  /// A computer met for the first time.
  const new(this.key);

  /// The key it shows.
  final HostKey key;
}

/// The computer shows another key than the one the person agreed to: it was
/// set up anew, or it is another machine that answers in its place.
final class HostKeyChanged extends ConnectionFailure {
  /// [offered] in place of [trusted].
  const new({required this.trusted, required this.offered});

  /// The key the person agreed to.
  final HostKey trusted;

  /// The key it shows now.
  final HostKey offered;
}

/// The computer does not take the user with this key or password.
final class SignInRefused extends ConnectionFailure {
  /// A refused sign-in.
  const new();
}

/// The private key cannot be read, or its passphrase is wrong.
final class KeyUnreadable extends ConnectionFailure {
  /// An unreadable key.
  const new();
}

/// The computer answers, and the host does not run on it.
final class HostNotRunning extends ConnectionFailure {
  /// A stopped host.
  const new();
}

/// The command that starts the host is not on the computer.
final class HostNotInstalled extends ConnectionFailure {
  /// A missing [program].
  const new(this.program);

  /// The program that was looked for.
  final String program;
}

/// The host was started and did not come up in time.
final class HostNotStarting extends ConnectionFailure {
  /// A host that does not come up.
  const new();
}
