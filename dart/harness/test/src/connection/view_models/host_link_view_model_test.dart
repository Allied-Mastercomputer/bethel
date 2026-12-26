import 'package:allied_harness/allied_harness.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../../testing/ssh_server.dart';

void main() {
  late SshServer server;

  setUp(() async => server = await SshServer.start());
  tearDown(() => server.close());

  Future<HostLinkViewModel> linkTo(SshServer server, {int tries = 5}) async {
    final link = HostLinkViewModel(
      HostConnection(
        saved: await server.saved(),
        connector: const SshConnectorDartssh(timeout: Duration(seconds: 2)),
        launcher: HostLauncher(server.profile),
        answerTime: const Duration(milliseconds: 500),
      ),
      tries: tries,
      firstWait: const Duration(milliseconds: 50),
    );
    addTearDown(link.dispose);
    return link;
  }

  Future<List<LinkState>> until<T extends LinkState>(
    HostLinkViewModel link,
  ) async {
    final seen = <LinkState>[];
    void note() => seen.add(link.state);
    link.addListener(note);
    for (var i = 0; i < 400 && link.state is! T; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 20));
    }
    link.removeListener(note);
    expect(link.state, isA<T>());
    return seen;
  }

  test('it tells who answers', () async {
    await server.serve('1.2.3');
    final link = await linkTo(server);
    await link.connect();
    final open = link.state as LinkOpen;
    expect((open.host.app, open.host.version), ('demo', '1.2.3'));
  });

  test('a stopped host is told, and can be started', () async {
    await server.installHost('new');
    final link = await linkTo(server);
    await link.connect();
    expect((link.state as LinkFailed).failure, isA<HostNotRunning>());
    await link.startHost();
    expect(link.state, isA<LinkOpen>());
  });

  test('a lost connection is made again', () async {
    await server.serve('one');
    final link = await linkTo(server);
    await link.connect();
    await server.down();
    await until<LinkReconnecting>(link);
    await server.up();
    await until<LinkOpen>(link);
  });

  test('a computer that stays away is told after the last try', () async {
    await server.serve('one');
    final link = await linkTo(server, tries: 3);
    await link.connect();
    await server.down();
    await until<LinkReconnecting>(link);
    final seen = await until<LinkFailed>(link);
    expect(seen.whereType<LinkReconnecting>().last.number, 3);
    expect((link.state as LinkFailed).failure, isA<ComputerUnreachable>());
  });

  test('coming back to the app finds a dead connection', () async {
    await server.serve('one');
    final link = await linkTo(server);
    await link.connect();
    await server.freezeSessions();
    await link.resume();
    expect(link.state, isA<LinkOpen>());
  });
}
