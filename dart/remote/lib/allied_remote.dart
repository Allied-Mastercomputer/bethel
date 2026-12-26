/// Calls the methods and follows the streams of a harness API.
///
/// A [RemoteClient] speaks to one host. The generated package of an API wraps
/// it with a function per method, typed by the API's contract:
///
/// ```dart
/// final remote = RemoteClient(
///   () async => RemoteAddress(Uri.parse('http://127.0.0.1:7000'), token: token),
/// );
/// final api = NotesApi(remote);
/// ```
library;

export 'src/address.dart';
export 'src/client.dart' show RemoteClient;
export 'src/exception.dart';
export 'src/remote.dart';
export 'src/request_id.dart';
export 'src/status.dart';
