# Oxlint presets

Shared Oxlint configs for every JS package. A package opts in with an
`.oxlintrc.json` that extends the matching preset. The presets started as
ports of `@lightsparkdev/eslint-config`, which has since been removed:

| Preset           | Ported from ESLint config                |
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

`typescript/no-unnecessary-type-assertion` is off in ops and site test files
and in lightspark-sdk's generated `src/objects`. Oxlint reports casts there
that supply a generic call's type argument, such as
`vi.hoisted(() => ({ data: undefined as unknown }))` or the generator's
`} as Name;`
([oxc-project/tsgolint#1569](https://github.com/oxc-project/tsgolint/issues/1569)).
Those packages no longer run ESLint, so nothing checks casts in those files.
tsgolint 7.1 also reports casts inside generic callbacks such as `.map()` and
`useMemo()`; those lines carry `oxlint-disable-next-line` comments that cite
#1569. Turn the rule back on, and remove those comments, once tsgolint fixes
#1569.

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

`comment-length` is dropped. The docs apps still run ESLint on Markdown and
MDX, because Oxlint can't parse them.

storybook runs `eslint-plugin-storybook` through Oxlint's `jsPlugins`, with
the plugin's recommended rules apart from `hierarchy-separator` and
`prefer-pascal-case`. `jsPlugins` is in alpha and outside semver, so after
upgrading Oxlint, check that the `storybook/*` rules still report on a bad
story. The plugin lists `eslint` as a peer, so storybook keeps it installed.

`no-useless-assignment` and `react/require-render-return` are in Oxlint's
nursery category, so check what they newly report when upgrading Oxlint.

The ESLint react-lib config skips its React block for `tests/` folders.
`react-lib.json` applies the React rules there too, for more coverage. Its
tests override sets the core rules back to error, where the React block had
lowered them to warn.

`base.json` turns on `import/no-cycle` in every package, which replaced madge's
`circular-deps` check. It follows directory imports such as `./dir` →
`./dir/index.ts`, which madge skipped, and ignores type-only imports. It
doesn't yet follow dynamic `import()`
([oxc-project/oxc#25555](https://github.com/oxc-project/oxc/issues/25555)), so
a cycle through a lazy import goes unreported until Oxlint fixes #25555.
