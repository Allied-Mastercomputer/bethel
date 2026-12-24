/** The longest title made from a message. */
const LONGEST = 60;

/** A session's first title: the start of its first message, cut at a word; it can be renamed later. */
export function firstTitle(message: string): string {
  const line = message.trim().split("\n", 1)[0]?.trim() ?? "";
  const letters = [...line];
  if (letters.length <= LONGEST) {
    return line;
  }
  const cut = letters.slice(0, LONGEST - 1).join("");
  const space = cut.lastIndexOf(" ");
  return `${space > LONGEST / 2 ? cut.slice(0, space) : cut}…`;
}
