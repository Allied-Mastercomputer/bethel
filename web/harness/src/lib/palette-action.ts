import type { Binding } from "./keybindings";

/** One action of the command palette; each feature offers its own through its index. */
export interface PaletteAction {
  readonly id: string;
  /** The heading it shows under, already in the reader's language. */
  readonly group: string;
  readonly label: string;
  /** More words the filter matches. */
  readonly keywords?: readonly string[];
  readonly binding?: Binding;
  readonly run: () => void;
}
