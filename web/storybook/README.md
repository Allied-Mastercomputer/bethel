# Harness frame in Storybook

The harness web parts (`@allied/harness-web`) as an app shows them: the shell, the sessions list, a session and their
parts, on the session API's fixtures (`fixtureConnection` from `@allied/harness-web/api/fixture-connection`: every
method answers from `web/harness/fixtures`, the follow stream replays its fixture script). The look switches and the `shot` and `a11y` commands come from roselle's `@allied/workshop`.

```sh
pnpm install
pnpm storybook                 # http://localhost:6007 (storybook:lan: on 0.0.0.0 for other machines)
pnpm shot frame-appframe --theme nord --mode dark
pnpm shot frame-appframe --size 390x844   # the narrow layout (drawer instead of sidebar)
pnpm a11y
```

`@allied/harness-web` and `@allied/remote` are linked from this repo; `@allied/ui`, `@allied/tokens` and
`@allied/workshop` come from roselle by tag, and so do the Vite, Storybook and TypeScript presets
(`@allied/web-config`; `pnpm check` runs the type check, `allied-web-setup workshop` and the static build). The
stage (`src/mock/stage.tsx`) holds the app-wide providers the way an app's composition root does.
