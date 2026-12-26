import 'package:allied_harness/src/connection/domain/computer.dart';
import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/domain/sign_in.dart';
import 'package:meta/meta.dart';

/// A computer with what opens it, as the phone keeps it.
@immutable
final class SavedComputer {
  /// [computer], opened by [signIn]; [trusted] is the key the person agreed to.
  const new({required this.computer, required this.signIn, this.trusted});

  /// The computer.
  final Computer computer;

  /// How the phone signs in.
  final SignIn signIn;

  /// The computer's key; null before the person has seen it.
  final HostKey? trusted;

  /// The same computer with [key] agreed to.
  SavedComputer trusting(HostKey key) =>
      SavedComputer(computer: computer, signIn: signIn, trusted: key);
}
