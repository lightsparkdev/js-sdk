# Oxlint presets

Shared Oxlint configs that mirror `@lightsparkdev/eslint-config`. A package
opts in with an `.oxlintrc.json` that extends the matching preset:

| Preset           | Mirrors ESLint config                    |
| ---------------- | ---------------------------------------- |
| `base.json`      | `@lightsparkdev/eslint-config/base`      |
| `react-lib.json` | `@lightsparkdev/eslint-config/react-lib` |
| `react-app.json` | `@lightsparkdev/eslint-config/react-app` |

Oxlint doesn't inherit `ignorePatterns` through `extends`, so each package
lists its own: the shared ESLint ignores plus any of its own.

Use plain `*` and `**` in globs. Oxlint doesn't support ESLint's extglobs like
`*.ts?(x)`, and an override that uses them silently matches no files.

When an ESLint block uses `ignores` to skip files, the Oxlint override needs
`excludeFiles` with the same globs. `@oxlint/migrate` drops `ignores`, so a
migrated override would also apply to the files ESLint skipped.

ops and site turn off `typescript/no-unnecessary-type-assertion` in test
files. Oxlint reports casts there that supply a generic call's type
argument, such as `vi.hoisted(() => ({ data: undefined as unknown }))`
([oxc-project/tsgolint#1569](https://github.com/oxc-project/tsgolint/issues/1569)).
ESLint still runs typescript-eslint's version of the rule. Turn it back on in
Oxlint before removing it from ESLint.

lightspark-sdk turns the same rule off for the generated `src/objects`. The
generator's `} as Name;` casts hit the same bug, and since the package no
longer runs ESLint, nothing checks those casts. Turn the rule back on once
tsgolint fixes #1569.

These ESLint rules have no Oxlint counterpart and aren't needed:

- TypeScript and module parsing reject what `no-dupe-args`, `no-new-symbol`,
  `no-octal` and `no-octal-escape` report. Oxlint's `no-with` covers the
  `WithStatement` ban in `no-restricted-syntax`.
- `strict` is set to `never`, so it only bans `"use strict"`, which does
  nothing in ES modules.
- Prettier formats what `dot-location`, `new-parens`,
  `no-whitespace-before-property` and `rest-spread-spacing` check. It also
  adds the parentheses `no-mixed-operators` asks for, except in
  `a in b instanceof C`, which TypeScript rejects, and in comparisons like
  `a < b == flag`, which nothing checks once ESLint is gone.
- Oxlint's `no-unused-vars` counts JSX names as used, which is all
  `react/jsx-uses-react` and `react/jsx-uses-vars` do.
- `react/no-typos` and `react/forbid-foreign-prop-types` check class
  component statics and `propTypes`, which typed components don't use.

`comment-length` is dropped. The `storybook/*` rules stay in ESLint because
Oxlint has no Storybook plugin.

`no-useless-assignment` and `react/require-render-return` are in Oxlint's
nursery category, so check what they newly report when upgrading Oxlint.

The ESLint react-lib config skips its React block for `tests/` folders.
`react-lib.json` applies the React rules there too, for more coverage. Its
tests override sets the core rules back to error, where the React block had
lowered them to warn.
