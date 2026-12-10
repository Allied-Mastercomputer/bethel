import type { chips as en } from "../en/chips";

/** The Vietnamese messages of the session's model chips and usage meter. */
export const chips = {
  "chips.model": "Model",
  "chips.model.default": "Model mặc định",
  "chips.effort": "Mức suy nghĩ",
  "chips.effort.default": "Mức mặc định",
  "chips.effort.low": "Suy nghĩ ít",
  "chips.effort.medium": "Suy nghĩ vừa",
  "chips.effort.high": "Suy nghĩ nhiều",
  "chips.mode": "Chế độ",
  "chips.mode.default": "Chế độ mặc định",
  "chips.mode.ask": "Hỏi trước khi ghi",
  "chips.mode.plan": "Chỉ lập kế hoạch",
  "chips.mode.auto": "Ghi trong phạm vi chính sách",
  "usage.open": "Token và chi phí",
  "usage.title": "Phiên này",
  "usage.percent": "{percent}% ngữ cảnh",
  "usage.unknown": "Mức dùng",
  "usage.context": "Ngữ cảnh đã dùng",
  "usage.contextLine": "{used} trên {limit} token",
  "usage.input": "Token vào",
  "usage.output": "Token ra",
  "usage.cache": "Đọc từ cache",
  "usage.cost": "Chi phí",
  "usage.unpriced": "Chưa có giá",
  "usage.turns": "Số lượt",
} as const satisfies Record<keyof typeof en, string>;