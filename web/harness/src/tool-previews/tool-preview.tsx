import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from "react";

/** A tool call as a preview sees it. */
export interface PreviewCall {
  readonly name: string;
  readonly detail: string;
  readonly output: string;
  readonly result: string;
  readonly done: boolean;
  /** The book the session works on, when it has one. */
  readonly book: string | null;
}

/** A domain view added to the rows of the tools it names (a chapter, an outline, a ledger); it never replaces the row. */
export interface ToolPreview {
  readonly id: string;
  readonly tools: readonly string[];
  readonly Preview: ComponentType<{ readonly call: PreviewCall }>;
}

const ToolPreviewContext = createContext<ReadonlyMap<string, readonly ToolPreview[]>>(new Map());

/** The tool previews the features contribute, given by the composition root. */
export function ToolPreviewProvider({
  previews,
  children,
}: {
  readonly previews: readonly ToolPreview[];
  readonly children: ReactNode;
}) {
  const byTool = useMemo(() => {
    const map = new Map<string, ToolPreview[]>();
    for (const preview of previews) {
      for (const tool of preview.tools) {
        map.set(tool, [...(map.get(tool) ?? []), preview]);
      }
    }
    return map;
  }, [previews]);
  return <ToolPreviewContext.Provider value={byTool}>{children}</ToolPreviewContext.Provider>;
}

/** The previews registered for a tool name; none for a tool no feature knows. */
export function useToolPreviews(tool: string): readonly ToolPreview[] {
  return useContext(ToolPreviewContext).get(tool) ?? [];
}