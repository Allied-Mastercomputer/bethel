# Harness frame in Storybook

The harness web parts (`@allied/harness-web`) as an app shows them: the shell, the sessions list, a session and their
parts, on mocked session data (every method answers from `web/harness/fixtures`, the follow stream replays its
fixture script). The look switches and the `shot` and `a11y` commands come from roselle's `@allied/workshop`.

```sh
pnpm install
pnpm dev                       # http://localhost:6007
pnpm shot frame-appframe --theme nord --mode dark
pnpm shot frame-appframe --size 390x844   # the narrow layout (drawer instead of sidebar)
pnpm a11y
```

`@allied/harness-web` and `@allied/remote` are linked from this repo; `@allied/ui`, `@allied/tokens` and
`@allied/workshop` come from roselle by tag. The stage (`src/mock/stage.tsx`) holds the app-wide providers the
way an app's composition root does.
