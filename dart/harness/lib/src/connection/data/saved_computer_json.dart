import 'package:allied_harness/src/connection/domain/computer.dart';
import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:allied_harness/src/connection/domain/sign_in.dart';

/// [saved] as the phone stores it. It holds the secret.
Map<String, Object?> savedComputerToJson(SavedComputer saved) => {
  'name': saved.computer.name,
  'address': saved.computer.address,
  'port': saved.computer.port,
  'user': saved.computer.user,
  'starts_host': saved.computer.startsHost,
  'sign_in': switch (saved.signIn) {
    KeySignIn(:final pem, :final passphrase) => {
      'key': pem,
      'passphrase': passphrase,
    },
    PasswordSignIn(:final password) => {'password': password},
  },
  'trusted': switch (saved.trusted) {
    HostKey(:final type, :final fingerprint) => {
      'type': type,
      'fingerprint': fingerprint,
    },
    null => null,
  },
};

/// The computer that [savedComputerToJson] wrote as [json].
SavedComputer savedComputerFromJson(Map<String, Object?> json) => SavedComputer(
  computer: Computer(
    name: json['name']! as String,
    address: json['address']! as String,
    port: json['port']! as int,
    user: json['user']! as String,
    startsHost: json['starts_host']! as bool,
  ),
  signIn: switch (json['sign_in']) {
    {'key': final String pem, 'passphrase': final String? passphrase} =>
      KeySignIn(pem, passphrase: passphrase),
    {'password': final String password} => PasswordSignIn(password),
    _ => throw const FormatException('expected a sign-in'),
  },
  trusted: switch (json['trusted']) {
    {'type': final String type, 'fingerprint': final String fingerprint} =>
      HostKey(type: type, fingerprint: fingerprint),
    _ => null,
  },
);
