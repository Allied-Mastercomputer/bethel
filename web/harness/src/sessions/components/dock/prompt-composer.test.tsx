import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TooltipProvider } from "@allied/ui/tooltip";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../../i18n/i18n-provider";
import { harnessCatalogs } from "../../../i18n/catalogs";
import { PromptComposer } from "./prompt-composer";

function composer(props: Partial<ComponentProps<typeof PromptComposer>> = {}) {
  const onSend = vi.fn();
  render(
    <I18nProvider catalogs={harnessCatalogs}>
      <TooltipProvider>
        <PromptComposer
          initialText=""
          running={false}
          commands={[{ name: "review", summary: "Review a page", args: null }]}
          units={[]}
          onTextChange={vi.fn()}
          onMention={vi.fn()}
          onSend={onSend}
          onStop={vi.fn()}
          {...props}
        />
      </TooltipProvider>
    </I18nProvider>,
  );
  return { onSend, field: screen.getByRole("combobox"), user: userEvent.setup() };
}

describe("PromptComposer", () => {
  it("sends on Enter and breaks the line on Shift+Enter", async () => {
    const { user, field, onSend } = composer();
    await user.type(field, "one{Shift>}{Enter}{/Shift}two{Enter}");
    expect(onSend).toHaveBeenCalledWith({ text: "one\ntwo", when: "steer", attachments: [] });
    expect(field).toHaveValue("");
  });

  it("does not send while an input method is composing", () => {
    const { field, onSend } = composer({ initialText: "ni" });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("completes a command", async () => {
    const { user, field } = composer();
    await user.type(field, "/re");
    expect(screen.getByRole("option", { name: /review/ })).toBeVisible();
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("/review ");
  });

  it("sends a mentioned unit along", async () => {
    const unit = { kind: "section", workspace: "handbook", key: "12", label: "Section12" } as const;
    const { user, field, onSend } = composer({ units: [unit] });
    await user.type(field, "@Se{Enter}ok{Enter}");
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({ text: "@Section12 ok", attachments: [{ type: "unit", unit }] }),
    );
  });

  it("lets a prompt wait its turn while the agent works", async () => {
    const { user, field, onSend } = composer({ running: true });
    await user.click(screen.getByRole("radio", { name: "Queue" }));
    await user.type(field, "next{Enter}");
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ when: "queue" }));
  });

  it("stops the agent while nothing is written", async () => {
    const onStop = vi.fn();
    const { user } = composer({ running: true, onStop });
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalled();
  });
});
