import 'dart:async';

import 'package:allied_harness/src/connection/domain/saved_computer.dart';
import 'package:allied_harness/src/connection/view_models/add_computer_view_model.dart';
import 'package:allied_harness/src/connection/widgets/failure_card.dart';
import 'package:allied_harness/src/connection/widgets/sign_in_fields.dart';
import 'package:allied_harness/src/connection/widgets/trust_sheet.dart';
import 'package:allied_harness/src/harness_profile.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/services.dart' show TextInputAction, TextInputType;
import 'package:flutter/widgets.dart';

/// Adds a computer: its address, the user, how to sign in, and whether the
/// phone starts the host there.
class AddComputerScreen extends StatefulWidget {
  /// The screen of [form] for the harness of [profile].
  const new({
    required this.form,
    required this.profile,
    required this.onAdded,
    this.onLeave,
    super.key,
  });

  /// The form.
  final AddComputerViewModel form;

  /// The harness.
  final HarnessProfile profile;

  /// The computer is reached and saved.
  final ValueChanged<SavedComputer> onAdded;

  /// The way back; none on the first run.
  final VoidCallback? onLeave;

  @override
  State<AddComputerScreen> createState() => _AddComputerScreenState();
}

class _AddComputerScreenState extends State<AddComputerScreen> {
  final TextEditingController _address = TextEditingController();
  bool _asking = false;

  AddComputerViewModel get _form => widget.form;

  @override
  void initState() {
    super.initState();
    _form.addListener(_follow);
  }

  @override
  void dispose() {
    _form.removeListener(_follow);
    _address.dispose();
    super.dispose();
  }

  void _follow() {
    if (_form.added case final added?) return widget.onAdded(added);
    if (_form.asked != null && !_form.busy && !_asking) unawaited(_ask());
  }

  Future<void> _ask() async {
    _asking = true;
    final agreed = await showTrustSheet(
      context,
      address: _address.text.trim(),
      key: _form.asked!,
    );
    _asking = false;
    if (!mounted) return;
    if (agreed) {
      await _form.trust();
    } else {
      _form.refuse();
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: _form,
    builder: (context, _) {
      final texts = HarnessLocalizations.of(context);
      final quiet = AlliedType.copy14.copyWith(
        color: context.colors.textSecondary,
      );
      return Screen(
        label: texts.addTitle,
        padding: const EdgeInsets.all(AlliedMobile.marginCompact),
        top: ScreenHeader(
          title: texts.addTitle,
          large: widget.onLeave == null,
          leaveLabel: widget.onLeave == null ? null : texts.back,
          onLeave: widget.onLeave,
        ),
        bottom: ActionBar(
          stacked: true,
          child: Button(
            onPressed: _form.ready ? _form.connect : null,
            child: Text(_form.busy ? texts.connecting : texts.connect),
          ),
        ),
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AlliedDensity.sectionGap,
            children: [
              Text(texts.addIntro, style: quiet),
              if (_form.failure case final failure?)
                FailureCard(
                  failure: failure,
                  computer: _address.text.trim(),
                  profile: widget.profile,
                ),
              Field(
                label: texts.address,
                child: Input(
                  label: texts.address,
                  controller: _address,
                  keyboardType: TextInputType.url,
                  textInputAction: TextInputAction.next,
                  autocorrect: false,
                  onChanged: (text) => _form.write(address: text),
                ),
              ),
              Field(
                label: texts.user,
                child: Input(
                  label: texts.user,
                  autocorrect: false,
                  textInputAction: TextInputAction.next,
                  autofillHints: const [AutofillHints.username],
                  onChanged: (text) => _form.write(user: text),
                ),
              ),
              SignInFields(form: _form),
              Field(
                label: texts.hostOnPc(widget.profile.name),
                child: Tabs<bool>(
                  label: texts.hostOnPc(widget.profile.name),
                  variant: TabsVariant.segmented,
                  value: _form.startsHost,
                  tabs: [
                    SegmentItem(value: true, label: texts.startForMe),
                    SegmentItem(value: false, label: texts.alreadyRunning),
                  ],
                  onValueChange: (allowed) => _form.startHost(allowed: allowed),
                ),
              ),
              if (_form.startsHost)
                Text(
                  texts.startHint(widget.profile.startCommand.join(' ')),
                  style: quiet,
                ),
            ],
          ),
        ],
      );
    },
  );
}
