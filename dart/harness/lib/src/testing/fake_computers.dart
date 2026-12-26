import 'package:allied_harness/allied_harness.dart';

/// Computers kept in memory.
class FakeComputers implements ComputerRepository {
  /// What is kept.
  final List<SavedComputer> kept = [];

  @override
  Future<List<SavedComputer>> list() async => [...kept];

  @override
  Future<void> save(SavedComputer saved) async {
    await remove(saved.computer.id);
    kept.add(saved);
  }

  @override
  Future<void> remove(String id) async =>
      kept.removeWhere((saved) => saved.computer.id == id);
}
