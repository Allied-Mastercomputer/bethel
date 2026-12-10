import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    // the token stylesheet is the one CSS file tests read (test/setup.ts puts its properties on the root)
    css: { include: [/tokens\.css/] },
  },
});
