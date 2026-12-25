import type { composer as en } from "../en/composer";

/** The Vietnamese messages of the composer. */
export const composer = {
  "composer.placeholder": "Hỏi agent, hoặc gõ / để dùng lệnh và @ để chọn thành phần của không gian",
  "composer.mentions": "Thành phần của không gian",
  "composer.placeholder.running": "Chỉnh hướng lượt đang chạy, hoặc xếp hàng lời nhắn tiếp theo",
  "composer.send": "Gửi",
  "composer.cancel": "Dừng",
  "composer.cancel.title": "Dừng lượt này?",
  "composer.cancel.description": "Phần agent chưa làm xong sẽ mất; các thay đổi đã làm vẫn giữ.",
  "composer.cancel.action": "Dừng",
  "composer.remove": "Bỏ {name}",
  "composer.image.tooLarge": "Chỉ đính kèm được ảnh tối đa 5 MB.",
  "composer.image.notImage": "Chỉ đính kèm được ảnh.",
  "composer.commands": "Lệnh",
  "composer.queue": "Đang xếp hàng",
  "composer.queue.sendNow": "Gửi ngay để lái lượt đang chạy",
  "composer.queue.up": "Lên trên",
  "composer.queue.down": "Xuống dưới",
  "composer.echo.sending": "Đang gửi…",
  "composer.echo.failed": "Chưa gửi được.",
  "composer.echo.retry": "Gửi lại",
  "composer.echo.drop": "Bỏ",
  "composer.queue.edit": "Sửa lời nhắn đang xếp hàng",
  "composer.queue.save": "Lưu lời nhắn đang xếp hàng",
  "composer.queue.remove": "Bỏ lời nhắn đang xếp hàng",
  "composer.queue.actions": "Thao tác với “{text}”",
} as const satisfies Record<keyof typeof en, string>;