import 'package:allied_harness/src/chats/data/link_browser.dart';
import 'package:flutter/widgets.dart';

/// A first message the app offers for a new chat.
@immutable
class ChatOpening {
  /// Offers to say [text].
  const new({required this.text, this.detail});

  /// What is said.
  final String text;

  /// What it is about.
  final String? detail;
}

/// What an app says about its chats, in its own words.
@immutable
class ChatsConfig {
  /// The words of an app.
  const new({
    required this.placeholder,
    this.toolLabel = _asIs,
    this.openings = const [],
    this.openLink = openInBrowser,
  });

  /// What to write, shown in the empty composer.
  final String placeholder;

  /// The name of a tool as a person reads it.
  final String Function(String tool) toolLabel;

  /// The first messages offered for a new chat.
  final List<ChatOpening> openings;

  /// Opens the address of a link in an answer; false when it does not open.
  final Future<bool> Function(String address) openLink;

  static String _asIs(String tool) => tool;
}
