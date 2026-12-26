import 'package:allied_harness/src/connection/data/computer_repository.dart';
import 'package:allied_harness/src/connection/data/host_connection.dart';
import 'package:allied_harness/src/connection/data/key_file_picker.dart';
import 'package:allied_harness/src/connection/domain/computer.dart';
import 'package:allied_harness/src/connection/domain/connection_failure.dart';
import 'package:allied_harness/src/connection/domain/host_key.dart';
import 'package:allied_harness/src/connection/domain/key_file.dart';
import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:allied_harness/src/connection/domain/sign_in.dart';
import 'package:flutter/foundation.dart';

/// Makes the way to a computer that is not saved yet.
typedef HostConnector = HostConnection Function(SavedComputer saved);

/// The form that adds a computer: it tries the connection before it saves.
class AddComputerViewModel extends ChangeNotifier {
  /// A form that saves in [_computers] what [_connect] reached.
  new({
    required this._computers,
    required this._connect,
    this._keys = const KeyFilePicker(),
  });

  final ComputerRepository _computers;
  final HostConnector _connect;
  final KeyFilePicker _keys;

  String _address = '';
  String _user = '';
  String _password = '';
  String _passphrase = '';
  KeyFile? _key;
  bool _byKey = true;
  bool _startsHost = true;
  bool _busy = false;
  bool _disposed = false;
  HostKey? _asked;
  ConnectionFailure? _failure;
  SavedComputer? _added;

  /// Whether the phone signs in with a key.
  bool get byKey => _byKey;

  /// The key picked.
  KeyFile? get key => _key;

  /// Whether the picked key asks for a passphrase.
  bool get needsPassphrase => switch (_key) {
    final key? => _keys.needsPassphrase(key),
    null => false,
  };

  /// Whether the phone may start the host.
  bool get startsHost => _startsHost;

  /// Whether a connection is being tried.
  bool get busy => _busy;

  /// The key of a computer met for the first time, for the person to compare.
  HostKey? get asked => _asked;

  /// Why the last try failed.
  ConnectionFailure? get failure => _failure;

  /// The computer, once it is reached and saved.
  SavedComputer? get added => _added;

  /// Whether enough is filled in to try.
  bool get ready =>
      !_busy &&
      _address.isNotEmpty &&
      _user.isNotEmpty &&
      (_byKey ? _key != null : _password.isNotEmpty);

  /// Takes what the person types.
  void write({
    String? address,
    String? user,
    String? password,
    String? passphrase,
  }) => _change(() {
    _address = address?.trim() ?? _address;
    _user = user?.trim() ?? _user;
    _password = password ?? _password;
    _passphrase = passphrase ?? _passphrase;
  });

  /// Signs in with a key, or with the password.
  void signInByKey({required bool byKey}) => _change(() => _byKey = byKey);

  /// Lets the phone start the host, or not.
  void startHost({required bool allowed}) =>
      _change(() => _startsHost = allowed);

  /// Lets the person pick the key file.
  Future<void> pickKey() async {
    final key = await _keys.pick();
    if (key != null) _change(() => _key = key);
  }

  /// Tries the connection, and saves the computer when it works.
  Future<void> connect() => _reach(null);

  /// The person agrees to the key they were asked about.
  Future<void> trust() => _reach(_asked);

  /// The person does not agree to the key.
  void refuse() => _change(() => _asked = null);

  Future<void> _reach(HostKey? trusted) async {
    if (!ready) return;
    _change(() {
      _busy = true;
      _asked = null;
    });
    final saved = _filled(trusted);
    final connection = _connect(saved);
    try {
      await (_startsHost ? connection.startHost() : connection.findAddress());
      await _computers.save(saved);
      _change(() => _added = saved);
    } on HostKeyUnknown catch (unknown) {
      _change(() => _asked = unknown.key);
    } on ConnectionFailure catch (failure) {
      _change(() => _failure = failure);
    } finally {
      _change(() => _busy = false, keep: true);
      await connection.close();
    }
  }

  SavedComputer _filled(HostKey? trusted) {
    // `host:port`, where the port is not the usual one
    final (host, port) = switch (_address.split(':')) {
      [final host, final port] when int.tryParse(port) != null => (
        host,
        int.parse(port),
      ),
      _ => (_address, 22),
    };
    return SavedComputer(
      computer: Computer(
        name: host,
        address: host,
        port: port,
        user: _user,
        startsHost: _startsHost,
      ),
      signIn: _byKey
          ? KeySignIn(
              _key!.pem,
              passphrase: needsPassphrase ? _passphrase : null,
            )
          : PasswordSignIn(_password),
      trusted: trusted,
    );
  }

  /// Changes the form; the last failure goes unless it is to [keep].
  void _change(VoidCallback change, {bool keep = false}) {
    if (_disposed) return;
    if (!keep) _failure = null;
    change();
    notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
