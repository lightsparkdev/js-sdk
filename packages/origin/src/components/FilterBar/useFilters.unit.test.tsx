import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  getDefaultFilterStates,
  type FilterDescriptor,
  type FilterStates,
} from "./filter-model";
import { useFilters, type UseFiltersOptions } from "./useFilters";

type TestFilterKey = "status" | "reason" | "createdAt";

const DESCRIPTORS = [
  {
    type: "enum",
    label: "Status",
    id: "status",
    isMulti: true,
    conflictsWith: ["reason"],
    options: [
      { label: "Active", value: "ACTIVE" },
      { label: "Closed", value: "CLOSED" },
    ],
  },
  { type: "string", label: "Reason", id: "reason" },
  { type: "date", label: "Created", id: "createdAt" },
] as const satisfies readonly FilterDescriptor<TestFilterKey>[];

function getDescriptor<TId extends TestFilterKey>(
  id: TId,
): Extract<(typeof DESCRIPTORS)[number], { id: TId }> {
  const descriptor = DESCRIPTORS.find((candidate) => candidate.id === id);
  if (!descriptor) {
    throw new Error(`No descriptor for ${id}`);
  }
  return descriptor as Extract<(typeof DESCRIPTORS)[number], { id: TId }>;
}

describe("useFilters (uncontrolled)", () => {
  it("keeps descriptor order by default regardless of application order", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("createdAt"));
    });
    act(() => {
      result.current.addFilter(getDescriptor("status"));
    });

    expect(result.current.appliedFilterIds).toEqual(["status", "createdAt"]);
  });

  it("keeps application order when explicitly requested", () => {
    const { result } = renderHook(() =>
      useFilters({
        descriptors: DESCRIPTORS,
        orderPolicy: "application",
      }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("createdAt"));
    });
    act(() => {
      result.current.addFilter(getDescriptor("status"));
    });

    expect(result.current.appliedFilterIds).toEqual(["createdAt", "status"]);
  });

  it("preserves application history across descriptor-policy transitions", () => {
    const { result, rerender } = renderHook(
      ({ orderPolicy }: { orderPolicy: "application" | "descriptor" }) => {
        const options: UseFiltersOptions<typeof DESCRIPTORS> =
          orderPolicy === "application"
            ? { descriptors: DESCRIPTORS, orderPolicy }
            : { descriptors: DESCRIPTORS, orderPolicy };
        return useFilters(options);
      },
      { initialProps: { orderPolicy: "application" as const } },
    );

    act(() => {
      result.current.addFilter(getDescriptor("createdAt"));
    });
    rerender({ orderPolicy: "descriptor" });
    act(() => {
      result.current.addFilter(getDescriptor("status"));
    });

    expect(result.current.appliedFilterIds).toEqual(["status", "createdAt"]);

    rerender({ orderPolicy: "application" });

    expect(result.current.appliedFilterIds).toEqual(["createdAt", "status"]);
  });

  it("appends an application-ordered filter after removal and re-addition", () => {
    const { result } = renderHook(() =>
      useFilters({
        descriptors: DESCRIPTORS,
        orderPolicy: "application",
      }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("status"));
    });
    act(() => {
      result.current.addFilter(getDescriptor("createdAt"));
    });
    act(() => {
      result.current.removeFilter("status");
    });
    act(() => {
      result.current.addFilter(getDescriptor("status"));
    });

    expect(result.current.appliedFilterIds).toEqual(["createdAt", "status"]);
  });

  it("removes conflicts and appends the newly applied filter deterministically", () => {
    const { result } = renderHook(() =>
      useFilters({
        descriptors: DESCRIPTORS,
        orderPolicy: "application",
      }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("reason"));
    });
    act(() => {
      result.current.addFilter(getDescriptor("createdAt"));
    });
    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });

    expect(result.current.appliedFilterIds).toEqual(["createdAt", "status"]);
    expect(result.current.states.reason.isApplied).toBe(false);
  });

  it("starts at defaults with nothing applied", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    expect(result.current.appliedCount).toBe(0);
    expect(result.current.signature).toBe("");
    expect(result.current.openEditorId).toBeNull();
  });

  it("addFilter applies empty and optionally opens the editor", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("reason"), { openEditor: true });
    });

    expect(result.current.states.reason.isApplied).toBe(true);
    expect(result.current.appliedCount).toBe(1);
    expect(result.current.signature).toBe("");
    expect(result.current.openEditorId).toBe("reason");
  });

  it("changes the signature only once a filter has a value", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("createdAt"), {
        openEditor: true,
      });
    });
    expect(result.current.signature).toBe("");

    act(() => {
      result.current.updateFilter("createdAt", {
        ...result.current.states.createdAt,
        start: new Date("2026-01-01T00:00:00.000Z"),
      });
    });
    expect(result.current.signature).toBe(
      "createdAt=2026-01-01T00%3A00%3A00.000Z%2C",
    );
  });

  it("reopens applied non-enum filters without replacing committed values", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );
    const start = new Date("2026-06-01T09:30:00.000Z");
    const end = new Date("2026-06-10T17:00:00.000Z");

    act(() => {
      result.current.updateFilter("reason", {
        type: "string",
        isApplied: true,
        value: "timeout",
      });
    });
    act(() => {
      result.current.updateFilter("createdAt", {
        type: "date",
        isApplied: true,
        start,
        end,
      });
    });

    const committedStates = result.current.states;
    for (const id of ["reason", "createdAt"] as const) {
      act(() => {
        result.current.addFilter(getDescriptor(id), { openEditor: true });
      });
      expect(result.current.states).toBe(committedStates);
      expect(result.current.openEditorId).toBe(id);
    }

    expect(result.current.states.reason).toEqual({
      type: "string",
      isApplied: true,
      value: "timeout",
    });
    expect(result.current.states.createdAt).toEqual({
      type: "date",
      isApplied: true,
      start,
      end,
    });
  });

  it("addFilter with enumValue applies the option through the shared transition", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });
    expect(result.current.signature).toBe("status=ACTIVE");

    // Multi-select: the same option toggles back off (applied-but-empty).
    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });
    expect(result.current.states.status.isApplied).toBe(true);
    expect(result.current.signature).toBe("");
  });

  it("enforces descriptor-declared conflicts on apply", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.updateFilter("reason", {
        type: "string",
        isApplied: true,
        value: "timeout",
      });
    });
    expect(result.current.states.reason.isApplied).toBe(true);

    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });

    expect(result.current.states.status.isApplied).toBe(true);
    expect(result.current.states.reason.isApplied).toBe(false);
  });

  it("removeFilter resets to default and closes that filter's editor", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("reason"), { openEditor: true });
    });
    act(() => {
      result.current.removeFilter("reason");
    });

    expect(result.current.states.reason.isApplied).toBe(false);
    expect(result.current.openEditorId).toBeNull();
  });

  it("clearFilters resets everything and closes editors", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });
    act(() => {
      result.current.addFilter(getDescriptor("reason"), {
        openEditor: true,
      });
    });
    act(() => {
      result.current.clearFilters();
    });

    expect(result.current.appliedCount).toBe(0);
    expect(result.current.signature).toBe("");
    expect(result.current.openEditorId).toBeNull();
  });

  it("setEditorOpen keeps at most one editor open", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS }),
    );

    act(() => {
      result.current.setEditorOpen("reason", true);
    });
    expect(result.current.openEditorId).toBe("reason");

    act(() => {
      result.current.setEditorOpen("createdAt", true);
    });
    expect(result.current.openEditorId).toBe("createdAt");

    // Closing a non-open editor is a no-op.
    act(() => {
      result.current.setEditorOpen("reason", false);
    });
    expect(result.current.openEditorId).toBe("createdAt");

    act(() => {
      result.current.setEditorOpen("createdAt", false);
    });
    expect(result.current.openEditorId).toBeNull();
  });
});

