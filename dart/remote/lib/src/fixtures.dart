import 'dart:convert';
import 'dart:io';

import 'codec.dart';

/// What is wrong with [types] by the fixtures in [folder]: each file's values
/// are read into their types and written back, and have to stay the same. A
/// property that is null may be left out where the contract allows both.
///
/// [types] has the readers of the params and of the result (or the item) of
/// each method and stream, by name.
List<String> fixtureProblems(
  Directory folder,
  Map<String, (FromJson<Object?>, FromJson<Object?>)> types,
) {
  final problems = <String>[];
  for (final MapEntry(key: name, value: (params, result)) in types.entries) {
    void reread(String what, Object? json, FromJson<Object?> from) {
      try {
        final back = jsonDecode(jsonEncode(from(json)));
        final (sent, kept) = (_sorted(_without(json, back)), _sorted(back));
        if (sent != kept) problems.add('$name, $what: $sent became $kept');
      } on FormatException catch (e) {
        problems.add('$name, $what: $e');
      }
    }

    final file = File('${folder.path}/$name.json');
    final fixture = readFields(jsonDecode(file.readAsStringSync()));
    final maps = listOf(mapOf(readAny));
    for (final example
        in fixture.maybe('examples', maps) ?? const <Map<String, Object?>>[]) {
      reread('${example['name']}, params', example['args'], params);
      final outcome = mapOf(readAny)(example['result']);
      if (outcome.containsKey('ok')) {
        reread('${example['name']}, result', outcome['ok'], result);
      }
    }
    for (final script
        in fixture.maybe('scripts', maps) ?? const <Map<String, Object?>>[]) {
      reread('${script['name']}, params', script['params'], params);
      for (final item in maps(script['items'])) {
        reread('${script['name']}, item', item['value'], result);
      }
    }
  }
  return problems;
}

/// [json] without the properties that are null in it and left out in [back].
Object? _without(Object? json, Object? back) => switch ((json, back)) {
  (final Map<String, Object?> json, final Map<String, Object?> back) => {
    for (final MapEntry(:key, :value) in json.entries)
      if (value != null || back.containsKey(key))
        key: _without(value, back[key]),
  },
  (final List<Object?> json, final List<Object?> back)
      when json.length == back.length =>
    [for (final (i, item) in json.indexed) _without(item, back[i])],
  _ => json,
};

/// [json] as text with the keys of every object in order.
String _sorted(Object? json) => jsonEncode(_inOrder(json));

Object? _inOrder(Object? json) => switch (json) {
  final Map<String, Object?> map => {
    for (final key in map.keys.toList()..sort()) key: _inOrder(map[key]),
  },
  final List<Object?> list => list.map(_inOrder).toList(),
  final double number when number == number.roundToDouble() => number.toInt(),
  _ => json,
};
