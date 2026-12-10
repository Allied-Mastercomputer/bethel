import {
  BookOpenTextIcon,
  BrainIcon,
  ClipboardCheckIcon,
  CodeIcon,
  FilePenIcon,
  FileTextIcon,
  GlobeIcon,
  ImageIcon,
  InboxIcon,
  LibraryIcon,
  ListTodoIcon,
  MessageCircleQuestionIcon,
  NotebookPenIcon,
  PencilLineIcon,
  PlayIcon,
  SearchIcon,
  SquareTerminalIcon,
  UsersIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "../../model/tool-categories";

/** The icon of each tool category. */
export const categoryIcons: Readonly<Record<Category, LucideIcon>> = {
  read: FileTextIcon,
  readImage: ImageIcon,
  search: SearchIcon,
  write: FilePenIcon,
  edit: PencilLineIcon,
  commands: SquareTerminalIcon,
  code: CodeIcon,
  webSearch: GlobeIcon,
  webFetch: GlobeIcon,
  subagents: UsersIcon,
  plan: ListTodoIcon,
  questions: MessageCircleQuestionIcon,
  chapters: BookOpenTextIcon,
  knowledge: LibraryIcon,
  checks: ClipboardCheckIcon,
  revise: PencilLineIcon,
  runs: PlayIcon,
  notes: NotebookPenIcon,
  inbox: InboxIcon,
  tools: WrenchIcon,
};

/** The icon of reasoning, for a group with no tool call. */
export const reasoningIcon = BrainIcon;
