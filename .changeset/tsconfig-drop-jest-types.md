---
"@lightsparkdev/tsconfig": patch
---

`base.json` no longer adds Jest's global types, so projects that extend it no longer need `@types/jest` installed. A project that uses Jest's globals can add `"types": ["node", "jest"]` to its own tsconfig.
