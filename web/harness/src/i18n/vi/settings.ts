import type { settings as en } from "../en/settings";

/** The Vietnamese messages of the settings: their sidebar, the appearance and the shortcuts. */
export const settings = {
  "settings.title": "Cài đặt",
  "settings.app": "Ứng dụng",
  "settings.back": "Quay lại",
  "settings.backTo": "Quay lại {name}",
  "settings.appearance": "Giao diện",
  "settings.appearance.description": "Ứng dụng hiển thị thế nào trên thiết bị này.",
  "settings.theme.description": "Bộ màu dùng cho mọi màn hình.",
  "settings.display": "Hiển thị",
  "settings.mode.description": "Theo hệ thống là theo thiết bị này.",
  "settings.density.description": "Gọn thu hẹp các dòng, nút và khoảng cách.",
  "settings.shortcuts": "Phím tắt",
  "settings.shortcuts.description": "Làm việc mà không rời bàn phím.",
  "settings.shortcuts.everywhere": "Ở mọi nơi trong ứng dụng",
  "shortcut.palette": "Tìm kiếm và lệnh",
  "shortcut.newSession": "Phiên mới",
  "shortcut.notifications": "Thông báo",
  "shortcut.toggleSidebar": "Thu gọn hoặc mở rộng thanh bên",
  "shortcut.togglePanel": "Hiện hoặc ẩn bảng bên",
  "shortcut.switchWorkspace": "Đổi không gian làm việc",
  "shortcut.settings": "Cài đặt",
} as const satisfies Record<keyof typeof en, string>;
