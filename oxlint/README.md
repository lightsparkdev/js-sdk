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

The ESLint react-lib config skips its React block for `tests/` folders.
`react-lib.json` applies the React rules there too, for more coverage. Its
tests override sets the core rules back to error, where the React block had
lowered them to warn.
