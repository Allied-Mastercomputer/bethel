import 'package:allied_harness/src/connection/view_models/add_computer_view_model.dart';
import 'package:allied_harness/src/l10n/harness_localizations.dart';
import 'package:allied_ui/allied_ui.dart';
import 'package:flutter/widgets.dart';

/// How the phone signs in: a key file, or the account's password.
class SignInFields extends StatelessWidget {
  /// The fields of [form].
  const new({required this.form, super.key});

  /// The form.
  final AddComputerViewModel form;

  @override
  Widget build(BuildContext context) {
    final texts = HarnessLocalizations.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AlliedDensity.sectionGap,
      children: [
        Field(
          label: texts.signInWith,
          child: Tabs<bool>(
            label: texts.signInWith,
            variant: TabsVariant.segmented,
            value: form.byKey,
            tabs: [
              SegmentItem(value: true, label: texts.key),
              SegmentItem(value: false, label: texts.password),
            ],
            onValueChange: (byKey) => form.signInByKey(byKey: byKey),
          ),
        ),
        if (form.byKey) ...[
          Field(
            label: texts.privateKey,
            child: Button(
              variant: ButtonVariant.secondary,
              icon: const Icon(LucideIcons.keyRound),
              onPressed: form.pickKey,
              child: Text(form.key?.name ?? texts.chooseKey),
            ),
          ),
          if (form.needsPassphrase)
            Field(
              label: texts.passphrase,
              child: Input(
                label: texts.passphrase,
                obscured: true,
                autocorrect: false,
                onChanged: (text) => form.write(passphrase: text),
              ),
            ),
        ] else
          Field(
            label: texts.password,
            child: Input(
              label: texts.password,
              obscured: true,
              autocorrect: false,
              autofillHints: const [AutofillHints.password],
              onChanged: (text) => form.write(password: text),
            ),
          ),
      ],
    );
  }
}
