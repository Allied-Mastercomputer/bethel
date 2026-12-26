import 'package:allied_harness/src/chats/domain/part.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_harness_api/allied_harness_api.dart' hide RunStatus;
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
    final quiet = AlliedType.copy14.copyWith(
      color: context.colors.textSecondary,
    );
    final CompactedPart(:reason, :summary) = widget.part;
    if (summary == null || summary.isEmpty) {
      return _Line(child: Text(texts.compacted, style: quiet));
    }
    const expand = AlliedMotion.expand;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _Line(
          child: Semantics(
            expanded: _open,
            child: Button(
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              onPressed: () => setState(() => _open = !_open),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                spacing: AlliedDensity.inlineGap,
                children: [
                  Flexible(child: Text(texts.compacted)),
                  Icon(
                    _open ? LucideIcons.chevronUp : LucideIcons.chevronDown,
                    size: AlliedDensity.icon,
                  ),
                ],
              ),
            ),
          ),
        ),
        AnimatedSize(
          duration: expand.durationIn(context),
          curve: expand.curve,
          alignment: Alignment.topCenter,
          child: _open
              ? _Summary(
                  why: reason == CompactReason.auto
                      ? '${texts.compactedFull} ${texts.compactedFrom}'
                      : texts.compactedFrom,
                  summary: summary,
                )
              : const SizedBox(width: double.infinity),
        ),
      ],
    );
  }
}

/// The words of the mark between two thin lines.
class _Line extends StatelessWidget {
  const new({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    const gap = AlliedDensity.stackGap;
    // long words leave a piece of the line on both sides
    const sides = EdgeInsets.symmetric(horizontal: gap + gap);
    return LayoutBuilder(
      builder: (context, room) => Row(
        spacing: gap,
        children: [
          const Expanded(child: Separator()),
          ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: room.maxWidth - sides.horizontal,
            ),
            child: child,
          ),
          const Expanded(child: Separator()),
        ],
      ),
    );
  }
}

/// What the agent works from, and why.
class _Summary extends StatelessWidget {
  const new({required this.why, required this.summary});

  final String why;
  final String summary;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final texts = HarnessLocalizations.of(context);
    return Container(
      margin: const EdgeInsets.only(top: AlliedDensity.inset),
      padding: const EdgeInsets.all(AlliedDensity.stackGap),
      decoration: BoxDecoration(
        color: c.surfaceSunken,
        borderRadius: BorderRadius.circular(AlliedRadius.card),
        border: Border.all(color: c.lineSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AlliedDensity.stackGap,
        children: [
          Text(why, style: AlliedType.copy14.copyWith(color: c.textSecondary)),
          Markdown(
            text: summary,
            copyLabel: texts.copy,
            copiedLabel: texts.copied,
          ),
        ],
      ),
    );
  }
}
