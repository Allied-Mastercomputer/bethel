import 'package:meta/meta.dart';

/// How the phone proves who it is. It says nothing of its secret in a log.
@immutable
sealed class SignIn {
  const new();
}

/// By a private key.
final class KeySignIn extends SignIn {
  /// The key in [pem], opened with [passphrase] when it has one.
  const new(this.pem, {this.passphrase});

  /// The key file's text.
  final String pem;

  /// What opens the key.
  final String? passphrase;
}

/// By the account's password.
final class PasswordSignIn extends SignIn {
  /// The account's [password].
  const new(this.password);

  /// The password.
  final String password;
}
