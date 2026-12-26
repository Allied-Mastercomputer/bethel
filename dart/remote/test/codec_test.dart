import 'package:allied_remote/codec.dart';
import 'package:test/test.dart';

enum _State implements WireWord {
  ready('ready'),
  unrecognized('unrecognized');

  const _State(this.wire);

  factory _State.fromJson(Object? json) => readWord(json, values, unrecognized);

  @override
  final String wire;

  @override
  String toJson() => wire;
}

final class _Note extends WireObject {
  const _Note(this.tags, this.state);

  factory _Note.fromJson(Object? json) {
    final fields = readFields(json);
    return _Note(
      fields.read('tags', listOf(readText)),
      fields.read('state', _State.fromJson),
    );
  }

  final List<String> tags;
  final _State state;

  @override
  Map<String, Object?> toJson() => {'tags': tags, 'state': state};
}

void main() {
  test('values with the same content are equal', () {
    _Note note(List<String> tags) => _Note(tags, _State.ready);
    expect(note(['a', 'b']), note(['a', 'b']));
    expect(note(['a', 'b']).hashCode, note(['a', 'b']).hashCode);
    expect(note(['a']), isNot(note(['b'])));
    expect({note([])}, contains(note([])));
  });

  test('what does not fit says where it stands', () {
    final notes = mapOf(listOf(_Note.fromJson));
    expect(
      () => notes({
        'garden': [
          {'tags': <Object?>[], 'state': 'ready'},
          {
            'tags': ['a', 1],
            'state': 'ready',
          },
        ],
      }),
      throwsA(
        isA<WireFormatException>()
            .having((e) => e.path, 'path', 'garden[1].tags[1]')
            .having((e) => e.source, 'source', 1),
      ),
    );
    expect(() => _Note.fromJson(null), throwsFormatException);
  });

  test('a word and a property of a newer host are no error', () {
    final note = _Note.fromJson({
      'tags': <Object?>[],
      'state': 'dreaming',
      'more': 1,
    });
    expect(note.state, _State.unrecognized);
  });

  test('numbers are read as their type', () {
    expect(readDouble(1), 1.0);
    expect(() => readInt(1.5), throwsFormatException);
    expect(orNull(readInt)(null), isNull);
    expect(readFields({'a': null}).maybe('a', readInt), isNull);
  });

  test('a variant is a word, or the only key', () {
    expect(readVariant('none'), ('none', null));
    expect(readVariant({'some': 1}), ('some', 1));
    expect(readVariant({'a': 1, 'b': 2}), (null, null));
  });
}
