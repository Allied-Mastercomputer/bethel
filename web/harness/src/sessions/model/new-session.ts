/** The address value of a conversation that belongs to no workspace. */
export const NO_WORKSPACE = "~";

/** The start of a conversation in a workspace; in none for null. */
export function newSessionPath(workspace: string | null): string {
    return `/sessions/new?workspace=${encodeURIComponent(workspace ?? NO_WORKSPACE)}`;
}

/** The workspace a start is for: the one its address names, or the open one when it names none. */
export function startWorkspace(named: string | null, open: string | undefined): string | null {
    return named === NO_WORKSPACE ? null : (named ?? open ?? null);
}
