import 'package:allied_harness/src/chats/data/link_browser.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:url_launcher_platform_interface/link.dart';
import 'package:url_launcher_platform_interface/url_launcher_platform_interface.dart';

class _Phone extends UrlLauncherPlatform {
  final opened = <String>[];
  bool broken = false;

  @override
  LinkDelegate? get linkDelegate => null;

  @override
  Future<bool> launchUrl(String url, LaunchOptions options) async {
    if (broken) throw PlatformException(code: 'ACTIVITY_NOT_FOUND');
    opened.add(url);
    return options.mode == PreferredLaunchMode.externalApplication;
  }
}

void main() {
  late _Phone phone;

  setUp(() => UrlLauncherPlatform.instance = phone = _Phone());

  test('web and mail addresses leave the app', () async {
    expect(await openInBrowser('https://example.com/a?b=c'), isTrue);
    expect(await openInBrowser('mailto:someone@example.com'), isTrue);
    expect(phone.opened, hasLength(2));
  });

  test('nothing else is handed to the phone', () async {
    for (final address in ['notes/a.md', 'file:///etc/hosts', 'tel:1', '::']) {
      expect(await openInBrowser(address), isFalse, reason: address);
    }
    expect(phone.opened, isEmpty);
  });

  test('a phone with no browser is no crash', () async {
    phone.broken = true;
    expect(await openInBrowser('https://example.com'), isFalse);
  });
}
