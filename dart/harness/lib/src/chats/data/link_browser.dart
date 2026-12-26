import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

const _schemes = {'http', 'https', 'mailto'};

/// Opens [address] in the phone's browser or mail app. False when it is no
/// address of those, such as a file on the computer, or nothing opens it.
Future<bool> openInBrowser(String address) async {
  final uri = Uri.tryParse(address);
  if (uri == null || !_schemes.contains(uri.scheme)) return false;
  try {
    return await launchUrl(uri, mode: LaunchMode.externalApplication);
  } on PlatformException {
    return false;
  }
}
