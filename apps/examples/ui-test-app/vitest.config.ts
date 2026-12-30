import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      dir: "src",
      environment: "jsdom",
      mockReset: true,
      /* VM contexts reuse each worker's imports across test files, so the
         Emotion and ui transforms run once per worker. Past two workers the
         suite barely speeds up but CPU climbs, and CI runs every package's
         tests at once. */
      pool: "vmThreads",
      maxWorkers: 2,
      setupFiles: ["./vitest.setup.ts"],
      /* Sometimes turbo slows down test execution across many tasks: */
      testTimeout: 60_000,
    },
  }),
);
