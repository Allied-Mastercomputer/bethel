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
    this.onOpenLink,
  });

  /// What to write, shown in the empty composer.
  final String placeholder;

  /// The name of a tool as a person reads it.
  final String Function(String tool) toolLabel;

  /// The first messages offered for a new chat.
  final List<ChatOpening> openings;

  /// Opens a link of an answer; without it links do nothing.
  final ValueChanged<String>? onOpenLink;

  static String _asIs(String tool) => tool;
}
