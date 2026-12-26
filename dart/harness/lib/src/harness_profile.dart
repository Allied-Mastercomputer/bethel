import 'package:meta/meta.dart';

/// What an app tells about its harness; nothing here asks which one it is.
@immutable
final class HarnessProfile {
  /// The harness shown as [name], whose host keeps its files in
  /// [stateFolder] and is started by [startCommand].
  const new({
    required this.name,
    required this.stateFolder,
    required this.startCommand,
  });

  /// Its name, as a person reads it.
  final String name;

  /// The folder of its host under the computer's state folder.
  final String stateFolder;

  /// The command that starts its host, the program first.
  final List<String> startCommand;
}
