import 'package:allied_harness/allied_harness.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

const _pc = Computer(name: 'Home PC', address: '192.168.1.20', user: 'writer');
const _laptop = Computer(name: 'Laptop', address: 'laptop', user: 'writer');
const _key = HostKey(type: 'ssh-ed25519', fingerprint: 'SHA256:abc');

void main() {
  late ComputerRepository computers;

  setUp(() {
    TestWidgetsFlutterBinding.ensureInitialized();
    FlutterSecureStorage.setMockInitialValues({});
    computers = ComputerRepositorySecure();
  });

  test('a computer comes back with its secret and its trusted key', () async {
    await computers.save(
      const SavedComputer(
        computer: _pc,
        signIn: KeySignIn('pem', passphrase: 'open'),
        trusted: _key,
      ),
    );
    final saved = (await computers.list()).single;
    expect(saved.computer, _pc);
    expect(saved.trusted, _key);
    expect(
      saved.signIn,
      isA<KeySignIn>()
          .having((s) => s.pem, 'pem', 'pem')
          .having((s) => s.passphrase, 'passphrase', 'open'),
    );
  });

  test('a computer keeps its place when it is saved again', () async {
    const first = SavedComputer(computer: _pc, signIn: PasswordSignIn('a'));
    await computers.save(first);
    await computers.save(
      const SavedComputer(computer: _laptop, signIn: PasswordSignIn('b')),
    );
    await computers.save(first.trusting(_key));
    final all = await computers.list();
    expect(all.map((s) => s.computer), [_pc, _laptop]);
    expect(all.first.trusted, _key);
  });

  test('a removed computer is gone', () async {
    await computers.save(
      const SavedComputer(computer: _pc, signIn: PasswordSignIn('a')),
    );
    await computers.remove(_pc.id);
    expect(await computers.list(), isEmpty);
  });
}
