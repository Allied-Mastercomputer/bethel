import { createContext, useContext } from "react";
import type { Appearance, AppearanceSchema } from "./settings";

/** The current appearance, the app's schema and the way to change the appearance. */
export interface AppearanceContextValue {
  readonly appearance: Appearance;
  readonly schema: AppearanceSchema;
  readonly update: (change: Partial<Appearance>) => void;
}

export const AppearanceContext = createContext<AppearanceContextValue | null>(null);

/** The appearance; only inside an `AppearanceProvider`. */
export function useAppearance(): AppearanceContextValue {
  const value = useContext(AppearanceContext);
  if (!value) {
    throw new Error("useAppearance needs an AppearanceProvider above it.");
  }
  return value;
}
