import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/env.ts", "src/objects/index.ts"],
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
  fixedExtension: false,
  deps: {
    // client.ts takes Observable's type from zen-observable, which isn't a
    // direct dependency, so tsdown would inline its CommonJS declarations
    // (which rolldown-plugin-dts can't bundle) instead of importing them.
    neverBundle: ["zen-observable"],
  },
});
