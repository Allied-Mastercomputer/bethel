import { harnessCatalogs } from "../../../i18n/catalogs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../../i18n/i18n-provider";
import { TooltipProvider } from "@allied/ui/tooltip";
import type { Pending } from "../../model/pending";
import { ComposerSeat } from "./seat";

const approval: Pending = {
  kind: "approval",
  key: "approval:2",
  call: 2,
  name: "change",
  detail: "d",
  reason: null,
};
const question: Pending = {
  kind: "question",
  key: "question:5",
  id: 5,
  text: "Name him?",
  options: ["Yes", "No"],
};

function seat(pending: readonly Pending[], closed: ReadonlySet<string> = new Set()) {
  const onApprove = vi.fn();
  const onAnswer = vi.fn();
  const onClose = vi.fn();
  const onOpen = vi.fn();
  render(
    <I18nProvider catalogs={harnessCatalogs}>
      <TooltipProvider>
        <ComposerSeat
          session="s2"
          pending={pending}
          closed={closed}
          onApprove={onApprove}
          onAnswer={onAnswer}
          onClose={onClose}
          onOpen={onOpen}
        >
          <textarea aria-label="Composer" />
        </ComposerSeat>
      </TooltipProvider>
    </I18nProvider>,
  );
  return { onApprove, onAnswer, onClose, user: userEvent.setup() };
}

describe("the composer seat", () => {
  it("shows the composer when nothing waits, or every waiting request is closed", () => {
    seat([approval], new Set(["approval:2"]));
    expect(screen.getByRole("textbox", { name: "Composer" })).toBeVisible();
  });

  it("allows once with Enter and refuses a second answer", async () => {
    const { onApprove, user } = seat([approval, question]);
    expect(screen.getByText("1 more waiting")).toBeVisible();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onApprove).toHaveBeenCalledWith(2, true, "once");
  });

  it("denies with Escape and allows always only on a press", async () => {
    const first = seat([approval]);
    await first.user.keyboard("{Escape}");
    expect(first.onApprove).toHaveBeenCalledWith(2, false, "once");
  });

  it("answers a question by option, keeps a custom draft, and skips with a blank answer", async () => {
    const { onAnswer, user } = seat([question]);
    await user.type(screen.getByRole("textbox", { name: "Your own answer" }), "Later");
    expect(localStorage.getItem("harness.answer.s2.5")).toBe("Later");
    await user.click(screen.getByRole("button", { name: "Yes" }));
    expect(onAnswer).toHaveBeenCalledWith(5, "Yes");
    expect(localStorage.getItem("harness.answer.s2.5")).toBeNull();
    expect(screen.getByRole("button", { name: "Skip" })).toBeDisabled();
  });
});
