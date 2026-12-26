import type { LucideIcon } from "lucide-react";
import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import type { PlainMessageKey } from "../i18n/messages";
import type { PaletteAction } from "../lib/palette-action";
import type { SessionRowMenuItem } from "../sessions/row-menu";
import type { WorkspaceGroup } from "@allied/ui/web/workspace-menu";
import type { ProjectRow } from "../wire";

/** One entry of the main navigation. */
export interface NavItem {
  readonly to: string;
  readonly label: PlainMessageKey;
  readonly icon: LucideIcon;
  readonly end?: boolean;
  /** Below the session tree with the footer entries (settings) instead of with the main ones. */
  readonly footer?: boolean;
  /** How many things wait behind the entry (a badge); a hook, called on every render of the sidebar. */
  readonly useCount?: () => number;
}

/** The entries of the sidebar, the main ones under a title when it has one. */
export interface Navigation {
  readonly title?: string;
  readonly items: readonly NavItem[];
}

/** The open workspace as the sidebar's top row names it, and how the list of workspaces opens. */
export interface WorkspaceSwitchInfo {
  /** The workspace's id as the sessions know it: the sidebar lists only its sessions. All of them when absent. */
  readonly id?: string;
  readonly title: string;
  readonly detail?: string;
  /** The app's mark beside the name; the brand when absent. */
  readonly mark?: ReactNode;
  /** The list the row opens; without one the row runs `onSelect`. */
  readonly menu?: WorkspaceMenuInfo;
  readonly onSelect?: () => void;
}

/** The list of workspaces the sidebar's top row opens, and what else can be done from it. */
export interface WorkspaceMenuInfo {
  /** What the app calls its workspaces, over them in the command palette. */
  readonly title: string;
  readonly searchPlaceholder: string;
  readonly emptyLabel: string;
  readonly groups: readonly WorkspaceGroup[];
  readonly actions: readonly { readonly label: string; readonly icon: LucideIcon; readonly onSelect: () => void }[];
}

/** What the app adds to a project's row in the list of projects. */
export interface ProjectSummary {
  /** Its figures: how many pages, how many books. */
  readonly facts?: readonly string[];
  readonly status?: ReactNode;
  /** Where opening it leads. */
  readonly to?: string;
}

/** One page of the settings, as the settings' sidebar lists it. */
export interface SettingsPageItem {
  readonly to: string;
  readonly label: string;
  readonly icon: LucideIcon;
}

/** A titled group of settings pages: the models, those of the open workspace, those of this machine. */
export interface SettingsGroup {
  readonly title: string;
  readonly pages: readonly SettingsPageItem[];
}

/** What the app is doing now, for the card at the foot of the sidebar. */
export interface SidebarStatusInfo {
  readonly title: string;
  readonly detail?: string;
  /** A status dot or the app's mascot in its mood. */
  readonly indicator?: ReactNode;
  readonly onSelect?: () => void;
}

/** The empty start of a conversation in one workspace; what is left out has a neutral text. */
export interface SessionStart {
  readonly title?: string;
  readonly description?: string;
  /** The app's mascot or logo above the question. */
  readonly mark?: ReactNode;
  readonly placeholder?: string;
  /** What one may ask; picking one writes it in the composer. */
  readonly suggestions?: readonly { readonly group?: string; readonly text: string }[];
  /** What the agent works from, in one line. */
  readonly status?: ReactNode;
}

/** An answer of the agent, as the app's parts of a conversation get it. */
export interface AnswerProps {
  readonly text: string;
  /** The workspace the conversation works in; none for one over every workspace. */
  readonly workspace: string | null;
}

/** A workspace sessions work in, as the session list names it. */
export interface Workspace {
  readonly id: string;
  readonly name: string;
}

/**
 * What the app gives the harness: its navigation, brand and header items, its workspaces, the
 * extra palette actions, the session rows' menu and the messages of its error codes.
 */
export interface HarnessConfig {
  /** The main navigation: the places of the open workspace, and the footer entries of the app; a hook. */
  readonly useNav: () => Navigation;
  /** The app's wordmark, at the top of the sidebar and in the narrow header. */
  readonly brand: ReactNode;
  /** What the app is doing now, in the header of the pages before a workspace; a hook. */
  readonly useAppStatus?: () => ReactNode;
  /** Icon actions beside the sidebar's main one (a quick note). */
  readonly sidebarActions?: ReactNode;
  /** The open workspace for the sidebar's top row (the brand shows when absent or null); a hook. */
  readonly useWorkspaceSwitch?: () => WorkspaceSwitchInfo | null;
  /** The card at the foot of the sidebar, above the footer entries (none when absent or null); a hook. */
  readonly useSidebarStatus?: () => SidebarStatusInfo | null;
  /** What the app adds to each project's row, by the project's id; a hook. */
  readonly useProjectSummary?: () => (project: ProjectRow) => ProjectSummary | undefined;
  /** The page that makes a new project; it takes the folder as `?path=`. */
  readonly newProjectPath?: string;
  /** The workspaces sessions can work in, in the order the lists show them; a hook. */
  readonly useWorkspaces: () => readonly Workspace[];
  /** What the app calls its conversations: the list of them, and starting one. */
  readonly sessionWords?: { readonly list: PlainMessageKey; readonly start: PlainMessageKey };
  /** How a conversation starts in a workspace (or in none); a hook. */
  readonly useSessionStart?: (workspace: string | null) => SessionStart;
  /** What the app shows of an answer beside its text; each shows nothing where the answer gives it nothing. */
  readonly answer?: {
    /** Under an answer that is whole, such as what it rests on. */
    readonly Foot?: ComponentType<AnswerProps>;
    /** In a column beside the conversation, about its newest whole answer. */
    readonly Aside?: ComponentType<AnswerProps>;
  };
  /** What the palette's field says one can look for. */
  readonly palettePlaceholder?: PlainMessageKey;
  /**
   * What the palette finds in the open workspace (its chapters, its pages) for what is typed; hooks, called in order on
   * every render.
   */
  readonly paletteActions?: readonly ((typed: string) => readonly PaletteAction[])[];
  /** The menu of a session row: the harness's own items (`sessionRowMenu`) with the app's, in slot order. */
  readonly sessionRowMenu: readonly SessionRowMenuItem[];
  /** The layer that keeps what a person sets for a workspace, such as the project's file; the first one when absent. */
  readonly settingsHome?: string;
  /** The groups of settings pages after the app's own (appearance, shortcuts), in order; a hook. */
  readonly useSettingsGroups?: () => readonly SettingsGroup[];
  /** The name of each theme the app adds to the shared ones; a hook. */
  readonly useThemeName?: () => (theme: string) => string;
  /** The message of each of the app's own error codes. */
  readonly errorMessages?: Readonly<Record<string, PlainMessageKey>>;
}

export const HarnessContext = createContext<HarnessConfig | null>(null);

/** The app's harness configuration; only inside a `HarnessProvider`. */
export function useHarness(): HarnessConfig {
  const value = useContext(HarnessContext);
  if (!value) {
    throw new Error("useHarness needs a HarnessProvider above it.");
  }
  return value;
}
