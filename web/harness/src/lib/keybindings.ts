import { useEffect, useRef } from "react";

/** A key with its modifiers; `mod` is Cmd on Apple systems and Ctrl elsewhere. */
export interface Binding {
  readonly key: string;
  readonly mod?: boolean;
  readonly shift?: boolean;
}

/** Every app-wide key, in one table, so the palette and the settings can show them. */
export const keybindings = {
  palette: { key: "k", mod: true },
  newSession: { key: "o", mod: true, shift: true },
  notifications: { key: "n", mod: true, shift: true },
  toggleSidebar: { key: "b", mod: true },
  togglePanel: { key: "j", mod: true },
  switchWorkspace: { key: "o", mod: true },
  settings: { key: ",", mod: true },
} as const satisfies Record<string, Binding>;

export type KeybindingName = keyof typeof keybindings;

const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Whether a key event is the binding. */
export function matches(binding: Binding, event: KeyboardEvent): boolean {
  const mod = isApple() ? event.metaKey : event.ctrlKey;
  return (
    event.key.toLowerCase() === binding.key &&
    mod === (binding.mod ?? false) &&
    event.shiftKey === (binding.shift ?? false) &&
    !event.altKey
  );
}

/** The keys of a binding, one by one, as the reader's keyboard labels them. */
export function bindingKeys(binding: Binding): readonly string[] {
  const apple = isApple();
  return [
    ...(binding.mod ? [apple ? "⌘" : "Ctrl"] : []),
    ...(binding.shift ? [apple ? "⇧" : "Shift"] : []),
    binding.key.toUpperCase(),
  ];
}

/** The binding in one word: ⌘K, or Ctrl+K. */
export function formatBinding(binding: Binding): string {
  return bindingKeys(binding).join(isApple() ? "" : "+");
}

/** Runs `handler` when the named key is pressed anywhere in the page. */
export function useHotkey(name: KeybindingName, handler: () => void): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const binding = keybindings[name];
    const onKey = (event: KeyboardEvent) => {
      if (matches(binding, event)) {
        event.preventDefault();
        latest.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [name]);
}
