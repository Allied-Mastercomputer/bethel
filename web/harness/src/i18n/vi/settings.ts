import type { settings as en } from "../en/settings";

/** The Vietnamese messages of the settings: their sidebar, the appearance and the shortcuts. */
export const settings = {
  "settings.title": "Cài đặt",
  "settings.app": "Ứng dụng",
  "settings.app.description": "Dùng chung cho mọi không gian làm việc trên máy này.",
  "settings.back": "Quay lại",
  "settings.backTo": "Quay lại {name}",
  "settings.appearance": "Giao diện",
  "settings.appearance.description": "Bộ màu dùng cho mọi màn hình; mật độ quyết định một màn chứa được bao nhiêu.",
  "settings.mode.description": "Theo hệ thống là theo thiết bị này.",
  "settings.density.description": "Gọn thu hẹp các dòng, nút và khoảng cách.",
  "settings.prose.size": "Cỡ chữ",
  "settings.prose.description": "Chỉ áp dụng cho văn bản dài; phần còn lại giữ nguyên cỡ.",
  "settings.prose.normal": "Vừa",
  "settings.prose.large": "Lớn",
  "settings.prose.larger": "Rất lớn",
  "settings.shortcuts": "Phím tắt",
  "settings.shortcuts.title": "Phím tắt bàn phím",
  "settings.shortcuts.description": "Làm việc mà không rời bàn phím.",
  "shortcut.palette": "Tìm kiếm và lệnh",
  "shortcut.newSession": "Phiên mới",
  "shortcut.toggleSidebar": "Thu gọn hoặc mở rộng thanh bên",
  "shortcut.togglePanel": "Hiện hoặc ẩn bảng bên",
  "shortcut.switchWorkspace": "Đổi không gian làm việc",
  "shortcut.settings": "Cài đặt",
} as const satisfies Record<keyof typeof en, string>;