describe("useFilters (controlled)", () => {
  it("accepts and reports application order through the controlled seam", () => {
    const onStatesChange = vi.fn();
    const states = getDefaultFilterStates(DESCRIPTORS);
    states.status = {
      type: "enum",
      isApplied: true,
      appliedValues: ["ACTIVE"],
    };
    states.createdAt = {
      type: "date",
      isApplied: true,
      start: null,
      end: null,
    };
    const { result } = renderHook(() =>
      useFilters({
        descriptors: DESCRIPTORS,
        states,
        appliedFilterIds: ["createdAt", "status"],
        orderPolicy: "application",
        onStatesChange,
      }),
    );

    expect(result.current.appliedFilterIds).toEqual(["createdAt", "status"]);

    act(() => {
      result.current.removeFilter("createdAt");
    });

    expect(onStatesChange).toHaveBeenCalledWith(expect.any(Object), ["status"]);
  });

  it("reports transitions through onStatesChange without owning state", () => {
    const onStatesChange = vi.fn();
    const states = getDefaultFilterStates(DESCRIPTORS);
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS, states, onStatesChange }),
    );

    act(() => {
      result.current.addFilter(getDescriptor("status"), {
        enumValue: { label: "Active", value: "ACTIVE" },
      });
    });

    // The hook did not apply the transition itself...
    expect(result.current.states.status.isApplied).toBe(false);
    // ...it reported the next states to the owner.
    expect(onStatesChange).toHaveBeenCalledTimes(1);
    const nextStates = onStatesChange.mock.calls[0]![0] as FilterStates<
      typeof DESCRIPTORS
    >;
    expect(nextStates.status).toEqual({
      type: "enum",
      isApplied: true,
      appliedValues: ["ACTIVE"],
    });
  });

  it("reflects owner-driven states updates", () => {
    const initial = getDefaultFilterStates(DESCRIPTORS);
    const applied: FilterStates<typeof DESCRIPTORS> = {
      ...initial,
      reason: { type: "string", isApplied: true, value: "timeout" },
    };

    const { result, rerender } = renderHook(
      ({ states }: { states: FilterStates<typeof DESCRIPTORS> }) =>
        useFilters({
          descriptors: DESCRIPTORS,
          states,
          onStatesChange: () => {},
        }),
      { initialProps: { states: initial } },
    );
    expect(result.current.appliedCount).toBe(0);

    rerender({ states: applied });
    expect(result.current.appliedCount).toBe(1);
    expect(result.current.signature).toBe("reason=timeout");
  });
});

