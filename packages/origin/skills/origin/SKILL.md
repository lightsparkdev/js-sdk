---
name: origin
description: Use when building UI with @lightsparkdev/origin design system components. Covers setup, component exports, charts, tokens, mixins, and patterns.
---

# Origin Design System

Origin is a React component library built on Base UI. It ships TypeScript and
SCSS source for bundlers such as Vite and Next.js.

## Setup

Install Origin and `sass` (Origin styles use SCSS modules):

```bash
npm install @lightsparkdev/origin sass
```

Import the stylesheet once at your app entry:

```ts
import "@lightsparkdev/origin/styles.css";
```

Copy the bundled fonts into your app's public directory (`@font-face` loads from `/fonts/`):

```bash
cp -r node_modules/@lightsparkdev/origin/public/fonts/ public/fonts/
```

In Next.js, add `@lightsparkdev/origin` to `transpilePackages` (and pass
`new sass.NodePackageImporter()` in `sassOptions.importers` if importing Origin
SCSS mixins):

```ts
import type { NextConfig } from "next";
import * as sass from "sass";

const nextConfig: NextConfig = {
  transpilePackages: ["@lightsparkdev/origin"],
  sassOptions: {
    importers: [new sass.NodePackageImporter()],
  },
};

export default nextConfig;
```

If you alias the package in webpack, use the exact-match `$` suffix. Otherwise
the alias also rewrites subpath imports such as `@lightsparkdev/origin/styles.css`.

```js
config.resolve.alias["@lightsparkdev/origin$"] = "/path/to/src/index.ts";
```

## Component exports

Import components from `@lightsparkdev/origin`. Compound sub-components read
React context from their owning Root, Provider, or Group (for example
`Dialog.Root`, `Toast.Provider`, or `Skeleton.Group`).

- Compound: `Accordion`, `AlertDialog`, `Autocomplete`, `Avatar`, `Breadcrumb`, `Card`, `Checkbox`, `ChipFilter`, `Collapsible`, `Combobox`, `Command`, `ContextMenu`, `DataTable`, `DatePicker`, `Dialog`, `Drawer`, `Field`, `Fieldset`, `FilterBar`, `InputGroup`, `LoadMore`, `Menu`, `Menubar`, `Meter`, `NavigationMenu`, `OTPField`, `Pager`, `Pagination`, `PhoneInput`, `Popover`, `PreviewCard`, `Progress`, `Radio`, `SegmentedNav`, `Select`, `Sidebar`, `Skeleton`, `Stepper`, `Table`, `Tabs`, `TextareaGroup`, `Toast`, `Tooltip`.
- Direct: `ActionBar`, `ActionBarActions`, `ActionBarLabel`, `Alert`, `AnalyticsProvider`, `AvatarFallback`, `AvatarImage`, `AvatarRoot`, `Badge`, `Button`, `ButtonGroup`, `ButtonLink`, `CentralIcon`, `Chip`, `ChipFilterTrigger`, `FileUpload`, `Form`, `Input`, `Item`, `Loader`, `Logo`, `SecretInput`, `Separator`, `Shortcut`, `Switch`, `Textarea`, `Toggle`, `ToggleGroup`, `VisuallyHidden`.
- Chart namespace: `Chart`.
- Utilities and context: `FILTER_OPERATORS`, `PagerContext`, `createHandle`, `createRegistrationChannel`, `createRowActivationHook`, `createUrlBackedFiltersHook`, `formatDateTime`, `humanizeIdentifier`, `rejectionMessage`, `useCursorTablePagination`, `useFilters`, `useLoadMore`, `useLoadMoreContext`, `usePagerContext`, `usePaginationContext`.

### Compound components

```tsx
import { Dialog } from "@lightsparkdev/origin";

export function ExampleDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Title</Dialog.Title>
          <Dialog.Description>Body text</Dialog.Description>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

### Buttons and icons

`CentralIconName` lists the names accepted by `CentralIcon`. Icons default to
24px and inherit `currentColor` when you omit `color`.

```tsx
import { Button, CentralIcon } from "@lightsparkdev/origin";

export function CreateButton() {
  return (
    <Button
      variant="filled"
      size="default"
      leadingIcon={<CentralIcon name="IconPlusSmall" size={16} />}
    >
      Create
    </Button>
  );
}
```

### Charts

- Chart exports: `Bar`, `BarList`, `Composed`, `Funnel`, `Gauge`, `Line`, `Live`, `LiveDot`, `LiveValue`, `Pie`, `Sankey`, `Scatter`, `Sparkline`, `Split`, `StackedArea`, `Uptime`, `Waterfall`.

```tsx
import { Chart } from "@lightsparkdev/origin";

export function ExampleCharts({ nowSeconds }: { nowSeconds: number }) {
  const data = [
    { label: "Jan", completed: 12, pending: 5 },
    { label: "Feb", completed: 18, pending: 3 },
  ];
  const totals = [
    { name: "Completed", value: 30 },
    { name: "Pending", value: 8 },
  ];

  return (
    <>
      <Chart.Line data={data} xKey="label" dataKey="completed" />
      <Chart.Bar data={data} xKey="label" dataKey="completed" />
      <Chart.Pie data={totals} />
      <Chart.Sparkline data={data} dataKey="completed" />
      <Chart.StackedArea
        data={data}
        xKey="label"
        series={[{ key: "completed" }, { key: "pending" }]}
      />
      <Chart.Composed
        data={data}
        xKey="label"
        series={[
          { key: "completed", type: "bar" },
          { key: "pending", type: "line" },
        ]}
      />
      <Chart.Live
        data={[
          { time: nowSeconds - 1, value: 12 },
          { time: nowSeconds, value: 18 },
        ]}
        value={18}
      />
      <Chart.Gauge
        value={75}
        thresholds={[
          { upTo: 60, color: "var(--color-red-500)" },
          { upTo: 100, color: "var(--color-green-500)" },
        ]}
      />
      <Chart.BarList data={totals} />
    </>
  );
}
```

## Design tokens

Use Origin's CSS custom properties via `var()`:

- Spacing: `--spacing-xs`, `--spacing-sm`, `--spacing-md`, `--spacing-lg`, `--spacing-xl`, `--spacing-2xl`
- Corner radius: `--corner-radius-xs`, `--corner-radius-sm`, `--corner-radius-md`, `--corner-radius-lg`, `--corner-radius-round`
- Colors: `--surface-primary`, `--surface-secondary`, `--surface-hover`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--border-primary`, `--border-secondary`, `--border-critical`
- Typography: `--font-size-base`, `--font-family-sans`, `--font-weight-book`, `--font-weight-medium`, `--font-weight-bold`

## SCSS mixins

Available via `@use "pkg:@lightsparkdev/origin/tokens/mixins" as *;`:

- `@include smooth-corners($radius)` — border-radius helper
- `@include surface-with-hover($base)` — background with hover overlay
- `@include input-focus` — standard input focus state (border + shadow)
- `@include input-critical` — error state (red border + pink shadow)
- `@include button-reset` — strip default button styles
- `@include visually-hidden` — accessible screen-reader-only content
- `@include text-label` — standard label text style
