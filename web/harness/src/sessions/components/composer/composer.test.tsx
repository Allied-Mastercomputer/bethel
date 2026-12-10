import { harnessCatalogs } from "../../../i18n/catalogs";
import type { SlashCommand, WorkRef } from "../../../wire";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../../i18n/i18n-provider";
import { TooltipProvider } from "@allied/ui/tooltip";
import { Composer, type Outgoing } from "./composer";

const commands: SlashCommand[] = [
  { name: "review", summary: "Review chapters", args: "<from>-<to>" },
  { name: "idea", summary: "Hand the studio an idea", args: "<text>" },
];
const master: WorkRef = { kind: "card", workspace: "rain-city", key: "master.md", label: "师父" };

function setup(props: Partial<Parameters<typeof Composer>[0]> = {}) {
  const sent: Outgoing[] = [];
  const onMentionQuery = vi.fn();
  render(
    <I18nProvider catalogs={harnessCatalogs}>
      <TooltipProvider>
        <Composer
          initialText=""
          running={false}
          commands={commands}
          units={[master]}
          onTextChange={() => undefined}
          onMentionQuery={onMentionQuery}
          onSend={(outgoing) => sent.push(outgoing)}
          onCancel={() => undefined}
          {...props}
        />
      </TooltipProvider>
    </I18nProvider>,
  );
  return { sent, onMentionQuery, user: userEvent.setup(), field: screen.getByRole("combobox") };
}

describe("Composer", () => {
  it("sends on Enter and breaks the line on Shift+Enter", async () => {
    const { sent, user, field } = setup();
    await user.type(field, "第一行{Shift>}{Enter}{/Shift}第二行{Enter}");
    expect(sent).toEqual([{ text: "第一行\n第二行", when: "steer", attachments: [] }]);
    expect(field).toHaveValue("");
  });

  it("does not send while an input method is composing", () => {
    const { sent, field } = setup({ initialText: "ni" });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(sent).toEqual([]);
  });

  it("completes a slash command", async () => {
    const { user, field } = setup();
    await user.type(field, "/re");
    expect(screen.getByRole("option", { name: /\/review/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("/review ");
  });

  it("attaches a mentioned unit", async () => {
    const { sent, user, field, onMentionQuery } = setup();
    await user.type(field, "看 @师");
    expect(onMentionQuery).toHaveBeenLastCalledWith("师");
    await user.click(screen.getByRole("option", { name: /师父/ }));
    await user.type(field, "{Enter}");
    expect(sent[0]?.attachments).toEqual([
      {
        type: "unit",
        unit: { kind: "card", workspace: "rain-city", key: "master.md", label: "师父" },
      },
    ]);
  });

  it("queues while a turn runs when the reader picks it", async () => {
    const { sent, user, field } = setup({ running: true });
    await user.click(screen.getByRole("radio", { name: "Queue" }));
    await user.type(field, "next{Enter}");
    expect(sent[0]?.when).toBe("queue");
  });
});
