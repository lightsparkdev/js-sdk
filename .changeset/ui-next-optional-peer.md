---
"@lightsparkdev/ui": patch
---

`next` is now an optional peer dependency instead of a dependency, so installing `@lightsparkdev/ui` no longer installs Next.js. `NextLink` and `toReactNodes` links render Next's `Link` from the app's own `next` when it's installed, and a plain `<a>` when it isn't.
