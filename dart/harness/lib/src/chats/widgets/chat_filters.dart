import 'package:allied_harness/src/chats/domain/chat_filter.dart';
import 'package:allied_harness/src/chats/view_models/chat_list_view_model.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// The search over the chats and the filters under it.
class ChatFilters extends StatelessWidget {
  /// What narrows [list].
  const new({required this.list, super.key});

  /// The list.
  final ChatListViewModel list;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    final archived = FilterChip(
      label: texts.filterArchived,
      selected: list.archived,
      onSelectedChange: (on) => list.showArchived(on: on),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AlliedMobile.marginCompact,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AlliedDensity.stackGap,
        children: [
          SearchInput(
            label: texts.searchChats,
            placeholder: texts.searchChats,
            clearLabel: texts.clear,
            onValueChange: list.search,
          ),
          Semantics(
            container: true,
            label: texts.filters,
            child: Wrap(
              spacing: AlliedMobile.touchGap,
              children: [
                if (list.archived) archived,
                for (final filter in ChatFilter.values)
                  FilterChip(
                    label: switch (filter) {
                      ChatFilter.running => texts.filterRunning,
                      ChatFilter.waiting => texts.filterWaiting,
                      ChatFilter.pinned => texts.filterPinned,
                      ChatFilter.forked => texts.filterForked,
                    },
                    selected: list.isOn(filter),
                    onSelectedChange: (on) => list.filter(filter, on: on),
                  ),
                if (!list.archived) archived,
              ],
            ),
          ),
        ],
      ),
    );
  }
}
