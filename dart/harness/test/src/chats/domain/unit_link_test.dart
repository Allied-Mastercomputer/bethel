import 'dart:convert';
import 'dart:io';

import 'package:allied_harness/src/chats/domain/unit_link.dart';
import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final cases = jsonDecode(
    File('../../crates/am-session-api/unit-links.json').readAsStringSync(),
  ) as Map<String, Object?>;

  test('the addresses of the contract read as it says', () {
    for (final item in cases['read']! as List) {
      final expected = item as Map<String, Object?>;
      final address = expected['address']! as String;
      final link = UnitLink.read(address);
      expect(link?.kind, expected['kind'], reason: address);
      expect(link?.key, expected['key'], reason: address);
      expect(link?.workspace?.value, expected['workspace'], reason: address);
    }
  });

  test('an address that is broken or no unit is refused', () {
    for (final address in (cases['refused']! as List).cast<String>()) {
      expect(UnitLink.read(address), isNull, reason: address);
    }
  });

  test('a unit is in the workspace of the chat unless the link names one', () {
    const home = WorkspaceId('book');
    expect(UnitLink.read('unit:section/3')?.within(home)?.workspace, home);
    expect(UnitLink.read('unit:section/3')?.within(null), isNull);
    expect(
      UnitLink.read('unit:section/3?workspace=team')?.within(home)?.workspace,
      const WorkspaceId('team'),
    );
  });

  test('a link that does not open leaves its words, code stays', () {
    const text =
        'See [the plan](unit:note/plan), [more](unit:section/2) and '
        '[a page](https://example.com). `[x](unit:note/x)`\n'
        '```\n[y](unit:note/y)\n```';
    expect(
      UnitLink.plain(text, opens: (address) => address.contains('section')),
      'See the plan, [more](unit:section/2) and '
      '[a page](https://example.com). `[x](unit:note/x)`\n'
      '```\n[y](unit:note/y)\n```',
    );
  });
}
