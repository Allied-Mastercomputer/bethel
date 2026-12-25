import { Toaster } from "@allied/ui/sonner";
import { useAppearance } from "./appearance-context";

/** Where toasts appear; follows the app's colour mode. */
export function ThemedToaster() {
  const { appearance } = useAppearance();
  return <Toaster theme={appearance.mode} />;
}
