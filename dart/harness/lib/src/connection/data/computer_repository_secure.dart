import 'dart:convert';

import 'package:allied_harness/src/connection/data/computer_repository.dart';
import 'package:allied_harness/src/connection/data/saved_computer_json.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keeps the computers in the phone's secure storage.
class ComputerRepositorySecure implements ComputerRepository {
  /// The computers in [_storage].
  new([this._storage = const FlutterSecureStorage()]);

  static const _key = 'harness.computers';

  final FlutterSecureStorage _storage;

  @override
  Future<List<SavedComputer>> list() async {
    final text = await _storage.read(key: _key);
    if (text == null) return const [];
    return [
      for (final json in jsonDecode(text) as List<Object?>)
        savedComputerFromJson(json! as Map<String, Object?>),
    ];
  }

  @override
  Future<void> save(SavedComputer saved) async {
    final all = await list();
    final at = all.indexWhere((s) => s.computer.id == saved.computer.id);
    await _write([
      for (final (i, old) in all.indexed)
        if (i == at) saved else old,
      if (at < 0) saved,
    ]);
  }

  @override
  Future<void> remove(String id) async => await _write([
    for (final saved in await list())
      if (saved.computer.id != id) saved,
  ]);

  Future<void> _write(List<SavedComputer> all) => _storage.write(
    key: _key,
    value: jsonEncode(all.map(savedComputerToJson).toList()),
  );
}
