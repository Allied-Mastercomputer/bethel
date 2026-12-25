import { ErrorText } from "@allied/ui/error-text";
import { Note } from "@allied/ui/note";
import { QueryView } from "../../../api/query-view";
import type { SettingGroup, SettingsView } from "../../../wire";
import { SettingsCard } from "../../settings-card";
import { useSettingsWorkspace } from "../../use-settings-workspace";
import { blocksOf, toText } from "../model/value";
import { useSettings } from "../queries";
import { useSettingsChange } from "../use-settings-change";
import { SettingBlock } from "./setting-block";
import { SettingItem } from "./setting-item";

/** The card of the host's group `id`; nothing when the host has no such group. */
export function GroupCard({ id }: { readonly id: string }) {
  const workspace = useSettingsWorkspace();
  const settings = useSettings(workspace);
  return (
    <QueryView query={settings}>
      {(view) => {
        const group = view.groups.find((candidate) => candidate.id === id);
        return group === undefined ? null : <Group group={group} view={view} workspace={workspace} />;
      }}
    </QueryView>
  );
}

function Group({
  group,
  view,
  workspace,
}: {
  readonly group: SettingGroup;
  readonly view: SettingsView;
  readonly workspace: string | undefined;
}) {
  const change = useSettingsChange(view, workspace);
  return (
    <SettingsCard title={group.title} description={group.about}>
      <div className="flex flex-col">
        {view.problems.map((problem) => (
          <Note key={problem} variant="warning">
            {problem}
          </Note>
        ))}
        {blocksOf(group.settings).map((block) => {
          const [first] = block;
          return first !== undefined && block.length === 1 ? (
            <SettingItem key={first.key} setting={first} change={change} />
          ) : (
            <SettingBlock
              // what the file says now replaces what was being written
              key={block.map(({ key, value }) => `${key}=${toText(value)}`).join()}
              settings={block}
              change={change}
            />
          );
        })}
        {change.failure !== undefined && <ErrorText role="alert">{change.failure}</ErrorText>}
      </div>
    </SettingsCard>
  );
}
