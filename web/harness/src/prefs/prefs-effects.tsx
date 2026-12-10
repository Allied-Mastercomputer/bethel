import { useEffect } from "react";
import { usePref } from "./use-pref";

/** Applies the preferences that style the whole page: the prose size on the body (`data-prose`). */
export function PrefsEffects() {
  const [proseSize] = usePref("proseSize");
  useEffect(() => {
    document.body.dataset.prose = proseSize;
  }, [proseSize]);
  return null;
}
