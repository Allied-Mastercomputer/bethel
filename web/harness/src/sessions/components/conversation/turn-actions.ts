/** What the reader can do with the turns of a conversation; the page sends each as a command. */
export interface TurnActions {
  readonly retry: () => void;
  readonly revert: (before: number) => void;
  /** Sends the prompt again, changed, as a new conversation that ends before it. */
  readonly editResend: (before: number, prompt: string) => void;
  readonly copy: (text: string) => void;
  /** Opens the file change at a place of the session beside the conversation. */
  readonly openDiff: (seq: number) => void;
  /** Brings a request the reader put off back over the composer. */
  readonly openRequest: (key: string) => void;
}
