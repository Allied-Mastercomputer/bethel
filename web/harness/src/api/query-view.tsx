import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Skeleton } from "@allied/ui/skeleton";
import { useApiErrorMessage } from "./api-error";

/** A query's data through `children`, a skeleton while it loads, or its error in the reader's text. */
export function QueryView<T>({
  query,
  children,
}: {
  readonly query: UseQueryResult<T>;
  readonly children: (data: T) => ReactNode;
}) {
  const message = useApiErrorMessage();
  if (query.isPending) {
    return <Skeleton className="h-placeholder-height" />;
  }
  if (query.isError) {
    return (
      <p role="alert" className="text-body text-status-danger-fg">
        {message(query.error)}
      </p>
    );
  }
  return children(query.data);
}
