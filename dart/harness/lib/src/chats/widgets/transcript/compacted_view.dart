import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The line across a chat where the agent began to work from a summary of what
/// was said before; a tap opens the summary under it.
class CompactedView extends StatefulWidget {
  /// The mark of [part].
  const new({required this.part, super.key});

  /// Where the chat was shortened.
  final CompactedPart part;

  @override
  State<CompactedView> createState() => _CompactedViewState();
}

class _CompactedViewState extends State<CompactedView> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final summary = widget.part.summary ?? '';
    if (summary.isEmpty) return const _Line(pressed: false);
    const expand = AlliedMotion.expand;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          expanded: _open,
          child: Press(
            onPressed: () => setState(() => _open = !_open),
            builder: (context, states) => FocusRing(
              visible: states.contains(WidgetState.focused),
              radius: AlliedRadius.control,
              child: _Line(pressed: states.contains(WidgetState.pressed)),
            ),
          ),
        ),
        AnimatedSize(
          duration: expand.durationIn(context),
          curve: expand.curve,
          alignment: Alignment.topCenter,
          child: _open
              ? Markdown(
                  text: summary,
                  copyLabel: texts.copy,
                  copiedLabel: texts.copied,
                )
              : const SizedBox(width: double.infinity),
        ),
      ],
    );
  }
}

/// The words of the mark between two thin lines.
class _Line extends StatelessWidget {
  const new({required this.pressed});

  final bool pressed;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const gap = AlliedDensity.rowGap;
    const sides = EdgeInsets.symmetric(
      horizontal: gap + AlliedDensity.sectionGap,
    );
    return LayoutBuilder(
      builder: (context, room) => Row(
        spacing: gap,
        children: [
          const Expanded(child: Separator()),
          ConstrainedBox(
            // long words leave a piece of the line on both sides
            constraints: BoxConstraints(
              maxWidth: room.maxWidth - sides.horizontal,
            ),
            child: Text(
              HarnessLocalizations.of(context).compacted,
              textAlign: TextAlign.center,
              style: AlliedType.copy13.copyWith(
                color: pressed ? c.textPrimary : c.textSecondary,
              ),
            ),
          ),
          const Expanded(child: Separator()),
        ],
      ),
    );
  }
}
