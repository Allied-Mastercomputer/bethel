# allied_remote

Calls the methods and follows the streams of a harness API, for apps written in Dart. It has no Flutter in it. The types
and a function per method come from the generated package of an API (`allied_harness_api` for the groups every harness
has), which stands on this one.

```dart
final remote = RemoteClient(
  () async => RemoteAddress(Uri.parse('http://127.0.0.1:7000'), token: token),
);
final api = HarnessApi(remote);

final sessions = await api.session.list(const SessionListParams());

final heard = api.session.follow(SessionFollowParams(session: id)).listen((item) {
  switch (item) {
    case SessionFollowItemSnapshot(): // takes the place of all before
    case SessionFollowItemEvent():
    default: // of a newer host: pass over it
  }
});
```

- **The address** is asked for again before every connection and when the host refuses the token, since a host that was
  started again has another token. Through a tunnel, give the host's own `address:port` as `host`.
- **Errors** are `ApiException`s: `code` is one of the API's, or `transport/failed` when the host was not reached. A call
  that failed on the way may have run; a command sent again with the same request id runs once.
- **Streams** share one WebSocket, made for the first and closed after the last. A lost connection is tried again by
  itself, and every stream begins again with a snapshot. `statuses` tells how it stands; `reconnectNow()` is for an app
  that comes back to the front.
- **A newer host** is no error: an unknown variant is `…Unrecognized` with its JSON, an unknown word is `unrecognized`, an
  unknown property is passed over.
