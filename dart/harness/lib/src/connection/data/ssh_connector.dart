import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';

/// Opens SSH sessions.
// One method, and a class to stand in for it in tests.
abstract interface class SshConnector {
  /// A session on [saved]; throws a [ConnectionFailure].
  Future<SshSession> open(SavedComputer saved);
}

/// A session on a computer.
abstract interface class SshSession {
  /// Runs [command] in the user's shell there.
  Future<SshOutput> run(String command);

  /// Leads a port of the phone to [port] of [host], as the computer reaches it,
  /// and gives the phone's port.
  Future<int> forward(String host, int port);

  /// Whether the session still stands.
  bool get isOpen;

  /// Completes when the session is gone, for whatever reason.
  Future<void> get done;

  /// Ends the session and its forwarded ports.
  Future<void> close();
}

/// How a command ended.
typedef SshOutput = ({int? exitCode, String text});
