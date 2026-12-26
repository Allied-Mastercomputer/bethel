import type { runs as en } from "../en/runs";

/** The Vietnamese texts of runs. */
export const runs = {
  "runs.state.pending": "Chưa bắt đầu",
  "runs.state.running": "Đang làm",
  "runs.state.waiting": "Đang chờ bạn",
  "runs.state.done": "Xong",
  "runs.state.failed": "Lỗi",
  "runs.state.skipped": "Bỏ qua",
  "runs.used": "Đã dùng so với giới hạn: {title}",
  "runs.spent": "đã tiêu {amount}",
  "runs.cap": "dừng ở {amount}",
  "runs.stop": "Dừng lượt chạy",
  "runs.stop.title": "Dừng lượt chạy này?",
  "runs.stop.about": "Bước đang làm bị dừng và phần dở bị bỏ. Những gì đã xong vẫn giữ nguyên.",
} as const satisfies Record<keyof typeof en, string>;
