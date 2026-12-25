import { useCallback, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../i18n/i18n-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@allied/ui/web/alert-dialog";
import { ConfirmContext, type ConfirmRequest } from "./confirm-context";

interface Pending {
  readonly request: ConfirmRequest;
  readonly resolve: (yes: boolean) => void;
}

/** Holds the one confirm dialog of the app; a new question answers the open one with no. */
export function ConfirmProvider({ children }: { readonly children: ReactNode }) {
  const { t } = useI18n();
  const [pending, setPending] = useState<Pending | null>(null);
  const current = useRef<Pending | null>(null);

  const settle = useCallback((yes: boolean) => {
    current.current?.resolve(yes);
    current.current = null;
    setPending(null);
  }, []);

  const ask = useCallback(
    (request: ConfirmRequest) =>
      new Promise<boolean>((resolve) => {
        current.current?.resolve(false);
        current.current = { request, resolve };
        setPending(current.current);
      }),
    [],
  );

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            settle(false);
          }
        }}
      >
        {pending && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{pending.request.title}</AlertDialogTitle>
              <AlertDialogDescription>{pending.request.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("confirm.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                destructive={pending.request.destructive}
                onClick={() => {
                  settle(true);
                }}
              >
                {pending.request.action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}