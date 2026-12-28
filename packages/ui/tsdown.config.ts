import { defineConfig } from "tsdown";
import { svgr } from "./tsdown-svg-plugin";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/components/**/!(*.test).ts(x)?",
    "src/hooks/**/!(*.test).ts(x)?",
    "src/icons/index.tsx",
    "src/styles/**/*.ts(x)?",
    "src/types/**/*.ts(x)?",
    "src/utils/**/!(*.test).ts?(x)",
    "src/router.tsx",
  ],
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
  fixedExtension: false,
  root: "src",
  copy: [
    "src/static",
    {
      from: "src/static/fonts/LightsparkIcons/*",
      to: "dist/styles/fonts/LightsparkIcons",
    },
  ],
  deps: {
    // useDebounce takes DebounceSettings's type from lodash, which isn't a
    // dependency, so tsdown would try to inline its CommonJS declarations
    // (which rolldown-plugin-dts can't bundle) instead of importing them.
    neverBundle: ["lodash"],
  },
  plugins: [svgr()],
  css: {
    inject: true,
    splitting: true,
  },
});
