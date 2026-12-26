import 'package:allied_harness/src/connection/domain/key_file.dart';
import 'package:dartssh2/dartssh2.dart';
import 'package:file_selector/file_selector.dart';

/// Lets the person pick a private key among the phone's files.
class KeyFilePicker {
  /// The picker of the phone.
  const new();

  /// The file picked; null when the person picks none.
  Future<KeyFile?> pick() async {
    final file = await openFile();
    if (file == null) return null;
    return KeyFile(name: file.name, pem: await file.readAsString());
  }

  /// Whether [key] opens only with a passphrase.
  bool needsPassphrase(KeyFile key) {
    try {
      return SSHKeyPair.isEncryptedPem(key.pem);
    } on Object {
      return false; // no key at all: the sign-in tells
    }
  }
}
