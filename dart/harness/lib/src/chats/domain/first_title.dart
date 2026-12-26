import 'package:characters/characters.dart';

/// The longest title made from a message.
const _longest = 60;

/// The first title of a chat: the start of its first [message], cut at a word.
/// It can be changed later.
String firstTitle(String message) {
  final line = message.trim().split('\n').first.trim();
  final letters = line.characters;
  if (letters.length <= _longest) return line;
  final cut = letters.take(_longest - 1).toString();
  final space = cut.lastIndexOf(' ');
  return '${space > _longest ~/ 2 ? cut.substring(0, space) : cut}…';
}
