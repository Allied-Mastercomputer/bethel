// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'harness_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Vietnamese (`vi`).
class HarnessLocalizationsVi extends HarnessLocalizations {
  HarnessLocalizationsVi([String locale = 'vi']) : super(locale);

  @override
  String get addTitle => 'Kết nối với PC';

  @override
  String get addIntro =>
      'Điện thoại nối tới PC qua mạng nội bộ bằng SSH, không đi qua internet.';

  @override
  String get address => 'Địa chỉ PC';

  @override
  String get user => 'Tài khoản';

  @override
  String get signInWith => 'Đăng nhập bằng';

  @override
  String get key => 'Khóa';

  @override
  String get password => 'Mật khẩu';

  @override
  String get privateKey => 'Khóa riêng';

  @override
  String get chooseKey => 'Chọn file khóa';

  @override
  String get passphrase => 'Mật khẩu của khóa';

  @override
  String hostOnPc(String harness) {
    return '$harness trên PC';
  }

  @override
  String get startForMe => 'Khởi động giúp tôi';

  @override
  String get alreadyRunning => 'Đang chạy sẵn';

  @override
  String startHint(String command) {
    return 'Chạy $command qua SSH khi cần.';
  }

  @override
  String get connect => 'Thử và kết nối';

  @override
  String get connecting => 'Đang kết nối…';

  @override
  String get trustTitle => 'Tin PC này?';

  @override
  String trustDetail(String address) {
    return 'Điện thoại gặp $address lần đầu. Hãy so dấu vân tay này với dấu trên PC.';
  }

  @override
  String trustHow(String command) {
    return 'Trên PC: $command. Nếu không khớp thì đừng kết nối.';
  }

  @override
  String get trustConfirm => 'Tin và kết nối';

  @override
  String get cancel => 'Hủy';

  @override
  String get back => 'Quay lại';

  @override
  String reconnecting(String computer) {
    return 'Đang nối lại với $computer';
  }

  @override
  String tryNumber(int number) {
    return 'Lần $number';
  }

  @override
  String get unreachableBadge => 'Không thấy PC';

  @override
  String unreachableTitle(String computer) {
    return '$computer không trả lời';
  }

  @override
  String get unreachableDetail =>
      'PC có thể đang ngủ hoặc ở mạng khác. Điện thoại sẽ thử lại khi bạn quay lại.';

  @override
  String stoppedBadge(String harness) {
    return 'Thấy PC, $harness đang tắt';
  }

  @override
  String stoppedTitle(String harness) {
    return '$harness chưa chạy';
  }

  @override
  String stoppedDetail(String command) {
    return 'SSH vẫn nối được nhưng $command chưa chạy. Dữ liệu của bạn vẫn an toàn trên PC.';
  }

  @override
  String start(String harness) {
    return 'Khởi động $harness trên PC';
  }

  @override
  String get refusedBadge => 'Chưa đăng nhập';

  @override
  String get refusedTitle => 'PC không cho điện thoại vào';

  @override
  String get refusedDetail => 'Kiểm tra tài khoản, khóa hoặc mật khẩu.';

  @override
  String get keyBadge => 'Không đọc được khóa';

  @override
  String get keyTitle => 'Không mở được khóa này';

  @override
  String get keyDetail =>
      'Hãy chọn file khóa riêng, không phải file .pub, và kiểm tra mật khẩu của khóa.';

  @override
  String get changedBadge => 'Không kết nối';

  @override
  String changedTitle(String computer) {
    return '$computer đưa ra khóa khác';
  }

  @override
  String get changedDetail =>
      'PC đã được cài lại, hoặc một máy khác đang trả lời thay. Chỉ xóa rồi thêm lại khi bạn biết rõ lý do.';

  @override
  String missingBadge(String harness) {
    return 'Không tìm thấy $harness';
  }

  @override
  String missingTitle(String program) {
    return 'PC không có $program';
  }

  @override
  String missingDetail(String harness) {
    return 'Hãy cài $harness cho tài khoản này trên PC.';
  }

  @override
  String slowBadge(String harness) {
    return '$harness không khởi động được';
  }

  @override
  String slowTitle(String harness) {
    return '$harness khởi động quá lâu';
  }

  @override
  String get slowDetail => 'Hãy thử lại, hoặc khởi động trên PC để xem lý do.';

  @override
  String get retry => 'Thử lại';

  @override
  String get switchComputer => 'Đổi PC';
}
