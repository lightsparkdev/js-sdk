// Keep in sync with the TSX blocks in skills/origin/SKILL.md.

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