describe("useFilters empty-filter removal", () => {
  const DESCRIPTORS = [
    { type: "string", id: "reference", label: "Reference" },
    { type: "string", id: "code", label: "Code" },
  ] as const;

  it("removes a filter whose editor closes without a value", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS, discardEmptyFilters: true }),
    );

    act(() => {
      result.current.addFilter(DESCRIPTORS[0], { openEditor: true });
    });
    expect(result.current.appliedFilterIds).toEqual(["reference"]);

    act(() => {
      result.current.setEditorOpen("reference", false);
    });
    expect(result.current.appliedFilterIds).toEqual([]);
  });

  it("removes an empty filter when another filter's editor opens", () => {
    const { result } = renderHook(() =>
      useFilters({ descriptors: DESCRIPTORS, discardEmptyFilters: true }),
    );

    act(() => {
      result.current.addFilter(DESCRIPTORS[0], { openEditor: true });
    });
    act(() => {
      result.current.addFilter(DESCRIPTORS[1], { openEditor: true });
    });

    expect(result.current.appliedFilterIds).toEqual(["code"]);
    expect(result.current.openEditorId).toBe("code");
  });

  it("keeps a filter restored from outside while its editor is open", () => {
    const onStatesChange = vi.fn();
    const defaults = getDefaultFilterStates(DESCRIPTORS);
    const { result, rerender } = renderHook(
      ({ states }) =>
        useFilters({
          descriptors: DESCRIPTORS,
          discardEmptyFilters: true,
          states,
          onStatesChange,
        }),
      { initialProps: { states: defaults } },
    );

    act(() => {
      result.current.addFilter(DESCRIPTORS[0], { openEditor: true });
    });
    rerender({
      states: {
        ...defaults,
        reference: { type: "string", isApplied: true, value: "INV-42" },
      },
    });
    onStatesChange.mockClear();
    act(() => {
      result.current.setEditorOpen("reference", false);
    });

    expect(onStatesChange).not.toHaveBeenCalled();
  });
});
