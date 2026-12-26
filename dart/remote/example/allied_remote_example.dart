import 'dart:io';

import 'package:allied_remote/allied_remote.dart';
import 'package:allied_remote/codec.dart';

/// Asks a host who it is, and prints its log until Ctrl-C:
/// `dart run example/allied_remote_example.dart <address> <token>`.
///
/// An app calls the functions of the generated package instead of [Remote]'s.
Future<void> main(List<String> arguments) async {
  final [address, token] = arguments;
  final remote = RemoteClient(
    () async => RemoteAddress(Uri.parse(address), token: token),
  );
  final host = await remote.call('harness/system/hello', {}, mapOf(readAny));
  stdout.writeln('${host['app']} ${host['version']}');
  remote.statuses.listen((status) => stdout.writeln(status.runtimeType));
  final log = remote.follow('harness/system/logs', {
    'log': 'daemon',
  }, mapOf(readAny));
  await for (final item in log) {
    stdout.writeln(item);
  }
}
