import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// A long column that opens at its end and stays there while it grows, unless
/// the person reads further up.
///
/// What was there at the start ([before]) grows upwards from the middle and
/// what comes later ([after]) downwards, so nothing the person reads moves, and
/// only what is in sight is built.
class FollowScroll extends StatefulWidget {
  /// A column of [before], the nearest to the end first, and then [after].
  const new({
    required this.beforeCount,
    required this.before,
    required this.afterCount,
    required this.after,
    super.key,
  });

  /// How many rows were there at the start.
  final int beforeCount;

  /// Builds one of them; 0 is the last.
  final IndexedWidgetBuilder before;

  /// How many rows came later.
  final int afterCount;

  /// Builds one of them.
  final IndexedWidgetBuilder after;

  @override
  State<FollowScroll> createState() => FollowScrollState();
}

/// Moves a [FollowScroll].
class FollowScrollState extends State<FollowScroll> {
  final GlobalKey<State<StatefulWidget>> _middle = GlobalKey();
  final _scroll = ScrollController();
  bool _following = true;

  /// Goes to the end and stays there.
  void toEnd() {
    if (!_scroll.hasClients) return;
    _scroll.jumpTo(_scroll.position.maxScrollExtent);
    if (!_following) setState(() => _following = true);
  }

  /// The end counts as reached within the height of one control.
  bool _moved(ScrollUpdateNotification moved) {
    if (moved.depth != 0) return false;
    final following = moved.metrics.extentAfter <= AlliedMobile.touchTarget;
    if (following != _following) setState(() => _following = following);
    return false;
  }

  bool _grew(ScrollMetricsNotification grew) {
    if (grew.depth == 0 && _following && grew.metrics.extentAfter > 0) toEnd();
    return false;
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Stack(
    children: [
      NotificationListener<ScrollMetricsNotification>(
        onNotification: _grew,
        child: NotificationListener<ScrollUpdateNotification>(
          onNotification: _moved,
          child: CustomScrollView(
            controller: _scroll,
            center: _middle,
            // a short chat starts at the top, a long one ends at the bottom
            anchor: widget.beforeCount == 0 ? 0 : 1,
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(
                  AlliedMobile.marginCompact,
                  AlliedMobile.marginCompact,
                  AlliedMobile.marginCompact,
                  0,
                ),
                sliver: SliverList.builder(
                  itemCount: widget.beforeCount,
                  itemBuilder: widget.before,
                ),
              ),
              SliverPadding(
                key: _middle,
                padding: EdgeInsets.fromLTRB(
                  AlliedMobile.marginCompact,
                  widget.beforeCount == 0 ? AlliedMobile.marginCompact : 0,
                  AlliedMobile.marginCompact,
                  AlliedDensity.inset,
                ),
                sliver: SliverList.builder(
                  itemCount: widget.afterCount,
                  itemBuilder: widget.after,
                ),
              ),
            ],
          ),
        ),
      ),
      if (!_following)
        PositionedDirectional(
          end: AlliedMobile.marginCompact,
          bottom: AlliedDensity.inset,
          child: Button.icon(
            variant: ButtonVariant.secondary,
            round: true,
            icon: const Icon(LucideIcons.arrowDown),
            label: HarnessLocalizations.of(context).toEnd,
            onPressed: toEnd,
          ),
        ),
    ],
  );
}
