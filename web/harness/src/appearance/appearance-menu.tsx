import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "@allied/ui/dropdown-menu";
import { IconButton } from "@allied/ui/icon-button";
import { SunMoonIcon } from "lucide-react";
import { ChoiceGroup } from "../frame/choice-group";
import { useI18n } from "../i18n/i18n-context";
import { languages } from "../i18n/messages";
import { useAppearance } from "./appearance-context";

/** The themes every app has: the base set and the shared ones; the harness names them. */
const sharedThemes = ["neutral", "catppuccin", "github", "gruvbox", "nord", "rose-pine", "tokyo-night"] as const;

const isShared = (theme: string): theme is (typeof sharedThemes)[number] =>
  (sharedThemes as readonly string[]).includes(theme);

/**
 * The header menu for the colour mode, the density, the theme and the language. The shared themes have their names
 * here; `themeLabel` names an app's own themes.
 */
export function AppearanceMenu({ themeLabel }: { readonly themeLabel: (theme: string) => string }) {
  const { t, language, setLanguage } = useI18n();
  const { appearance, schema, update } = useAppearance();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={t("appearance.menu")}>
          <SunMoonIcon aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-menu-width">
        <ChoiceGroup
          label={t("appearance.mode")}
          choices={schema.choices.mode}
          value={appearance.mode}
          labelOf={(mode) => t(`appearance.mode.${mode}`)}
          onChange={(mode) => {
            update({ mode });
          }}
        />
        <DropdownMenuSeparator />
        <ChoiceGroup
          label={t("appearance.density")}
          choices={schema.choices.density}
          value={appearance.density}
          labelOf={(density) => t(`appearance.density.${density}`)}
          onChange={(density) => {
            update({ density });
          }}
        />
        <DropdownMenuSeparator />
        <ChoiceGroup
          label={t("appearance.theme")}
          choices={schema.choices.theme}
          value={appearance.theme}
          labelOf={(theme) => (isShared(theme) ? t(`appearance.theme.${theme}`) : themeLabel(theme))}
          onChange={(theme) => {
            update({ theme });
          }}
        />
        <DropdownMenuSeparator />
        <ChoiceGroup
          label={t("appearance.language")}
          choices={languages}
          value={language}
          labelOf={(choice) => t(`language.${choice}`)}
          onChange={setLanguage}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
