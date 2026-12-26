import 'codec.dart';
import 'exception.dart';

/// A host as the generated classes use it. An app's tests can put their own in
/// its place.
abstract interface class Remote {
  /// Calls [method] with [params] and reads its result with [read].
  ///
  /// Throws an [ApiException] when the method fails or the host is not reached.
  Future<T> call<T>(String method, Object? params, FromJson<T> read);

  /// Follows [stream], opened with [params], and reads its items with [read].
  ///
  /// The stream is opened when it is listened to, and stopped when that ends.
  /// Its first item is a snapshot. After a lost connection it is opened again
  /// by itself, and a snapshot comes again: it takes the place of all before.
  /// An [ApiException] of the host ends it.
  Stream<T> follow<T>(String stream, Object? params, FromJson<T> read);
}
