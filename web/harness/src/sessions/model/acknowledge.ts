/** Whether the author has seen a session now: it is unread, and the page is visible and focused. */
export function shouldAcknowledge(unread: boolean, visible: boolean, focused: boolean): boolean {
  return unread && visible && focused;
}
