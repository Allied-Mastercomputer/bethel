import 'package:allied_harness/src/connection/data/remote_shell.dart';
import 'package:allied_harness/src/connection/data/served_host.dart';
import 'package:allied_harness/src/connection/data/ssh_connector.dart';
import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/harness_profile.dart';

/// Finds the host on a computer, and starts it there.
class HostLauncher {
  /// The host of [profile]; [startTime] is how long it may take to come up.
  const new(
    this.profile, {
    this.startTime = const Duration(seconds: 20),
    this.pause = const Duration(milliseconds: 300),
  });

  /// The harness.
  final HarnessProfile profile;

  /// How long a start may take.
  final Duration startTime;

  /// How long to wait between two looks for a starting host.
  final Duration pause;

  /// The host that runs on the computer of [session], or null.
  Future<ServedHost?> find(SshSession session) async {
    final file =
        r'${XDG_STATE_HOME:-$HOME/.local/state}'
        '/${profile.stateFolder}/serve.json';
    final read = await session.run(inSh('cat "$file" 2>/dev/null'));
    final host = ServedHost.parse(read.text);
    if (host == null) return null;
    // a host that was killed leaves its file behind
    final alive = await session.run(inSh('kill -0 ${host.pid} 2>/dev/null'));
    return alive.exitCode == 0 ? host : null;
  }

  /// Starts the host on the computer of [session] and waits until it runs.
  ///
  /// It outlives the session. Throws a [ConnectionFailure].
  Future<ServedHost> start(SshSession session) async {
    final program = profile.startCommand.first;
    final command = profile.startCommand.map(shellWord).join(' ');
    final started = await session.run(
      inLoginShell(
        'command -v ${shellWord(program)} >/dev/null || exit 127; '
        'nohup $command >/dev/null 2>&1 </dev/null &',
      ),
    );
    if (started.exitCode == 127) throw HostNotInstalled(program);
    final watch = Stopwatch()..start();
    while (watch.elapsed < startTime) {
      if (await find(session) case final host?) return host;
      await Future<void>.delayed(pause);
    }
    throw const HostNotStarting();
  }
}
