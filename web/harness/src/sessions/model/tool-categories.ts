/** What a tool call did, by kind, for group titles and icons. */
export const categories = [
  "read",
  "readImage",
  "search",
  "write",
  "edit",
  "commands",
  "code",
  "webSearch",
  "webFetch",
  "subagents",
  "plan",
  "questions",
  "chapters",
  "knowledge",
  "checks",
  "revise",
  "runs",
  "notes",
  "inbox",
  "tools",
] as const;

export type Category = (typeof categories)[number];

/** Exact tool names, as recorded: the generic harness names first, then the engine's own tools. */
const exact: Readonly<Record<string, Category>> = {
  read: "read",
  read_image: "readImage",
  grep: "search",
  glob: "search",
  write: "write",
  edit: "edit",
  apply_patch: "edit",
  bash: "commands",
  exec_command: "commands",
  run_code: "code",
  web_search: "webSearch",
  web_fetch: "webFetch",
  subagent: "subagents",
  todo_write: "plan",
  ask_user_question: "questions",
  ask: "questions",
  chapter: "chapters",
  outline: "knowledge",
  setting: "knowledge",
  note: "knowledge",
  facts: "knowledge",
  names: "knowledge",
  timeline: "knowledge",
  find: "search",
  search: "search",
  diag: "checks",
  review: "checks",
  rewrite: "revise",
  change: "revise",
  run: "runs",
  lore: "runs",
  focus: "notes",
  idea: "notes",
  answer: "inbox",
  dismiss: "inbox",
};

/**
 * The category of a recorded tool name: an exact name first, then the prefix and suffix rules
 * (`_inspect` searches, `terminal_` runs commands, `subagent_` runs subagents, `goal_` plans); any other
 * name is a plain tool.
 */
export function categoryOf(name: string): Category {
  const known = exact[name];
  if (known !== undefined) {
    return known;
  }
  if (name.endsWith("_inspect")) {
    return "search";
  }
  if (name.startsWith("terminal_")) {
    return "commands";
  }
  if (name.startsWith("subagent_")) {
    return "subagents";
  }
  if (name.startsWith("goal_")) {
    return "plan";
  }
  return "tools";
}
