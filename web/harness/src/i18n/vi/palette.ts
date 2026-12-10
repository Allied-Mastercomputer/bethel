import type { palette as en } from "../en/palette";

/** The Vietnamese messages of the command palette. */
export const palette = {
  "palette.placeholder": "Đi tới một trang hoặc một phiên, hoặc chạy một thao tác",
  "palette.title": "Bảng lệnh",
  "palette.empty": "Không có kết quả.",
  "palette.pages": "Trang",
  "palette.sessions": "Phiên",
  "palette.open": "Mở bảng lệnh",
} as const satisfies Record<keyof typeof en, string>;