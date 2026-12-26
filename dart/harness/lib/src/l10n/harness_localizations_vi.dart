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

  @override
  String get chatsTitle => 'Trò chuyện';

  @override
  String get newChat => 'Cuộc mới';

  @override
  String get searchChats => 'Tìm cuộc trò chuyện';

  @override
  String get clear => 'Xóa chữ';

  @override
  String get filters => 'Bộ lọc';

  @override
  String get filterRunning => 'Đang chạy';

  @override
  String get filterWaiting => 'Đang chờ';

  @override
  String get filterPinned => 'Đã ghim';

  @override
  String get waitingForYou => 'Đang chờ bạn';

  @override
  String get today => 'Hôm nay';

  @override
  String get earlier => 'Trước đó';

  @override
  String get chatNeedsApproval => 'Cần bạn đồng ý';

  @override
  String get chatAsks => 'Có câu hỏi cho bạn';

  @override
  String get chatRuns => 'Đang chạy';

  @override
  String get chatAnswered => 'Có trả lời mới';

  @override
  String get pin => 'Ghim';

  @override
  String get unpin => 'Bỏ ghim';

  @override
  String get delete => 'Xóa';

  @override
  String get deleteTitle => 'Xóa cuộc trò chuyện này?';

  @override
  String get deleteDetail =>
      'Mọi nội dung trong đó sẽ mất, cả trên PC. Không lấy lại được.';

  @override
  String get deleteKeep => 'Giữ lại';

  @override
  String get noChats => 'Chưa có cuộc trò chuyện nào';

  @override
  String get noChatsHint =>
      'Bắt đầu một cuộc, nó sẽ hiện ở đây trên mọi thiết bị.';

  @override
  String get noMatch => 'Không có cuộc nào phù hợp';

  @override
  String get noMatchHint => 'Hãy đổi từ tìm kiếm hoặc bộ lọc.';

  @override
  String get chatsFailed => 'Không đọc được danh sách trò chuyện';

  @override
  String get chatsFailedHint => 'Hãy kiểm tra kết nối với PC.';

  @override
  String get actionFailed => 'Chưa làm được. Hãy thử lại.';

  @override
  String get showMore => 'Xem thêm';

  @override
  String get loading => 'Đang tải';

  @override
  String get justNow => 'vừa xong';

  @override
  String minutesAgo(int number) {
    return '$number phút trước';
  }

  @override
  String hoursAgo(int number) {
    return '$number giờ trước';
  }

  @override
  String get close => 'Đóng';

  @override
  String get chatDetails => 'Chi tiết cuộc trò chuyện';

  @override
  String get send => 'Gửi';

  @override
  String get stop => 'Dừng';

  @override
  String get toEnd => 'Xuống cuối';

  @override
  String get copy => 'Chép';

  @override
  String get copied => 'Đã chép';

  @override
  String get working => 'Đang làm việc';

  @override
  String get thinking => 'Đang suy nghĩ';

  @override
  String get thought => 'Suy nghĩ của nó';

  @override
  String get toolInput => 'Yêu cầu';

  @override
  String get toolOutput => 'Trong lúc chạy';

  @override
  String get toolResult => 'Kết quả';

  @override
  String filesChanged(int count) {
    return '$count tệp đã đổi';
  }

  @override
  String linesUnchanged(int count) {
    return '$count dòng không đổi';
  }

  @override
  String get lineAdded => 'Thêm';

  @override
  String get lineRemoved => 'Bớt';

  @override
  String get turnFailed => 'Chưa trả lời xong được';

  @override
  String get turnStopped => 'Đã dừng.';

  @override
  String get notSent => 'Chưa gửi được.';

  @override
  String get sendAgain => 'Gửi lại';

  @override
  String get discard => 'Bỏ';

  @override
  String approvalTitle(String name) {
    return 'Cho phép chạy $name?';
  }

  @override
  String get allowOnce => 'Cho phép lần này';

  @override
  String get allowAlways => 'Cho phép trong cuộc này';

  @override
  String get decline => 'Từ chối';

  @override
  String youAllowed(String name) {
    return 'Bạn đã cho phép $name.';
  }

  @override
  String youDeclined(String name) {
    return 'Bạn đã từ chối $name.';
  }

  @override
  String get questionTitle => 'Một câu hỏi';

  @override
  String get answers => 'Các câu trả lời';

  @override
  String get ownAnswer => 'Câu trả lời của bạn';

  @override
  String get ownAnswerHint => 'Hoặc viết theo ý bạn';

  @override
  String get answerAction => 'Trả lời';

  @override
  String get later => 'Để sau';

  @override
  String requestsWait(int count) {
    return '$count yêu cầu đang chờ bạn';
  }

  @override
  String get sendHow => 'Gửi theo cách nào?';

  @override
  String get steer => 'Chen vào';

  @override
  String get steerHint => 'Nó đọc tin này ở bước kế tiếp';

  @override
  String get interrupt => 'Ngắt rồi gửi';

  @override
  String get interruptHint => 'Dừng lượt đang chạy, làm việc này trước';

  @override
  String get queue => 'Xếp hàng';

  @override
  String get queueHint => 'Gửi sau lượt này';

  @override
  String get queueTitle => 'Gửi sau lượt này';

  @override
  String get queuedPrompt => 'Một tin đang chờ';

  @override
  String get sendNow => 'Gửi ngay';

  @override
  String get edit => 'Sửa';

  @override
  String get earlierInQueue => 'Đưa lên trước';

  @override
  String get laterInQueue => 'Đưa ra sau';

  @override
  String get remove => 'Bỏ';

  @override
  String get save => 'Lưu';

  @override
  String get chatLost => 'Không mở được cuộc trò chuyện này';

  @override
  String get chatLostHint => 'Có thể nó đã bị xóa trên thiết bị khác.';

  @override
  String get model => 'Mô hình';

  @override
  String get effort => 'Mức suy nghĩ';

  @override
  String get mode => 'Chế độ';

  @override
  String get byDefault => 'Mặc định';

  @override
  String get effortLow => 'Thấp';

  @override
  String get effortMedium => 'Vừa';

  @override
  String get effortHigh => 'Cao';

  @override
  String get modeAsk => 'Hỏi trước';

  @override
  String get modeAskHint => 'Hỏi trước mỗi thay đổi';

  @override
  String get modePlan => 'Lên kế hoạch trước';

  @override
  String get modePlanHint => 'Chỉ đề xuất';

  @override
  String get modeAuto => 'Tự làm';

  @override
  String get modeAutoHint => 'Tự thay đổi trong phạm vi được phép';

  @override
  String get context => 'Ngữ cảnh';

  @override
  String contextOf(String percent, String limit) {
    return '$percent của $limit';
  }

  @override
  String get spent => 'Đã dùng';

  @override
  String turns(int count) {
    return '$count lượt';
  }

  @override
  String tokensUsed(String amount) {
    return '$amount token';
  }

  @override
  String get fork => 'Tách nhánh từ đây';

  @override
  String get forkTitle => 'Tách cuộc trò chuyện này';

  @override
  String forkInitial(String title) {
    return '$title (nhánh)';
  }

  @override
  String get rename => 'Đổi tên';

  @override
  String get chatName => 'Tên';

  @override
  String get newChatHint =>
      'Cuộc trò chuyện được lưu khi bạn gửi tin đầu tiên.';

  @override
  String get beginWith => 'Bắt đầu với';

  @override
  String get about => 'Về';

  @override
  String get skip => 'Bỏ qua';

  @override
  String get youSkipped => 'Bạn đã bỏ qua câu hỏi này.';

  @override
  String get linkNotOpened => 'Liên kết này không mở được trên điện thoại.';

  @override
  String get filterForked => 'Nhánh';

  @override
  String get filterArchived => 'Đã lưu trữ';

  @override
  String get archive => 'Lưu trữ';

  @override
  String get unarchive => 'Lấy lại';

  @override
  String get chatArchived => 'Đã lưu trữ cuộc trò chuyện';

  @override
  String get undo => 'Hoàn tác';

  @override
  String get noArchived => 'Chưa lưu trữ cuộc nào';

  @override
  String get runsWith => 'Chạy bằng';

  @override
  String get compacted => 'Tin nhắn trước đã được rút gọn';

  @override
  String get compactions => 'Số lần rút gọn';

  @override
  String get archivedNote =>
      'Cuộc trò chuyện đã lưu trữ giữ nguyên mọi thứ. Viết tiếp vào đó thì nó trở lại danh sách.';

  @override
  String get compactedFull => 'Cuộc trò chuyện đã dài quá sức của mô hình.';

  @override
  String get compactedFrom =>
      'Từ đây nó làm việc theo bản tóm tắt này; bạn vẫn đọc được mọi thứ ở trên.';
}
