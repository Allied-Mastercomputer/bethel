import 'dart:convert';
import 'dart:io';

import 'package:allied_harness/allied_harness.dart';

/// A real SSH server on this machine, for the account that runs the test, and
/// a host behind it. Everything it writes lies in a folder of its own.
class SshServer {
  new _(this._folder, this.port);

  /// Starts one; its program is named by `ALLIED_TEST_SSHD`.
  static Future<SshServer> start() async {
    final folder = await Directory.systemTemp.createTemp('ssh');
    final server = SshServer._(folder, await _freePort());
    await server._makeKey('host');
    await server._makeKey('user');
    await File('${folder.path}/user.pub').copy('${folder.path}/authorized');
    await Directory('${folder.path}/state/demo').create(recursive: true);
    await server.up();
    return server;
  }

  /// The harness of the host behind it.
  HarnessProfile get profile => HarnessProfile(
    name: 'Demo',
    stateFolder: 'demo',
    startCommand: ['${_folder.path}/demo', 'serve'],
  );

  /// Its port.
  final int port;

  final Directory _folder;
  Process? _process;
  HttpServer? _host;

  static String get _program =>
      Platform.environment['ALLIED_TEST_SSHD'] ??
      (throw StateError('ALLIED_TEST_SSHD names no sshd: use the dev shell'));

  /// Where a session finds its commands: where the test finds them.
  static String get _tools => Platform.environment['PATH']!;

  static Future<int> _freePort() async {
    final socket = await ServerSocket.bind('127.0.0.1', 0);
    final port = socket.port;
    await socket.close();
    return port;
  }

  Future<void> _makeKey(String name) async {
    final made = await Process.run('${File(_program).parent.path}/ssh-keygen', [
      ...['-q', '-t', 'ed25519', '-N', '', '-f', '${_folder.path}/$name'],
    ]);
    if (made.exitCode != 0) throw StateError('ssh-keygen: ${made.stderr}');
  }

  /// Gives the server another host key, as a computer that was set up anew.
  Future<void> changeHostKey() async {
    await File('${_folder.path}/host').delete();
    await File('${_folder.path}/host.pub').delete();
    await _makeKey('host');
  }

  /// Starts the SSH server.
  Future<void> up() async {
    final path = _folder.path;
    await File('$path/config').writeAsString('''
Port $port
ListenAddress 127.0.0.1
HostKey $path/host
AuthorizedKeysFile $path/authorized
PidFile none
PasswordAuthentication no
KbdInteractiveAuthentication no
StrictModes no
SetEnv XDG_STATE_HOME=$path/state SHELL=/bin/sh PATH=$_tools
''');
    _process = await Process.start(_program, [
      '-D',
      '-e',
      '-f',
      '$path/config',
    ]);
    for (var i = 0; i < 100; i++) {
      try {
        (await Socket.connect('127.0.0.1', port)).destroy();
        return;
      } on SocketException {
        await Future<void>.delayed(const Duration(milliseconds: 20));
      }
    }
    throw StateError('sshd did not start');
  }

  /// Stops it with every session, as a computer that goes to sleep.
  Future<void> down() async {
    final pid = _process?.pid;
    if (pid == null) return;
    // the sessions are processes of their own
    for (final child in await _children(pid)) {
      Process.killPid(child, ProcessSignal.sigkill);
    }
    _process?.kill(ProcessSignal.sigkill);
    await _process?.exitCode;
    _process = null;
  }

  /// Stops the open sessions without a word, as a phone that slept finds them;
  /// the server takes new ones.
  Future<void> freezeSessions() async {
    for (final child in await _children(_process!.pid)) {
      Process.killPid(child, ProcessSignal.sigstop);
    }
  }

  Future<List<int>> _children(int pid) async {
    final all = <int>[];
    for (final entry in Directory('/proc').listSync()) {
      final child = int.tryParse(entry.path.split('/').last);
      if (child == null) continue;
      try {
        final stat = File('/proc/$child/stat').readAsStringSync();
        final parent = stat.substring(stat.lastIndexOf(')') + 2).split(' ')[1];
        if (int.parse(parent) == pid) {
          all.addAll([child, ...await _children(child)]);
        }
      } on FileSystemException {
        continue; // it ended meanwhile
      }
    }
    return all;
  }

  /// Runs the host, which takes [token].
  Future<void> serve(String token) async {
    await _listen(token);
    await File(_connectFile).writeAsString(_connect(token, pid));
  }

  /// Leaves the host to be started by its command, with [token].
  Future<void> installHost(String token) async {
    await _listen(token);
    final program = File('${_folder.path}/demo');
    await program.writeAsString(
      '#!/bin/sh\nsleep 0.2\n'
      "printf '%s' '${_connect(token, pid)}' > '$_connectFile'\n",
    );
    await Process.run('chmod', ['+x', program.path]);
  }

  /// Leaves the file of a host that was killed.
  Future<void> leaveOldFile() =>
      File(_connectFile).writeAsString(_connect('old', 0x3ffffffe));

  /// Stops the host.
  Future<void> stopHost() async {
    await _host?.close(force: true);
    _host = null;
    final file = File(_connectFile);
    if (file.existsSync()) await file.delete();
  }

  String get _connectFile => '${_folder.path}/state/demo/serve.json';

  String _connect(String token, int pid) => jsonEncode({
    'url': 'http://127.0.0.1:${_host?.port ?? 1}',
    'token': token,
    'pid': pid,
  });

  Future<void> _listen(String token) async {
    final host = _host = await HttpServer.bind('127.0.0.1', 0);
    host.listen((request) async {
      final own =
          request.headers.value('host') == '127.0.0.1:${host.port}' &&
          request.headers.value('authorization') == 'Bearer $token';
      final asked = await utf8.decodeStream(request);
      request.response.statusCode = own ? 200 : 401;
      if (own) {
        request.response.write(
          jsonEncode({
            'rpc_id': (jsonDecode(asked) as Map)['rpc_id'],
            'result': {
              'ok': {'app': 'demo', 'version': token, 'protocol': 1},
            },
          }),
        );
      }
      await request.response.close();
    });
  }

  /// This server as the phone would save it.
  Future<SavedComputer> saved({bool trusted = true}) async => SavedComputer(
    computer: Computer(
      name: 'Home PC',
      address: '127.0.0.1',
      port: port,
      user: Platform.environment['USER'] ?? Platform.environment['LOGNAME']!,
    ),
    signIn: KeySignIn(await File('${_folder.path}/user').readAsString()),
    trusted: trusted ? await hostKey() : null,
  );

  /// The key the server shows, as `ssh-keygen` prints it on the computer.
  Future<HostKey> hostKey() async {
    final shown = await Process.run(
      '${File(_program).parent.path}/ssh-keygen',
      ['-lf', '${_folder.path}/host.pub'],
    );
    return HostKey(
      type: 'ssh-ed25519',
      fingerprint: (shown.stdout as String).split(' ')[1],
    );
  }

  /// A key the server does not take.
  Future<SignIn> strangerKey() async {
    await _makeKey('stranger');
    return KeySignIn(await File('${_folder.path}/stranger').readAsString());
  }

  /// Stops everything and removes the folder.
  Future<void> close() async {
    await stopHost();
    await down();
    await _folder.delete(recursive: true);
  }
}
