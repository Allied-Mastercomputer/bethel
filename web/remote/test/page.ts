/** A page of rows, as the small API returns lists. */
export type Page<T> = { items: T[]; next: string | null };
