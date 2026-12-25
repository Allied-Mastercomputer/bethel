import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@allied/ui/card";
import { useId, type ReactNode } from "react";

/** A `SettingsRow` whose control goes under its name on a narrow page. */
export const stackedRow = "max-md:flex-col max-md:items-stretch max-md:gap-row-gap";

/** One group of settings on a page: its title, a line on what it is about, an action beside them, and its rows. */
export function SettingsCard({
  title,
  description,
  action,
  children,
}: {
  readonly title: string;
  readonly description?: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  const id = useId();
  return (
    <Card role="region" aria-labelledby={id}>
      <CardHeader>
        <CardTitle id={id} role="heading" aria-level={2}>
          {title}
        </CardTitle>
        {description !== undefined && <CardDescription>{description}</CardDescription>}
        {action !== undefined && <CardAction className="flex flex-wrap items-center gap-row-gap">{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
