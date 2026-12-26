/// Where a host is reached, and what lets a client in.
final class RemoteAddress {
  /// The host at [url], such as `http://127.0.0.1:7000`, which takes [token].
  ///
  /// A host answers only requests made to its own address. When [url] leads
  /// there through a tunnel with a port of its own, [host] is the host's own
  /// `address:port`.
  const RemoteAddress(this.url, {required this.token, this.host});

  /// Where to connect.
  final Uri url;

  /// The token of the host. It is another one after each start of the host.
  final String token;

  /// The host's own `address:port`; that of [url] when null.
  final String? host;

  /// The headers of every request.
  Map<String, String> get headers => {
    'authorization': 'Bearer $token',
    'host': host ?? url.authority,
  };

  /// The address without its token, which belongs in no log.
  @override
  String toString() => 'RemoteAddress($url)';
}
