import 'dart:convert';

import 'package:meta/meta.dart';

/// What a running host writes about itself in `serve.json`.
@immutable
final class ServedHost {
  /// The host at [url], which takes [token] and runs as [pid].
  const new({required this.url, required this.token, required this.pid});

  /// Reads the file's [text]; null when it is not such a file.
  static ServedHost? parse(String text) {
    try {
      final json = jsonDecode(text);
      if (json case {
        'url': final String url,
        'token': final String token,
        'pid': final int pid,
      }) {
        return ServedHost(url: Uri.parse(url), token: token, pid: pid);
      }
    } on FormatException {
      return null;
    }
    return null;
  }

  /// Where it listens, as the computer itself reaches it.
  final Uri url;

  /// The token it takes; another one after each start.
  final String token;

  /// Its process.
  final int pid;
}
