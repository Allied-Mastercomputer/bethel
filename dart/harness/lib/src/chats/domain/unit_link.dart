import 'package:allied_harness_api/allied_harness_api.dart';
import 'package:meta/meta.dart';

/// The address of a unit in an answer: `unit:<kind>/<key>`, with
/// `?workspace=<id>` for a unit outside of the chat's own workspace.
@immutable
final class UnitLink {
  const new _({required this.kind, required this.key, this.workspace});

  static const _scheme = 'unit:';
  static const _workspace = 'workspace=';

  /// A code block or a piece of code, or a link to a unit with its words.
  static final _links = RegExp(
    r'```[\s\S]*?(?:```|$)|`[^`\n]*`|'
    r'\[([^\]\n]*)\]\(<?(unit:[^\s)>]*)>?(?:\s+"[^"\n]*")?\)',
  );

  static final _broken = RegExp('%(?![0-9A-Fa-f]{2})');
  static final _foreign = RegExp(r'[^\x00-\x7F]+');

  /// Reads [address]; null for one that is no unit's or is broken. The key may
  /// hold a plain slash, and letters that are not encoded are taken as they
  /// are.
  static UnitLink? read(String address) {
    if (!isUnit(address)) return null;
    final rest = address.substring(_scheme.length);
    final mark = rest.indexOf('?');
    final unit = mark < 0 ? rest : rest.substring(0, mark);
    final query = mark < 0 ? null : rest.substring(mark + 1);
    final slash = unit.indexOf('/');
    if (slash < 0 || !(query?.startsWith(_workspace) ?? true)) return null;
    final kind = _decoded(unit.substring(0, slash));
    final key = _decoded(unit.substring(slash + 1));
    final workspace = query == null
        ? null
        : _decoded(query.substring(_workspace.length));
    if (kind == null || key == null) return null;
    if (query != null && workspace == null) return null;
    return UnitLink._(
      kind: kind,
      key: key,
      workspace: workspace == null ? null : WorkspaceId(workspace),
    );
  }

  /// Whether [address] means a unit, broken or not.
  static bool isUnit(String address) => address.startsWith(_scheme);

  /// The markdown [text] with the words alone in place of each link to a unit
  /// that does not open. Code stays as it is.
  static String plain(String text, {required bool Function(String) opens}) =>
      text.contains(_scheme)
      ? text.replaceAllMapped(_links, (link) {
          final address = link[2];
          return address == null || opens(address) ? link[0]! : link[1]!;
        })
      : text;

  /// The kind of unit, a word of the host's.
  final String kind;

  /// Which unit of the kind.
  final String key;

  /// Its workspace; null for the chat's own.
  final WorkspaceId? workspace;

  /// The same unit with its workspace told, for a chat that works in [home];
  /// null when nothing tells it.
  UnitLink? within(WorkspaceId? home) => switch (workspace ?? home) {
    final workspace? => UnitLink._(kind: kind, key: key, workspace: workspace),
    null => null,
  };

  /// [part] without its encoding; null when it is empty or no text.
  static String? _decoded(String part) {
    if (part.isEmpty || _broken.hasMatch(part)) return null;
    try {
      return Uri.decodeComponent(
        part.replaceAllMapped(
          _foreign,
          (letters) => Uri.encodeComponent(letters[0]!),
        ),
      );
    } on FormatException {
      return null;
    }
  }
}
