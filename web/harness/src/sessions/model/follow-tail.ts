/** Where the transcript's scroll stands: following the tail, left by the reader, or travelling back to the tail. */
export type FollowState = "following" | "reading" | "jumping";

/** What moves the state. */
export type FollowEvent =
  /** The reader scrolled away from the bottom (a reading gesture). */
  | { readonly type: "left" }
  /** The view reached the bottom. */
  | { readonly type: "bottom" }
  /** The reader asked for the latest. */
  | { readonly type: "jump" };

/**
 * The follow-the-tail state machine: only a reading gesture leaves `following`; `jump` travels to the tail and
 * follows again once there; reaching the bottom by hand also follows again. Growth of the transcript is no event, so
 * it never moves a reader who is reading.
 */
export function followTail(state: FollowState, event: FollowEvent): FollowState {
  switch (event.type) {
    case "left":
      return state === "jumping" ? state : "reading";
    case "bottom":
      return "following";
    case "jump":
      return state === "following" ? state : "jumping";
  }
}
