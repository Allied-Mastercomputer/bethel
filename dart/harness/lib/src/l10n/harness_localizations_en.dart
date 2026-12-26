// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'harness_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class HarnessLocalizationsEn extends HarnessLocalizations {
  HarnessLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get addTitle => 'Connect to your PC';

  @override
  String get addIntro =>
      'The phone reaches your PC over your home network through SSH; nothing goes over the internet.';

  @override
  String get address => 'PC address';

  @override
  String get user => 'User';

  @override
  String get signInWith => 'Sign in with';

  @override
  String get key => 'Key';

  @override
  String get password => 'Password';

  @override
  String get privateKey => 'Private key';

  @override
  String get chooseKey => 'Choose the key file';

  @override
  String get passphrase => 'Passphrase of the key';

  @override
  String hostOnPc(String harness) {
    return '$harness on the PC';
  }

  @override
  String get startForMe => 'Start it for me';

  @override
  String get alreadyRunning => 'Already running';

  @override
  String startHint(String command) {
    return 'Runs $command over SSH when needed.';
  }

  @override
  String get connect => 'Test and connect';

  @override
  String get connecting => 'Connecting…';

  @override
  String get trustTitle => 'Trust this PC?';

  @override
  String trustDetail(String address) {
    return 'The phone meets $address for the first time. Check that this fingerprint is the one your PC shows.';
  }

  @override
  String trustHow(String command) {
    return 'On the PC: $command. If it does not match, do not connect.';
  }

  @override
  String get trustConfirm => 'Trust and connect';

  @override
  String get cancel => 'Cancel';

  @override
  String get back => 'Back';

  @override
  String reconnecting(String computer) {
    return 'Reconnecting to $computer';
  }

  @override
  String tryNumber(int number) {
    return 'Try $number';
  }

  @override
  String get unreachableBadge => 'PC not reached';

  @override
  String unreachableTitle(String computer) {
    return '$computer does not answer';
  }

  @override
  String get unreachableDetail =>
      'It may be asleep or on another network. The phone tries again when you come back.';

  @override
  String stoppedBadge(String harness) {
    return 'PC reached, $harness stopped';
  }

  @override
  String stoppedTitle(String harness) {
    return '$harness is not running';
  }

  @override
  String stoppedDetail(String command) {
    return 'SSH works, but $command is not running. Your work is safe on the PC.';
  }

  @override
  String start(String harness) {
    return 'Start $harness on the PC';
  }

  @override
  String get refusedBadge => 'Not signed in';

  @override
  String get refusedTitle => 'The PC did not let the phone in';

  @override
  String get refusedDetail => 'Check the user, and the key or password.';

  @override
  String get keyBadge => 'Key not read';

  @override
  String get keyTitle => 'This key cannot be opened';

  @override
  String get keyDetail =>
      'Choose the private key file, not the .pub one, and check its passphrase.';

  @override
  String get changedBadge => 'Not connected';

  @override
  String changedTitle(String computer) {
    return '$computer shows another key';
  }

  @override
  String get changedDetail =>
      'It was set up anew, or another machine answers in its place. Remove it and add it again only when you know why.';

  @override
  String missingBadge(String harness) {
    return '$harness not found';
  }

  @override
  String missingTitle(String program) {
    return 'The PC has no $program';
  }

  @override
  String missingDetail(String harness) {
    return 'Install $harness for this user on the PC.';
  }

  @override
  String slowBadge(String harness) {
    return '$harness did not start';
  }

  @override
  String slowTitle(String harness) {
    return '$harness did not come up in time';
  }

  @override
  String get slowDetail => 'Try again, or start it on the PC to see why.';

  @override
  String get retry => 'Try again';

  @override
  String get switchComputer => 'Switch PC';

  @override
  String get chatsTitle => 'Chats';

  @override
  String get newChat => 'New chat';

  @override
  String get searchChats => 'Search chats';

  @override
  String get clear => 'Clear';

  @override
  String get filters => 'Filters';

  @override
  String get filterRunning => 'Running';

  @override
  String get filterWaiting => 'Waiting';

  @override
  String get filterPinned => 'Pinned';

  @override
  String get waitingForYou => 'Waiting for you';

  @override
  String get today => 'Today';

  @override
  String get earlier => 'Earlier';

  @override
  String get chatNeedsApproval => 'Needs your OK';

  @override
  String get chatAsks => 'Asks you something';

  @override
  String get chatRuns => 'Running';

  @override
  String get chatAnswered => 'New answer';

  @override
  String get pin => 'Pin';

  @override
  String get unpin => 'Unpin';

  @override
  String get delete => 'Delete';

  @override
  String get deleteTitle => 'Delete this chat?';

  @override
  String get deleteDetail =>
      'Everything said in it goes, on the PC too. This cannot be undone.';

  @override
  String get deleteKeep => 'Keep it';

  @override
  String get noChats => 'No chats yet';

  @override
  String get noChatsHint => 'Start one, and it shows here on every device.';

  @override
  String get noMatch => 'No chat fits';

  @override
  String get noMatchHint => 'Change the search or the filters.';

  @override
  String get chatsFailed => 'The chats cannot be read';

  @override
  String get chatsFailedHint => 'Check the connection to the PC.';

  @override
  String get actionFailed => 'That did not work. Try again.';

  @override
  String get showMore => 'Show more';

  @override
  String get loading => 'Loading';

  @override
  String get justNow => 'just now';

  @override
  String minutesAgo(int number) {
    return '$number min ago';
  }

  @override
  String hoursAgo(int number) {
    return '$number h ago';
  }
}
