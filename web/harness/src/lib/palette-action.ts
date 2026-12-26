import type { LucideIcon } from "lucide-react";
import type { Binding } from "./keybindings";

/** One action of the command palette; each feature offers its own through its index. */
export interface PaletteAction {
  readonly id: string;
  /** The heading it shows under, already in the reader's language. */
  readonly group: string;
  readonly icon: LucideIcon;
  readonly label: string;
  /** Where it leads or when it was, at the end of its row. */
  readonly meta?: string | undefined;
  /** More words the filter matches; what the host found gives the words typed, since its label may not hold them. */
  readonly keywords?: readonly string[];
  readonly binding?: Binding;
  /** Shows only once the reader types: one of a long list, a chapter or a page. */
  readonly searchOnly?: boolean;
  readonly run: () => void;
}
