import { useParams } from "react-router";

/**
 * The named path parameters of the current route. A missing one is a routing mistake, so it
 * throws to the route's error boundary.
 */
export function useRequiredParams<const Name extends string>(
  ...names: Name[]
): Readonly<Record<Name, string>> {
  const params = useParams();
  return Object.fromEntries(
    names.map((name) => {
      const value = params[name];
      if (value === undefined) {
        throw new Error(`The route has no "${name}" parameter.`);
      }
      return [name, value];
    }),
  ) as Record<Name, string>;
}
