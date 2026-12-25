import { useState } from "react";
import type { ModelProfiles } from "../../wire";
import { ProfileDialog } from "../profile-dialog";
import { useModelCommands, useRunners } from "../queries";
import { RouteDialog } from "../route-dialog";
import { useSettingsEdit } from "../use-settings-edit";

/** Makes a profile: its name, then where each alias goes, one after the other; each is saved as it is chosen. */
export function NewProfile({
  profiles,
  onClose,
}: {
  readonly profiles: ModelProfiles;
  readonly onClose: () => void;
}) {
  const edit = useSettingsEdit();
  const runners = useRunners(edit.workspace);
  const { setRoute } = useModelCommands();
  const [name, setName] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const alias = profiles.aliases[step];
  if (name === null) {
    return <ProfileDialog taken={profiles.profiles.map((profile) => profile.name)} onName={setName} onClose={onClose} />;
  }
  if (alias === undefined || edit.layer === undefined) {
    return null;
  }
  return (
    <RouteDialog
      key={alias.alias}
      alias={alias}
      route={undefined}
      runners={runners.data ?? []}
      layer={edit.layer.title}
      saving={setRoute.isPending}
      error={edit.failure}
      onSave={(route) => {
        void edit
          .send((aim) => setRoute.run({ ...aim, profile: name, alias: alias.alias, route }))
          .then((written) => {
            if (!written) {
              return;
            }
            if (step + 1 < profiles.aliases.length) {
              setStep(step + 1);
            } else {
              onClose();
            }
          });
      }}
      onClose={onClose}
    />
  );
}
