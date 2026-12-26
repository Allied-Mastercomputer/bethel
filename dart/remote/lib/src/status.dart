/// The connection that carries the streams.
sealed class RemoteStatus {
  const RemoteStatus();
}

/// No stream is followed, so there is no connection.
final class RemoteIdle extends RemoteStatus {
  /// No connection is needed.
  const RemoteIdle();
}

/// A connection is being made.
final class RemoteConnecting extends RemoteStatus {
  /// The first try.
  const RemoteConnecting();
}

/// The streams are live.
final class RemoteOpen extends RemoteStatus {
  /// The host answers.
  const RemoteOpen();
}

/// The connection was lost, or was not made. It is tried again.
final class RemoteWaiting extends RemoteStatus {
  /// The next try comes in [delay]; [cause] ended the last one.
  const RemoteWaiting(this.delay, {this.cause});

  /// How long until the next try.
  final Duration delay;

  /// Why the last try failed, when it is known.
  final Object? cause;
}

/// The client was closed.
final class RemoteClosed extends RemoteStatus {
  /// Nothing comes any more.
  const RemoteClosed();
}
