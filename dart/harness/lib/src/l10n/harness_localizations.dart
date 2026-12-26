import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'harness_localizations_en.dart';
import 'harness_localizations_vi.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of HarnessLocalizations
/// returned by `HarnessLocalizations.of(context)`.
///
/// Applications need to include `HarnessLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/harness_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: HarnessLocalizations.localizationsDelegates,
///   supportedLocales: HarnessLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the HarnessLocalizations.supportedLocales
/// property.
abstract class HarnessLocalizations {
  HarnessLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static HarnessLocalizations of(BuildContext context) {
    return Localizations.of<HarnessLocalizations>(
      context,
      HarnessLocalizations,
    )!;
  }

  static const LocalizationsDelegate<HarnessLocalizations> delegate =
      _HarnessLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegates.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        ...GlobalMaterialLocalizations.delegates,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('vi'),
  ];

  /// No description provided for @addTitle.
  ///
  /// In en, this message translates to:
  /// **'Connect to your PC'**
  String get addTitle;

  /// No description provided for @addIntro.
  ///
  /// In en, this message translates to:
  /// **'The phone reaches your PC over your home network through SSH; nothing goes over the internet.'**
  String get addIntro;

  /// No description provided for @address.
  ///
  /// In en, this message translates to:
  /// **'PC address'**
  String get address;

  /// No description provided for @user.
  ///
  /// In en, this message translates to:
  /// **'User'**
  String get user;

  /// No description provided for @signInWith.
  ///
  /// In en, this message translates to:
  /// **'Sign in with'**
  String get signInWith;

  /// No description provided for @key.
  ///
  /// In en, this message translates to:
  /// **'Key'**
  String get key;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @privateKey.
  ///
  /// In en, this message translates to:
  /// **'Private key'**
  String get privateKey;

  /// No description provided for @chooseKey.
  ///
  /// In en, this message translates to:
  /// **'Choose the key file'**
  String get chooseKey;

  /// No description provided for @passphrase.
  ///
  /// In en, this message translates to:
  /// **'Passphrase of the key'**
  String get passphrase;

  /// No description provided for @hostOnPc.
  ///
  /// In en, this message translates to:
  /// **'{harness} on the PC'**
  String hostOnPc(String harness);

  /// No description provided for @startForMe.
  ///
  /// In en, this message translates to:
  /// **'Start it for me'**
  String get startForMe;

  /// No description provided for @alreadyRunning.
  ///
  /// In en, this message translates to:
  /// **'Already running'**
  String get alreadyRunning;

  /// No description provided for @startHint.
  ///
  /// In en, this message translates to:
  /// **'Runs {command} over SSH when needed.'**
  String startHint(String command);

  /// No description provided for @connect.
  ///
  /// In en, this message translates to:
  /// **'Test and connect'**
  String get connect;

  /// No description provided for @connecting.
  ///
  /// In en, this message translates to:
  /// **'Connecting…'**
  String get connecting;

  /// No description provided for @trustTitle.
  ///
  /// In en, this message translates to:
  /// **'Trust this PC?'**
  String get trustTitle;

  /// No description provided for @trustDetail.
  ///
  /// In en, this message translates to:
  /// **'The phone meets {address} for the first time. Check that this fingerprint is the one your PC shows.'**
  String trustDetail(String address);

  /// No description provided for @trustHow.
  ///
  /// In en, this message translates to:
  /// **'On the PC: {command}. If it does not match, do not connect.'**
  String trustHow(String command);

  /// No description provided for @trustConfirm.
  ///
  /// In en, this message translates to:
  /// **'Trust and connect'**
  String get trustConfirm;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @back.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get back;

  /// No description provided for @reconnecting.
  ///
  /// In en, this message translates to:
  /// **'Reconnecting to {computer}'**
  String reconnecting(String computer);

  /// No description provided for @tryNumber.
  ///
  /// In en, this message translates to:
  /// **'Try {number}'**
  String tryNumber(int number);

  /// No description provided for @unreachableBadge.
  ///
  /// In en, this message translates to:
  /// **'PC not reached'**
  String get unreachableBadge;

  /// No description provided for @unreachableTitle.
  ///
  /// In en, this message translates to:
  /// **'{computer} does not answer'**
  String unreachableTitle(String computer);

  /// No description provided for @unreachableDetail.
  ///
  /// In en, this message translates to:
  /// **'It may be asleep or on another network. The phone tries again when you come back.'**
  String get unreachableDetail;

  /// No description provided for @stoppedBadge.
  ///
  /// In en, this message translates to:
  /// **'PC reached, {harness} stopped'**
  String stoppedBadge(String harness);

  /// No description provided for @stoppedTitle.
  ///
  /// In en, this message translates to:
  /// **'{harness} is not running'**
  String stoppedTitle(String harness);

  /// No description provided for @stoppedDetail.
  ///
  /// In en, this message translates to:
  /// **'SSH works, but {command} is not running. Your work is safe on the PC.'**
  String stoppedDetail(String command);

  /// No description provided for @start.
  ///
  /// In en, this message translates to:
  /// **'Start {harness} on the PC'**
  String start(String harness);

  /// No description provided for @refusedBadge.
  ///
  /// In en, this message translates to:
  /// **'Not signed in'**
  String get refusedBadge;

  /// No description provided for @refusedTitle.
  ///
  /// In en, this message translates to:
  /// **'The PC did not let the phone in'**
  String get refusedTitle;

  /// No description provided for @refusedDetail.
  ///
  /// In en, this message translates to:
  /// **'Check the user, and the key or password.'**
  String get refusedDetail;

  /// No description provided for @keyBadge.
  ///
  /// In en, this message translates to:
  /// **'Key not read'**
  String get keyBadge;

  /// No description provided for @keyTitle.
  ///
  /// In en, this message translates to:
  /// **'This key cannot be opened'**
  String get keyTitle;

  /// No description provided for @keyDetail.
  ///
  /// In en, this message translates to:
  /// **'Choose the private key file, not the .pub one, and check its passphrase.'**
  String get keyDetail;

  /// No description provided for @changedBadge.
  ///
  /// In en, this message translates to:
  /// **'Not connected'**
  String get changedBadge;

  /// No description provided for @changedTitle.
  ///
  /// In en, this message translates to:
  /// **'{computer} shows another key'**
  String changedTitle(String computer);

  /// No description provided for @changedDetail.
  ///
  /// In en, this message translates to:
  /// **'It was set up anew, or another machine answers in its place. Remove it and add it again only when you know why.'**
  String get changedDetail;

  /// No description provided for @missingBadge.
  ///
  /// In en, this message translates to:
  /// **'{harness} not found'**
  String missingBadge(String harness);

  /// No description provided for @missingTitle.
  ///
  /// In en, this message translates to:
  /// **'The PC has no {program}'**
  String missingTitle(String program);

  /// No description provided for @missingDetail.
  ///
  /// In en, this message translates to:
  /// **'Install {harness} for this user on the PC.'**
  String missingDetail(String harness);

  /// No description provided for @slowBadge.
  ///
  /// In en, this message translates to:
  /// **'{harness} did not start'**
  String slowBadge(String harness);

  /// No description provided for @slowTitle.
  ///
  /// In en, this message translates to:
  /// **'{harness} did not come up in time'**
  String slowTitle(String harness);

  /// No description provided for @slowDetail.
  ///
  /// In en, this message translates to:
  /// **'Try again, or start it on the PC to see why.'**
  String get slowDetail;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get retry;

  /// No description provided for @switchComputer.
  ///
  /// In en, this message translates to:
  /// **'Switch PC'**
  String get switchComputer;

  /// No description provided for @chatsTitle.
  ///
  /// In en, this message translates to:
  /// **'Chats'**
  String get chatsTitle;

  /// No description provided for @newChat.
  ///
  /// In en, this message translates to:
  /// **'New chat'**
  String get newChat;

  /// No description provided for @searchChats.
  ///
  /// In en, this message translates to:
  /// **'Search chats'**
  String get searchChats;

  /// No description provided for @clear.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get clear;

  /// No description provided for @filters.
  ///
  /// In en, this message translates to:
  /// **'Filters'**
  String get filters;

  /// No description provided for @filterRunning.
  ///
  /// In en, this message translates to:
  /// **'Running'**
  String get filterRunning;

  /// No description provided for @filterWaiting.
  ///
  /// In en, this message translates to:
  /// **'Waiting'**
  String get filterWaiting;

  /// No description provided for @filterPinned.
  ///
  /// In en, this message translates to:
  /// **'Pinned'**
  String get filterPinned;

  /// No description provided for @waitingForYou.
  ///
  /// In en, this message translates to:
  /// **'Waiting for you'**
  String get waitingForYou;

  /// No description provided for @today.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get today;

  /// No description provided for @earlier.
  ///
  /// In en, this message translates to:
  /// **'Earlier'**
  String get earlier;

  /// No description provided for @chatNeedsApproval.
  ///
  /// In en, this message translates to:
  /// **'Needs your OK'**
  String get chatNeedsApproval;

  /// No description provided for @chatAsks.
  ///
  /// In en, this message translates to:
  /// **'Asks you something'**
  String get chatAsks;

  /// No description provided for @chatRuns.
  ///
  /// In en, this message translates to:
  /// **'Running'**
  String get chatRuns;

  /// No description provided for @chatAnswered.
  ///
  /// In en, this message translates to:
  /// **'New answer'**
  String get chatAnswered;

  /// No description provided for @pin.
  ///
  /// In en, this message translates to:
  /// **'Pin'**
  String get pin;

  /// No description provided for @unpin.
  ///
  /// In en, this message translates to:
  /// **'Unpin'**
  String get unpin;

  /// No description provided for @delete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get delete;

  /// No description provided for @deleteTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete this chat?'**
  String get deleteTitle;

  /// No description provided for @deleteDetail.
  ///
  /// In en, this message translates to:
  /// **'Everything said in it goes, on the PC too. This cannot be undone.'**
  String get deleteDetail;

  /// No description provided for @deleteKeep.
  ///
  /// In en, this message translates to:
  /// **'Keep it'**
  String get deleteKeep;

  /// No description provided for @noChats.
  ///
  /// In en, this message translates to:
  /// **'No chats yet'**
  String get noChats;

  /// No description provided for @noChatsHint.
  ///
  /// In en, this message translates to:
  /// **'Start one, and it shows here on every device.'**
  String get noChatsHint;

  /// No description provided for @noMatch.
  ///
  /// In en, this message translates to:
  /// **'No chat fits'**
  String get noMatch;

  /// No description provided for @noMatchHint.
  ///
  /// In en, this message translates to:
  /// **'Change the search or the filters.'**
  String get noMatchHint;

  /// No description provided for @chatsFailed.
  ///
  /// In en, this message translates to:
  /// **'The chats cannot be read'**
  String get chatsFailed;

  /// No description provided for @chatsFailedHint.
  ///
  /// In en, this message translates to:
  /// **'Check the connection to the PC.'**
  String get chatsFailedHint;

  /// No description provided for @actionFailed.
  ///
  /// In en, this message translates to:
  /// **'That did not work. Try again.'**
  String get actionFailed;

  /// No description provided for @showMore.
  ///
  /// In en, this message translates to:
  /// **'Show more'**
  String get showMore;

  /// No description provided for @loading.
  ///
  /// In en, this message translates to:
  /// **'Loading'**
  String get loading;

  /// No description provided for @justNow.
  ///
  /// In en, this message translates to:
  /// **'just now'**
  String get justNow;

  /// No description provided for @minutesAgo.
  ///
  /// In en, this message translates to:
  /// **'{number} min ago'**
  String minutesAgo(int number);

  /// No description provided for @hoursAgo.
  ///
  /// In en, this message translates to:
  /// **'{number} h ago'**
  String hoursAgo(int number);

  /// No description provided for @close.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get close;

  /// No description provided for @chatDetails.
  ///
  /// In en, this message translates to:
  /// **'Chat details'**
  String get chatDetails;

  /// No description provided for @send.
  ///
  /// In en, this message translates to:
  /// **'Send'**
  String get send;

  /// No description provided for @stop.
  ///
  /// In en, this message translates to:
  /// **'Stop'**
  String get stop;

  /// No description provided for @toEnd.
  ///
  /// In en, this message translates to:
  /// **'Go to the end'**
  String get toEnd;

  /// No description provided for @copy.
  ///
  /// In en, this message translates to:
  /// **'Copy'**
  String get copy;

  /// No description provided for @copied.
  ///
  /// In en, this message translates to:
  /// **'Copied'**
  String get copied;

  /// No description provided for @working.
  ///
  /// In en, this message translates to:
  /// **'It works'**
  String get working;

  /// No description provided for @thinking.
  ///
  /// In en, this message translates to:
  /// **'Thinking'**
  String get thinking;

  /// No description provided for @thought.
  ///
  /// In en, this message translates to:
  /// **'Its thinking'**
  String get thought;

  /// No description provided for @toolInput.
  ///
  /// In en, this message translates to:
  /// **'Asked for'**
  String get toolInput;

  /// No description provided for @toolOutput.
  ///
  /// In en, this message translates to:
  /// **'While it ran'**
  String get toolOutput;

  /// No description provided for @toolResult.
  ///
  /// In en, this message translates to:
  /// **'Result'**
  String get toolResult;

  /// No description provided for @filesChanged.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 file changed} other{{count} files changed}}'**
  String filesChanged(int count);

  /// No description provided for @linesUnchanged.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 line unchanged} other{{count} lines unchanged}}'**
  String linesUnchanged(int count);

  /// No description provided for @lineAdded.
  ///
  /// In en, this message translates to:
  /// **'Added'**
  String get lineAdded;

  /// No description provided for @lineRemoved.
  ///
  /// In en, this message translates to:
  /// **'Removed'**
  String get lineRemoved;

  /// No description provided for @turnFailed.
  ///
  /// In en, this message translates to:
  /// **'The answer could not be finished'**
  String get turnFailed;

  /// No description provided for @turnStopped.
  ///
  /// In en, this message translates to:
  /// **'Stopped.'**
  String get turnStopped;

  /// No description provided for @notSent.
  ///
  /// In en, this message translates to:
  /// **'Not sent.'**
  String get notSent;

  /// No description provided for @sendAgain.
  ///
  /// In en, this message translates to:
  /// **'Send again'**
  String get sendAgain;

  /// No description provided for @discard.
  ///
  /// In en, this message translates to:
  /// **'Discard'**
  String get discard;

  /// No description provided for @approvalTitle.
  ///
  /// In en, this message translates to:
  /// **'May it run {name}?'**
  String approvalTitle(String name);

  /// No description provided for @allowOnce.
  ///
  /// In en, this message translates to:
  /// **'Allow once'**
  String get allowOnce;

  /// No description provided for @allowAlways.
  ///
  /// In en, this message translates to:
  /// **'Allow for this chat'**
  String get allowAlways;

  /// No description provided for @decline.
  ///
  /// In en, this message translates to:
  /// **'Decline'**
  String get decline;

  /// No description provided for @youAllowed.
  ///
  /// In en, this message translates to:
  /// **'You allowed {name}.'**
  String youAllowed(String name);

  /// No description provided for @youDeclined.
  ///
  /// In en, this message translates to:
  /// **'You declined {name}.'**
  String youDeclined(String name);

  /// No description provided for @questionTitle.
  ///
  /// In en, this message translates to:
  /// **'A question'**
  String get questionTitle;

  /// No description provided for @answers.
  ///
  /// In en, this message translates to:
  /// **'Answers'**
  String get answers;

  /// No description provided for @ownAnswer.
  ///
  /// In en, this message translates to:
  /// **'Your own answer'**
  String get ownAnswer;

  /// No description provided for @ownAnswerHint.
  ///
  /// In en, this message translates to:
  /// **'Or in your own words'**
  String get ownAnswerHint;

  /// No description provided for @answerAction.
  ///
  /// In en, this message translates to:
  /// **'Answer'**
  String get answerAction;

  /// No description provided for @later.
  ///
  /// In en, this message translates to:
  /// **'Later'**
  String get later;

  /// No description provided for @requestsWait.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 request waits for you} other{{count} requests wait for you}}'**
  String requestsWait(int count);

  /// No description provided for @sendHow.
  ///
  /// In en, this message translates to:
  /// **'Send it how?'**
  String get sendHow;

  /// No description provided for @steer.
  ///
  /// In en, this message translates to:
  /// **'Steer'**
  String get steer;

  /// No description provided for @steerHint.
  ///
  /// In en, this message translates to:
  /// **'It reads this at its next step'**
  String get steerHint;

  /// No description provided for @interrupt.
  ///
  /// In en, this message translates to:
  /// **'Interrupt and send'**
  String get interrupt;

  /// No description provided for @interruptHint.
  ///
  /// In en, this message translates to:
  /// **'Stops the turn, handles this first'**
  String get interruptHint;

  /// No description provided for @queue.
  ///
  /// In en, this message translates to:
  /// **'Queue'**
  String get queue;

  /// No description provided for @queueHint.
  ///
  /// In en, this message translates to:
  /// **'Sends after this turn'**
  String get queueHint;

  /// No description provided for @queueTitle.
  ///
  /// In en, this message translates to:
  /// **'Sent after this turn'**
  String get queueTitle;

  /// No description provided for @queuedPrompt.
  ///
  /// In en, this message translates to:
  /// **'A prompt that waits'**
  String get queuedPrompt;

  /// No description provided for @sendNow.
  ///
  /// In en, this message translates to:
  /// **'Send now'**
  String get sendNow;

  /// No description provided for @edit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get edit;

  /// No description provided for @earlierInQueue.
  ///
  /// In en, this message translates to:
  /// **'Earlier'**
  String get earlierInQueue;

  /// No description provided for @laterInQueue.
  ///
  /// In en, this message translates to:
  /// **'Later'**
  String get laterInQueue;

  /// No description provided for @remove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get remove;

  /// No description provided for @save.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get save;

  /// No description provided for @chatLost.
  ///
  /// In en, this message translates to:
  /// **'This chat cannot be shown'**
  String get chatLost;

  /// No description provided for @chatLostHint.
  ///
  /// In en, this message translates to:
  /// **'It may have been deleted on another device.'**
  String get chatLostHint;

  /// No description provided for @model.
  ///
  /// In en, this message translates to:
  /// **'Model'**
  String get model;

  /// No description provided for @effort.
  ///
  /// In en, this message translates to:
  /// **'Thinking'**
  String get effort;

  /// No description provided for @mode.
  ///
  /// In en, this message translates to:
  /// **'Mode'**
  String get mode;

  /// No description provided for @byDefault.
  ///
  /// In en, this message translates to:
  /// **'Default'**
  String get byDefault;

  /// No description provided for @effortLow.
  ///
  /// In en, this message translates to:
  /// **'Low'**
  String get effortLow;

  /// No description provided for @effortMedium.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get effortMedium;

  /// No description provided for @effortHigh.
  ///
  /// In en, this message translates to:
  /// **'High'**
  String get effortHigh;

  /// No description provided for @modeAsk.
  ///
  /// In en, this message translates to:
  /// **'Ask first'**
  String get modeAsk;

  /// No description provided for @modeAskHint.
  ///
  /// In en, this message translates to:
  /// **'Asks before every change'**
  String get modeAskHint;

  /// No description provided for @modePlan.
  ///
  /// In en, this message translates to:
  /// **'Plan first'**
  String get modePlan;

  /// No description provided for @modePlanHint.
  ///
  /// In en, this message translates to:
  /// **'Only proposes'**
  String get modePlanHint;

  /// No description provided for @modeAuto.
  ///
  /// In en, this message translates to:
  /// **'On its own'**
  String get modeAuto;

  /// No description provided for @modeAutoHint.
  ///
  /// In en, this message translates to:
  /// **'Changes what the rules allow'**
  String get modeAutoHint;

  /// No description provided for @context.
  ///
  /// In en, this message translates to:
  /// **'Context'**
  String get context;

  /// No description provided for @contextOf.
  ///
  /// In en, this message translates to:
  /// **'{percent} of {limit}'**
  String contextOf(String percent, String limit);

  /// No description provided for @spent.
  ///
  /// In en, this message translates to:
  /// **'Spent'**
  String get spent;

  /// No description provided for @turns.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 turn} other{{count} turns}}'**
  String turns(int count);

  /// No description provided for @tokensUsed.
  ///
  /// In en, this message translates to:
  /// **'{amount} tokens'**
  String tokensUsed(String amount);

  /// No description provided for @fork.
  ///
  /// In en, this message translates to:
  /// **'Fork from here'**
  String get fork;

  /// No description provided for @forkTitle.
  ///
  /// In en, this message translates to:
  /// **'Fork this chat'**
  String get forkTitle;

  /// No description provided for @forkInitial.
  ///
  /// In en, this message translates to:
  /// **'{title} (fork)'**
  String forkInitial(String title);

  /// No description provided for @rename.
  ///
  /// In en, this message translates to:
  /// **'Rename'**
  String get rename;

  /// No description provided for @chatName.
  ///
  /// In en, this message translates to:
  /// **'Name'**
  String get chatName;

  /// No description provided for @newChatHint.
  ///
  /// In en, this message translates to:
  /// **'The chat is kept once you send something.'**
  String get newChatHint;

  /// No description provided for @beginWith.
  ///
  /// In en, this message translates to:
  /// **'Begin with'**
  String get beginWith;

  /// No description provided for @about.
  ///
  /// In en, this message translates to:
  /// **'About'**
  String get about;

  /// No description provided for @skip.
  ///
  /// In en, this message translates to:
  /// **'Skip'**
  String get skip;

  /// No description provided for @youSkipped.
  ///
  /// In en, this message translates to:
  /// **'You skipped this question.'**
  String get youSkipped;

  /// No description provided for @linkNotOpened.
  ///
  /// In en, this message translates to:
  /// **'This link does not open on the phone.'**
  String get linkNotOpened;

  /// No description provided for @filterForked.
  ///
  /// In en, this message translates to:
  /// **'Forks'**
  String get filterForked;

  /// No description provided for @filterArchived.
  ///
  /// In en, this message translates to:
  /// **'Archived'**
  String get filterArchived;

  /// No description provided for @archive.
  ///
  /// In en, this message translates to:
  /// **'Archive'**
  String get archive;

  /// No description provided for @unarchive.
  ///
  /// In en, this message translates to:
  /// **'Take back'**
  String get unarchive;

  /// No description provided for @chatArchived.
  ///
  /// In en, this message translates to:
  /// **'Chat archived'**
  String get chatArchived;

  /// No description provided for @undo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get undo;

  /// No description provided for @noArchived.
  ///
  /// In en, this message translates to:
  /// **'No archived chats'**
  String get noArchived;

  /// No description provided for @runsWith.
  ///
  /// In en, this message translates to:
  /// **'Runs with'**
  String get runsWith;

  /// No description provided for @compacted.
  ///
  /// In en, this message translates to:
  /// **'Earlier messages shortened'**
  String get compacted;

  /// No description provided for @compactions.
  ///
  /// In en, this message translates to:
  /// **'Times shortened'**
  String get compactions;

  /// No description provided for @archivedNote.
  ///
  /// In en, this message translates to:
  /// **'An archived chat keeps everything. Writing in it brings it back.'**
  String get archivedNote;

  /// No description provided for @compactedFull.
  ///
  /// In en, this message translates to:
  /// **'The chat had grown too long for the model.'**
  String get compactedFull;

  /// No description provided for @compactedFrom.
  ///
  /// In en, this message translates to:
  /// **'From here on it works from this summary; you can still read everything above.'**
  String get compactedFrom;
}

class _HarnessLocalizationsDelegate
    extends LocalizationsDelegate<HarnessLocalizations> {
  const _HarnessLocalizationsDelegate();

  @override
  Future<HarnessLocalizations> load(Locale locale) {
    return SynchronousFuture<HarnessLocalizations>(
      lookupHarnessLocalizations(locale),
    );
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'vi'].contains(locale.languageCode);

  @override
  bool shouldReload(_HarnessLocalizationsDelegate old) => false;
}

HarnessLocalizations lookupHarnessLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return HarnessLocalizationsEn();
    case 'vi':
      return HarnessLocalizationsVi();
  }

  throw FlutterError(
    'HarnessLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
