import { createContext, useContext, useState } from "react";
import { useLocation } from "react-router";

/** The last place of the workspace the reader was at, for the way back from a page outside it. */
export const ReturnPathContext = createContext("/");

/** Remembers the open place while `inWorkspace`, and gives the last one. */
export function useTrackedReturnPath(inWorkspace: boolean): string {
  const { pathname, search } = useLocation();
  const [path, setPath] = useState("/");
  const here = `${pathname}${search}`;
  if (inWorkspace && here !== path) {
    setPath(here);
    return here;
  }
  return path;
}

/** Where "Back" leads from a page outside the workspace; only inside the app frame. */
export function useReturnPath(): string {
  return useContext(ReturnPathContext);
}
