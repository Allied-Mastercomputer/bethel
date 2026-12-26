import 'package:allied_harness/allied_harness.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('a fingerprint is read in groups of four', () {
    const key = HostKey(type: 'ssh-ed25519', fingerprint: 'SHA256:abcdefghij');
    expect(key.grouped, 'SHA256:abcd efgh ij');
  });
}
