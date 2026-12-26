import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// A number other than none and one, or a value a design token already is.
final _byHand = RegExp(
  r'(?<![\w.$])(?!(?:0|1)(?:\.0)?(?![\w.]))\d+(?:\.\d+)?(?!\w)'
  r'|\b(?:Color|TextStyle|BoxShadow|Duration|Cubic)\('
  r'|\b(?:Colors|CupertinoColors)\.',
);

void main() {
  test('every value on a screen is a design token', () {
    final found = [
      for (final file in Directory('lib/src').listSync(recursive: true))
        if (file is File && file.path.contains('/widgets/'))
          for (final (index, line) in file.readAsLinesSync().indexed)
            if (!RegExp(r'^\s*(//|import|export)').hasMatch(line) &&
                _byHand.hasMatch(line))
              '${file.path}:${index + 1}: ${line.trim()}',
    ];
    expect(found, isEmpty);
  });
}
