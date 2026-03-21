import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
  resolve: {
    alias: {
      // Map @mafia/engine to its source directly so vitest doesn't need a build step
      "@mafia/engine": new URL("../packages/game-engine/src/index.ts", import.meta.url).pathname,
    },
  },
});
