import { ApiError } from "../wire";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { harnessCatalogs } from "../i18n/catalogs";
import { en } from "../i18n/en";
import { I18nProvider } from "../i18n/i18n-provider";
import { useApiErrorMessage } from "./api-error";

const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider catalogs={harnessCatalogs}>{children}</I18nProvider>;

describe("useApiErrorMessage", () => {
  it("gives a known code its message", () => {
    const { result } = renderHook(() => useApiErrorMessage(), { wrapper });
    const error = new ApiError({ code: "session/not-found", message: "no such session" });
    expect(result.current(error)).toBe(en["apiError.sessionNotFound"]);
  });

  it("shows an unknown code with the host's message", () => {
    const { result } = renderHook(() => useApiErrorMessage(), { wrapper });
    const error = new ApiError({ code: "outline/stale", message: "no such step" });
    expect(result.current(error)).toBe("outline/stale: no such step");
  });
});
