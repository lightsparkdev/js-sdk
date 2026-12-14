import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FilterBar } from "./";
import type { FilterDescriptor } from "./filter-model";
import { useFilters } from "./useFilters";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

const DESCRIPTORS = [
  {
    type: "enum",
    id: "direction",
    label: "Direction",
    pinned: true,
    options: [
      { label: "Credit", value: "CREDIT" },
      { label: "Debit", value: "DEBIT" },
    ],
  },
  {
    type: "enum",
    id: "status",
    label: "Status",
    pinned: true,
    options: [
      { label: "Completed", value: "COMPLETED" },
      { label: "Failed", value: "FAILED" },
    ],
  },
  { type: "string", id: "reference", label: "Reference", pinned: true },
  { type: "string", id: "customer", label: "Customer" },
] as const satisfies readonly FilterDescriptor<string>[];

const ALL_PINNED = DESCRIPTORS.slice(0, 3);

function Harness({
  descriptors,
}: {
  descriptors: readonly FilterDescriptor<string>[];
}) {
  const model = useFilters({ descriptors });
  return (
    <>
      <FilterBar.Root model={model} />
      <div data-testid="signature">{model.signature}</div>
      <div data-testid="applied">{model.appliedCount}</div>
    </>
  );
}

function pillOrder() {
  return Array.from(document.querySelectorAll("[data-filter-id]")).map(
    (element) => element.getAttribute("data-filter-id"),
  );
}

describe("FilterBar pinned filters", () => {
  it("shows pinned filters on load without applying them", () => {
    render(<Harness descriptors={DESCRIPTORS} />);

    for (const label of ["Direction", "Status", "Reference"]) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }
    expect(screen.getByTestId("signature").textContent).toBe("");
    expect(screen.getByTestId("applied").textContent).toBe("0");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Customer"]);
  });

  it("applies a value picked from a pinned pill without moving it", () => {
    render(<Harness descriptors={DESCRIPTORS} />);

    fireEvent.click(screen.getByRole("button", { name: "Status" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Failed" }));

    expect(
      screen.getByRole("button", { name: "Remove filter Status is Failed" }),
    ).toBeTruthy();
    expect(screen.getByTestId("signature").textContent).toBe("status=FAILED");
    expect(pillOrder()).toEqual(["direction", "status", "reference"]);
  });

  it("returns a dismissed pinned filter to its empty pill", () => {
    render(<Harness descriptors={DESCRIPTORS} />);
    fireEvent.click(screen.getByRole("button", { name: "Status" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Failed" }));

    fireEvent.click(
      screen.getByRole("button", { name: "Remove filter Status is Failed" }),
    );

    expect(screen.getByRole("button", { name: "Status" })).toBeTruthy();
    expect(screen.getByTestId("signature").textContent).toBe("");
  });

  it("returns a pinned text filter closed without a value to its empty pill", () => {
    render(<Harness descriptors={DESCRIPTORS} />);

    fireEvent.click(screen.getByRole("button", { name: "Reference" }));
    const editor = screen.getByRole("textbox", { name: "Reference" });
    fireEvent.change(editor, { target: { value: "INV-42" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(screen.getByTestId("signature").textContent).toBe(
      "reference=INV-42",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove filter Reference is INV-42",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reference" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Apply" }),
    );

    expect(screen.getByRole("button", { name: "Reference" })).toBeTruthy();
    expect(screen.getByTestId("applied").textContent).toBe("0");
  });

  it("drops the add button when every filter is pinned", () => {
    render(<Harness descriptors={ALL_PINNED} />);

    expect(screen.queryByRole("button", { name: "Filter" })).toBeNull();
    expect(pillOrder()).toEqual(["direction", "status", "reference"]);
  });
});
