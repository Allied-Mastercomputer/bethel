import 'package:allied_harness/allied_harness.dart';
import 'package:allied_harness/src/connection/data/host_launcher.dart';
import 'package:allied_remote/allied_remote.dart';
import 'package:allied_remote/codec.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/ssh_server.dart';

void main() {
  late SshServer server;

  setUp(() async => server = await SshServer.start());
  tearDown(() => server.close());

  HostConnection connect(SavedComputer saved) {
    final connection = HostConnection(
      saved: saved,
      connector: const SshConnectorDartssh(timeout: Duration(seconds: 3)),
      launcher: HostLauncher(
        server.profile,
        startTime: const Duration(seconds: 3),
        pause: const Duration(milliseconds: 50),
      ),
      answerTime: const Duration(seconds: 1),
    );
    addTearDown(connection.close);
    return connection;
  }

  Future<String> hello(RemoteClient client) =>
      client.call('harness/system/hello', null, readText);

  RemoteClient clientOf(HostConnection connection) {
    final client = RemoteClient(connection.findAddress);
    addTearDown(client.close);
    return client;
  }

  test('a call reaches the host through the tunnel', () async {
    await server.serve('one');
    final client = clientOf(connect(await server.saved()));
    expect(await hello(client), 'one');
  });

  test('an unknown key is shown as ssh-keygen shows it', () async {
    final connection = connect(await server.saved(trusted: false));
    await expectLater(
      connection.findAddress(),
      throwsA(
        isA<HostKeyUnknown>().having(
          (failure) => failure.key,
          'key',
          await server.hostKey(),
        ),
      ),
    );
  });

  test('a changed key is refused', () async {
    final saved = await server.saved();
    await server.down();
    await server.changeHostKey();
    await server.up();
    await expectLater(
      connect(saved).findAddress(),
      throwsA(isA<HostKeyChanged>()),
    );
  });

  test('a key the computer does not know is refused', () async {
    final saved = await server.saved();
    final stranger = SavedComputer(
      computer: saved.computer,
      signIn: await server.strangerKey(),
      trusted: saved.trusted,
    );
    await expectLater(
      connect(stranger).findAddress(),
      throwsA(isA<SignInRefused>()),
    );
  });

  test('a text that is no key is told apart', () async {
    final saved = await server.saved();
    final broken = SavedComputer(
      computer: saved.computer,
      signIn: const KeySignIn('no key'),
      trusted: saved.trusted,
    );
    await expectLater(
      connect(broken).findAddress(),
      throwsA(isA<KeyUnreadable>()),
    );
  });

  test('a computer that is off is unreachable', () async {
    final saved = await server.saved();
    await server.down();
    await expectLater(
      connect(saved).findAddress(),
      throwsA(isA<ComputerUnreachable>()),
    );
  });

  test('the file of a killed host counts as not running', () async {
    await server.leaveOldFile();
    await expectLater(
      connect(await server.saved()).findAddress(),
      throwsA(isA<HostNotRunning>()),
    );
  });

  test('a stopped host is started', () async {
    await server.installHost('fresh');
    final connection = connect(await server.saved());
    await expectLater(connection.findAddress(), throwsA(isA<HostNotRunning>()));
    await connection.startHost();
    expect(await hello(clientOf(connection)), 'fresh');
  });

  test('a host that is not installed is told apart', () async {
    final connection = connect(await server.saved());
    await expectLater(connection.startHost(), throwsA(isA<HostNotInstalled>()));
  });

  test('a host started again is found with its new token', () async {
    await server.serve('one');
    final client = clientOf(connect(await server.saved()));
    expect(await hello(client), 'one');
    await server.stopHost();
    await server.serve('two');
    final connection = connect(await server.saved());
    expect(await hello(clientOf(connection)), 'two');
  });

  test('a session that no longer answers is made again', () async {
    await server.serve('one');
    final connection = connect(await server.saved());
    await connection.findAddress();
    await server.freezeSessions();
    expect(await hello(clientOf(connection)), 'one');
  });

  test('a lost session is made again', () async {
    await server.serve('one');
    final connection = connect(await server.saved());
    await connection.findAddress();
    await server.down();
    await expectLater(
      connection.findAddress(),
      throwsA(isA<ComputerUnreachable>()),
    );
    await server.up();
    expect(await hello(clientOf(connection)), 'one');
  });
}
