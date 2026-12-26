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

  @override
  String get close => 'Close';

  @override
  String get chatDetails => 'Chat details';

  @override
  String get send => 'Send';

  @override
  String get stop => 'Stop';

  @override
  String get toEnd => 'Go to the end';

  @override
  String get copy => 'Copy';

  @override
  String get copied => 'Copied';

  @override
  String get working => 'It works';

  @override
  String get thinking => 'Thinking';

  @override
  String get thought => 'Its thinking';

  @override
  String get toolInput => 'Asked for';

  @override
  String get toolOutput => 'While it ran';

  @override
  String get toolResult => 'Result';

  @override
  String filesChanged(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count files changed',
      one: '1 file changed',
    );
    return '$_temp0';
  }

  @override
  String linesUnchanged(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count lines unchanged',
      one: '1 line unchanged',
    );
    return '$_temp0';
  }

  @override
  String get lineAdded => 'Added';

  @override
  String get lineRemoved => 'Removed';

  @override
  String get turnFailed => 'The answer could not be finished';

  @override
  String get turnStopped => 'Stopped.';

  @override
  String get notSent => 'Not sent.';

  @override
  String get sendAgain => 'Send again';

  @override
  String get discard => 'Discard';

  @override
  String approvalTitle(String name) {
    return 'May it run $name?';
  }

  @override
  String get allowOnce => 'Allow once';

  @override
  String get allowAlways => 'Allow for this chat';

  @override
  String get decline => 'Decline';

  @override
  String youAllowed(String name) {
    return 'You allowed $name.';
  }

  @override
  String youDeclined(String name) {
    return 'You declined $name.';
  }

  @override
  String get questionTitle => 'A question';

  @override
  String get answers => 'Answers';

  @override
  String get ownAnswer => 'Your own answer';

  @override
  String get ownAnswerHint => 'Or in your own words';

  @override
  String get answerAction => 'Answer';

  @override
  String get later => 'Later';

  @override
  String requestsWait(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count requests wait for you',
      one: '1 request waits for you',
    );
    return '$_temp0';
  }

  @override
  String get sendHow => 'Send it how?';

  @override
  String get steer => 'Steer';

  @override
  String get steerHint => 'It reads this at its next step';

  @override
  String get interrupt => 'Interrupt and send';

  @override
  String get interruptHint => 'Stops the turn, handles this first';

  @override
  String get queue => 'Queue';

  @override
  String get queueHint => 'Sends after this turn';

  @override
  String get queueTitle => 'Sent after this turn';

  @override
  String get queuedPrompt => 'A prompt that waits';

  @override
  String get sendNow => 'Send now';

  @override
  String get edit => 'Edit';

  @override
  String get earlierInQueue => 'Earlier';

  @override
  String get laterInQueue => 'Later';

  @override
  String get remove => 'Remove';

  @override
  String get save => 'Save';

  @override
  String get chatLost => 'This chat cannot be shown';

  @override
  String get chatLostHint => 'It may have been deleted on another device.';

  @override
  String get model => 'Model';

  @override
  String get effort => 'Thinking';

  @override
  String get mode => 'Mode';

  @override
  String get byDefault => 'Default';

  @override
  String get effortLow => 'Low';

  @override
  String get effortMedium => 'Medium';

  @override
  String get effortHigh => 'High';

  @override
  String get modeAsk => 'Ask first';

  @override
  String get modeAskHint => 'Asks before every change';

  @override
  String get modePlan => 'Plan first';

  @override
  String get modePlanHint => 'Only proposes';

  @override
  String get modeAuto => 'On its own';

  @override
  String get modeAutoHint => 'Changes what the rules allow';

  @override
  String get context => 'Context';

  @override
  String contextOf(String percent, String limit) {
    return '$percent of $limit';
  }

  @override
  String get spent => 'Spent';

  @override
  String turns(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count turns',
      one: '1 turn',
    );
    return '$_temp0';
  }

  @override
  String tokensUsed(String amount) {
    return '$amount tokens';
  }

  @override
  String get fork => 'Fork from here';

  @override
  String get forkTitle => 'Fork this chat';

  @override
  String forkInitial(String title) {
    return '$title (fork)';
  }

  @override
  String get rename => 'Rename';

  @override
  String get chatName => 'Name';

  @override
  String get newChatHint => 'The chat is kept once you send something.';

  @override
  String get beginWith => 'Begin with';

  @override
  String get about => 'About';

  @override
  String get skip => 'Skip';

  @override
  String get youSkipped => 'You skipped this question.';

  @override
  String get linkNotOpened => 'This link does not open on the phone.';

  @override
  String get filterForked => 'Forks';

  @override
  String get filterArchived => 'Archived';

  @override
  String get archive => 'Archive';

  @override
  String get unarchive => 'Take back';

  @override
  String get chatArchived => 'Chat archived';

  @override
  String get undo => 'Undo';

  @override
  String get noArchived => 'No archived chats';

  @override
  String get runsWith => 'Runs with';

  @override
  String get compacted => 'Earlier messages shortened';

  @override
  String get compactions => 'Times shortened';

  @override
  String get archivedNote =>
      'An archived chat keeps everything. Writing in it brings it back.';

  @override
  String get compactedFull => 'The chat had grown too long for the model.';

  @override
  String get compactedFrom =>
      'From here on it works from this summary; you can still read everything above.';
}
