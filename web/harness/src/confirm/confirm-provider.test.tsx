import { harnessCatalogs } from "../i18n/catalogs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../i18n/i18n-provider";
import { useConfirm, type ConfirmRequest } from "./confirm-context";
import { ConfirmProvider } from "./confirm-provider";

const request: ConfirmRequest = {
  title: "Delete the session?",
  description: "Its history goes too.",
  action: "Delete",
  destructive: true,
};

function Asker({ onAnswer }: { readonly onAnswer: (yes: boolean) => void }) {
  const ask = useConfirm();
  return (
    <button type="button" onClick={() => void ask(request).then(onAnswer)}>
      ask
    </button>
  );
}

function setup() {
  const answers: boolean[] = [];
  render(
    <I18nProvider catalogs={harnessCatalogs}>
      <ConfirmProvider>
        <Asker onAnswer={(yes) => answers.push(yes)} />
      </ConfirmProvider>
    </I18nProvider>,
  );
  return { answers, user: userEvent.setup() };
}

describe("ConfirmProvider", () => {
  it("resolves yes on the action", async () => {
    const { answers, user } = setup();
    await user.click(screen.getByRole("button", { name: "ask" }));
    expect(await screen.findByRole("alertdialog", { name: "Delete the session?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await expect.poll(() => answers).toEqual([true]);
  });

  it("resolves no on cancel", async () => {
    const { answers, user } = setup();
    await user.click(screen.getByRole("button", { name: "ask" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await expect.poll(() => answers).toEqual([false]);
  });
});
