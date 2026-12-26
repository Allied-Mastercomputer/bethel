/// A function that reads a value from its JSON.
typedef FromJson<T> = T Function(Object? json);

/// JSON that does not fit the type it is read as.
final class WireFormatException implements FormatException {
  /// [message] says what was expected; [source] is what came.
  const WireFormatException(this.message, this.source, [this.path = '']);

  @override
  final String message;

  @override
  final Object? source;

  /// Where in the value it is, such as `items[2].status`.
  final String path;

  @override
  int? get offset => null;

  /// The same, seen from the value that has it at [part].
  WireFormatException under(String part) => WireFormatException(
    message,
    source,
    path.isEmpty || path.startsWith('[') ? '$part$path' : '$part.$path',
  );

  @override
  String toString() =>
      'WireFormatException: ${path.isEmpty ? '' : '$path: '}$message, not $source';
}

/// A value of the wire: equal to another with the same type and content.
abstract base class WireObject {
  /// For the types of an API.
  const WireObject();

  /// The value as JSON, for `jsonEncode`; what it holds may still be values of
  /// the wire.
  Object? toJson();

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WireObject &&
          other.runtimeType == runtimeType &&
          _same(toJson(), other.toJson());

  @override
  int get hashCode => Object.hash(runtimeType, _hash(toJson()));

  @override
  String toString() => '$runtimeType(${toJson()})';
}

bool _same(Object? a, Object? b) => switch ((a, b)) {
  (final List<Object?> a, final List<Object?> b) =>
    a.length == b.length &&
        Iterable<int>.generate(a.length).every((i) => _same(a[i], b[i])),
  (final Map<Object?, Object?> a, final Map<Object?, Object?> b) =>
    a.length == b.length &&
        a.entries.every(
          (e) => b.containsKey(e.key) && _same(e.value, b[e.key]),
        ),
  _ => a == b,
};

int _hash(Object? value) => switch (value) {
  final List<Object?> list => Object.hashAll(list.map(_hash)),
  final Map<Object?, Object?> map => Object.hashAllUnordered(
    map.entries.map((e) => Object.hash(e.key, _hash(e.value))),
  ),
  _ => value.hashCode,
};

/// A value that is one of a few words.
abstract interface class WireWord {
  /// The word as the wire has it.
  String get wire;

  /// The word, for `jsonEncode`.
  String toJson();
}

/// The properties of a JSON object.
extension type const Fields._(Map<String, Object?> _values) {
  /// The property [name], which is always there.
  T read<T>(String name, FromJson<T> from) => _at(name, _values[name], from);

  /// The property [name], or null when it is absent or null.
  T? maybe<T extends Object>(String name, FromJson<T> from) =>
      switch (_values[name]) {
        null => null,
        final value => _at(name, value, from),
      };
}

T _at<T>(String part, Object? value, FromJson<T> from) {
  try {
    return from(value);
  } on WireFormatException catch (e) {
    throw e.under(part);
  }
}

T _as<T>(Object? json, String expected) =>
    json is T ? json : throw WireFormatException('expected $expected', json);

/// Reads an object.
Fields readFields(Object? json) =>
    Fields._(_as<Map<String, Object?>>(json, 'an object'));

/// Reads a text.
String readText(Object? json) => _as(json, 'a text');

/// Reads a whole number.
int readInt(Object? json) => _as(json, 'a whole number');

/// Reads a number.
double readDouble(Object? json) => _as<num>(json, 'a number').toDouble();

/// Reads true or false.
bool readBool(Object? json) => _as(json, 'true or false');

/// Reads anything.
Object? readAny(Object? json) => json;

/// Reads null, or what [from] reads.
FromJson<T?> orNull<T extends Object>(FromJson<T> from) =>
    (json) => json == null ? null : from(json);

/// Reads a list of what [from] reads.
FromJson<List<T>> listOf<T>(FromJson<T> from) => (json) {
  final items = _as<List<Object?>>(json, 'a list');
  return List.unmodifiable([
    for (final (i, item) in items.indexed) _at('[$i]', item, from),
  ]);
};

/// Reads an object whose properties are all what [from] reads.
FromJson<Map<String, T>> mapOf<T>(FromJson<T> from) => (json) {
  final entries = _as<Map<String, Object?>>(json, 'an object').entries;
  return Map.unmodifiable({
    for (final e in entries) e.key: _at(e.key, e.value, from),
  });
};

/// Reads one of [words]; [other] when it is none of them.
T readWord<T extends WireWord>(Object? json, List<T> words, T other) {
  final word = readText(json);
  return words.firstWhere((known) => known.wire == word, orElse: () => other);
}

/// Reads a value that is a word, or an object whose only key is one.
(String?, Object?) readVariant(Object? json) => switch (json) {
  final String word => (word, null),
  Map<String, Object?>(length: 1, :final entries) => (
    entries.first.key,
    entries.first.value,
  ),
  _ => (null, null),
};

/// Reads [value], which stands under [key], with [from].
T under<T>(String? key, Object? value, FromJson<T> from) =>
    _at(key ?? '', value, from);
