import { ApiError } from "../wire";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useApiErrorMessage } from "./api-error";

/**
 * Shows a toast with the message and the code of a failed command, but for one whose caller shows the failure; queries
 * show their errors in place.
 */
export function ApiErrorToasts() {
  const queryClient = useQueryClient();
  const message = useApiErrorMessage();
  const latest = useRef(message);
  useEffect(() => {
    latest.current = message;
  });
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        const error: unknown = event.mutation?.state.error;
        if (event.type === "updated" && event.action.type === "error" && error && event.mutation.meta?.showsFailure !== true) {
          toast.error(latest.current(error), {
            ...(error instanceof ApiError ? { description: error.code } : {}),
          });
        }
      }),
    [queryClient],
  );
  return null;
}
