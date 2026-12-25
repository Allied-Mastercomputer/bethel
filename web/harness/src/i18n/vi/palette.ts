import type { palette as en } from "../en/palette";

/** The Vietnamese messages of the command palette. */
export const palette = {
  "palette.placeholder": "Tìm phiên và không gian làm việc, hoặc chạy một lệnh",
  "palette.title": "Bảng lệnh",
  "palette.empty": "Không có kết quả.",
  "palette.sessions": "Phiên",
  "palette.open": "Mở bảng lệnh",
  "palette.switch": "Chuyển sang {name}",
  "palette.actions": "Thao tác",
  "palette.theme": "Đổi giao diện",
  "palette.settings": "Mở cài đặt",
  "palette.enter": "Enter",
  "palette.hint.open": "mở",
  "palette.hint.move": "di chuyển",
  "palette.hint.close": "đóng",
} as const satisfies Record<keyof typeof en, string>;