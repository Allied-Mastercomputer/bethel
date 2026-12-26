import 'dart:math';

final Random _random = Random.secure();

/// A new id for a command.
///
/// A host runs a command with the same id once: send the same id when a call
/// is tried again, and a new one for a new command.
String newRequestId() => [
  for (var i = 0; i < 16; i++)
    _random.nextInt(256).toRadixString(16).padLeft(2, '0'),
].join();
