---
"@lightsparkdev/tsconfig": patch
"@lightsparkdev/ui": patch
---

- Make the shared and package tsconfigs TypeScript 7 compatible: `ts-node-app.json` lists `types: ["node"]` explicitly, and `@lightsparkdev/ui` resolves without `baseUrl`. Emitted JavaScript is unchanged.
