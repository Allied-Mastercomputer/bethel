import 'package:allied_harness/src/connection/domain/saved_computer.dart';

/// The computers the person has added, with what opens them.
abstract interface class ComputerRepository {
  /// Every computer, in the order they were added.
  Future<List<SavedComputer>> list();

  /// Adds [saved], or puts it in place of the one with the same id.
  Future<void> save(SavedComputer saved);

  /// Forgets the computer [id] and its secret.
  Future<void> remove(String id);
}
