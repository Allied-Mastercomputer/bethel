import 'codec.dart';

/// A call or a stream that failed.
///
/// [code] is one of the API's codes, such as `request/invalid`, or
/// [transportFailed] when the host could not be reached or answered outside
/// the protocol.
final class ApiException implements Exception {
  /// A failure with [code], said in [message].
  const ApiException(this.code, this.message, {this.details, this.cause});

  /// Reads the error a host sent.
  factory ApiException.fromJson(Object? json) {
    final fields = readFields(json);
    return ApiException(
      fields.read('code', readText),
      fields.read('message', readText),
      details: fields.maybe<Object>('details', (json) => json!),
    );
  }

  /// The code of a failure on the way to the host or back.
  static const transportFailed = 'transport/failed';

  /// What kind of failure it is.
  final String code;

  /// What went wrong, in words.
  final String message;

  /// More about it, when the method documents some.
  final Object? details;

  /// The error under a [transportFailed].
  final Object? cause;

  /// Whether the failure is on the way, so that the same call may succeed later.
  bool get isTransport => code == transportFailed;

  @override
  String toString() => 'ApiException($code): $message';
}
