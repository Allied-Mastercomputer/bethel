/** One contribution to an extension point (a menu, a panel's sections, a row of chips): an id and a place. */
export interface Slot {
  readonly id: string;
  /** Lower comes first; equal places keep the order they were given in. */
  readonly order: number;
}

/**
 * The contributions of every feature to one extension point, in order. A later contribution with the id of an
 * earlier one replaces it, so the composition root can override a feature's default.
 */
export function slotList<T extends Slot>(
  ...contributions: readonly (readonly T[])[]
): readonly T[] {
  const byId = new Map<string, { readonly slot: T; readonly index: number }>();
  let index = 0;
  for (const group of contributions) {
    for (const slot of group) {
      const earlier = byId.get(slot.id);
      byId.set(slot.id, { slot, index: earlier?.index ?? index });
      index += 1;
    }
  }
  return [...byId.values()]
    .sort((a, b) => a.slot.order - b.slot.order || a.index - b.index)
    .map(({ slot }) => slot);
}
