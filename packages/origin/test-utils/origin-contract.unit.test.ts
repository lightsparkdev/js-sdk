import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import * as origin from "../src/index";

const src = resolve("src");
const skill = readFileSync("skills/origin/SKILL.md", "utf8");
const styles = readdirSync(src, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".scss"))
  .map((entry) => {
    const path = relative(src, join(entry.parentPath, entry.name));
    const source = readFileSync(join(src, path), "utf8").replace(
      /\/\*[\s\S]*?\*\/|^[\t ]*\/\/.*$/gm,
      "",
    );
    return { path, source };
  });

function declaredProperties(source: string) {
  return [...source.matchAll(/^[\t ]*(--[\w-]+)\s*:/gm)].map(
    ([, name]) => name,
  );
}

it("resolves design token references in Origin styles", () => {
  const tokens = new Set(
    styles
      .filter(({ path }) => dirname(path) === "tokens")
      .flatMap(({ source }) => declaredProperties(source)),
  );
  // Match reserved token families, not component props supplied by React or Base UI.
  const tokenReference =
    /\bvar\(\s*(--(?:border|color|corner-radius|font|icon|input|max-width|opacity|screens|shadow|spacing|state|stroke|surface|text|z)-[\w-]+)\s*[,)]/gi;
  const unresolved = styles.flatMap(({ path, source }) => {
    const localProperties = new Set(declaredProperties(source));
    return [...source.matchAll(tokenReference)]
      .map(([, name]) => name)
      .filter((name) => !tokens.has(name) && !localProperties.has(name))
      .map((name) => `${path}: ${name}`);
  });

  expect([...new Set(unresolved)].sort()).toEqual([]);
});

it("keeps published TSX examples identical to the type-check fixture", () => {
  const snippets = [...skill.matchAll(/^```tsx\s*\n([\s\S]*?)^```$/gm)].map(
    ([, snippet]) => snippet.trimEnd(),
  );
  const rawFixture = readFileSync("type-tests/skill-examples.tsx", "utf8");
  expect(rawFixture).not.toMatch(/@ts-(?:nocheck|ignore|expect-error)/);
  const fixture = rawFixture.replace(/^(?:\/\/.*\n)+\n*/, "").trimEnd();

  expect(snippets.length).toBeGreaterThan(0);
  expect(fixture).toBe(snippets.join("\n\n"));
});

it("lists every component and chart exported by Origin without stale names", () => {
  const documentedExports = (lists: RegExp) =>
    [...skill.matchAll(lists)]
      .flatMap(([, entries]) =>
        [...entries.matchAll(/`(\w+)`/g)].map(([, name]) => name),
      )
      .sort();

  expect(
    documentedExports(
      /^- (?:Compound|Direct|Chart namespace|Utilities and context): (.+)$/gm,
    ),
  ).toEqual(Object.keys(origin).sort());
  expect(documentedExports(/^- Chart exports: (.+)$/gm)).toEqual(
    Object.keys(origin.Chart).sort(),
  );
});

it("documents only design tokens that Origin publishes", () => {
  const variables = readFileSync(
    join(src, "tokens", "_variables.scss"),
    "utf8",
  );
  const tokens = new Set(declaredProperties(variables));
  const documented = [...skill.matchAll(/(?<!-)--\w[\w-]*/g)].map(
    ([name]) => name,
  );

  expect(documented.filter((name) => !tokens.has(name))).toEqual([]);
});
