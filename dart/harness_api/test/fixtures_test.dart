import 'dart:io';

import 'package:allied_remote/testing.dart';
import 'package:test/test.dart';

import 'fixture_types.dart';

void main() {
  test(
    'every fixture of the contract stays the same when read and written',
    () {
      final fixtures = Directory('../../web/harness/fixtures');
      expect(fixtureProblems(fixtures, fixtureTypes), isEmpty);
    },
  );
}
