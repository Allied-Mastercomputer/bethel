import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { harnessCatalogs } from "../i18n/catalogs";
import { I18nProvider } from "../i18n/i18n-provider";
import { ApiErrorToasts } from "./api-error-toasts";

/** A command that fails, beside the toasts. */
function fail(meta?: Record<string, unknown>) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider catalogs={harnessCatalogs}>
        <ApiErrorToasts />
      </I18nProvider>
      {children}
    </QueryClientProvider>
  );
  const { result } = renderHook(
    () => useMutation({ mutationFn: () => Promise.reject(new Error("no")), retry: false, ...(meta ? { meta } : {}) }),
    { wrapper },
  );
  return act(() => result.current.mutateAsync().catch(() => undefined));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ApiErrorToasts", () => {
  it("tells a failed command", async () => {
    const error = vi.spyOn(toast, "error");
    await fail();
    expect(error).toHaveBeenCalledOnce();
  });

  it("stays quiet where the caller shows the failure", async () => {
    const error = vi.spyOn(toast, "error");
    await fail({ showsFailure: true });
    expect(error).not.toHaveBeenCalled();
  });
});
