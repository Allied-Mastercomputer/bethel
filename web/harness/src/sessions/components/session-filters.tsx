import type { Workspace } from "../../harness/harness-context";
import { SearchIcon } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import { Input } from "@allied/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";

/** The value of the book choice that means every workspace. */
export const EVERY_BOOK = "*";

/** The search field and the book choice above the session list. */
export function SessionFilters({
  query,
  book,
  books,
  onQuery,
  onBook,
}: {
  readonly query: string;
  readonly book: string;
  readonly books: readonly Workspace[];
  readonly onQuery: (query: string) => void;
  readonly onBook: (book: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-row-gap sm:flex-row">
      <label className="relative flex-1">
        <span className="sr-only">{t("sessions.search")}</span>
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-inset-tight/2 left-inset-wide size-icon -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          placeholder={t("sessions.search")}
          className="pl-control-sm"
          onChange={(event) => {
            onQuery(event.target.value);
          }}
        />
      </label>
      <Select value={book} onValueChange={onBook}>
        <SelectTrigger className="w-full sm:w-menu-width" aria-label={t("sessions.book")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={EVERY_BOOK}>{t("sessions.everyBook")}</SelectItem>
          {books.map((info) => (
            <SelectItem key={info.id} value={info.id}>
              {info.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
