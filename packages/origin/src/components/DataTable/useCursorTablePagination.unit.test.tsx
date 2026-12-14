import { render, renderHook } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it } from "vitest";
import { useCursorTablePagination } from "./useCursorTablePagination";

describe("useCursorTablePagination", () => {
  it("opens on a restored page and goes back to page one from it", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10, 25],
        initialPage: { page: 3, cursor: "cursor-2" },
        initialPageSize: 25,
      }),
    );

    expect(result.current.currentPage).toBe(3);
    expect(result.current.request).toEqual({
      pageSize: 25,
      cursor: "cursor-2",
    });
    expect(result.current.canGoPrevious).toBe(true);

    act(() => result.current.goNext("cursor-3"));
    expect(result.current.currentPage).toBe(4);
    act(() => result.current.goPrevious());
    expect(result.current.currentPage).toBe(3);
    expect(result.current.request.cursor).toBe("cursor-2");

    act(() => result.current.goPrevious());
    expect(result.current.currentPage).toBe(1);
    expect(result.current.request.cursor).toBeNull();
  });

  it("opens a new scope on the page it's given, keeping the page size", () => {
    let scopeKey = "status:open";
    let initialPage: { page: number; cursor: string } | undefined;
    const { result, rerender } = renderHook(() =>
      useCursorTablePagination({
        scopeKey,
        pageSizeOptions: [10, 25],
        initialPage,
      }),
    );
    act(() => result.current.setPageSize(25));

    scopeKey = "status:failed";
    initialPage = { page: 2, cursor: "failed-cursor-1" };
    rerender();

    expect(result.current.currentPage).toBe(2);
    expect(result.current.request).toEqual({
      pageSize: 25,
      cursor: "failed-cursor-1",
    });

    scopeKey = "status:all";
    initialPage = undefined;
    rerender();
    expect(result.current.currentPage).toBe(1);
  });

  it("ignores a restored page it can't use", () => {
    for (const initialPage of [
      { page: 1, cursor: "cursor-0" },
      { page: 2.5, cursor: "cursor-1" },
      { page: 2, cursor: "" },
    ]) {
      const { result } = renderHook(() =>
        useCursorTablePagination({
          scopeKey: "accounts",
          pageSizeOptions: [10, 25],
          initialPage,
        }),
      );
      expect(result.current.currentPage).toBe(1);
    }
  });

  it("restores a page size on the first page too, if it's an option", () => {
    const render = (initialPageSize: number) =>
      renderHook(() =>
        useCursorTablePagination({
          scopeKey: "accounts",
          pageSizeOptions: [10, 25],
          initialPageSize,
        }),
      ).result.current;

    expect(render(25).request).toEqual({ pageSize: 25, cursor: null });
    expect(render(25).currentPage).toBe(1);
    expect(render(50).request.pageSize).toBe(10);
  });

  it("exposes provider-neutral request and navigation state", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10, 25],
      }),
    );

    expect(result.current.request).toEqual({ pageSize: 10, cursor: null });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.pageSizeOptions).toEqual([10, 25]);
    expect(result.current.canGoPrevious).toBe(false);
  });

  it("returns the first-page request synchronously when scope changes", () => {
    const snapshots: ScopeSnapshot[] = [];
    const { rerender } = render(
      <ScopeHarness scopeKey="accounts" snapshots={snapshots} />,
    );

    act(() => snapshots.at(-1)?.controller.goNext("accounts-cursor-1"));
    expect(snapshots.at(-1)).toMatchObject({
      scopeKey: "accounts",
      request: { pageSize: 10, cursor: "accounts-cursor-1" },
      currentPage: 2,
    });

    rerender(<ScopeHarness scopeKey="customers" snapshots={snapshots} />);

    const customerSnapshots = snapshots.filter(
      (snapshot) => snapshot.scopeKey === "customers",
    );
    expect(customerSnapshots.length).toBeGreaterThan(0);
    expect(customerSnapshots[0]).toMatchObject({
      request: { pageSize: 10, cursor: null },
      currentPage: 1,
      canGoPrevious: false,
    });
    for (const snapshot of customerSnapshots) {
      expect(snapshot.request.cursor).toBeNull();
      expect(snapshot.currentPage).toBe(1);
    }
  });

  it("resets the cursor space when page size changes", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10, 25],
      }),
    );

    act(() => result.current.goNext("cursor-1"));
    act(() => result.current.setPageSize(25));

    expect(result.current.request).toEqual({ pageSize: 25, cursor: null });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.canGoPrevious).toBe(false);
  });

  it("coalesces rapid next calls from the same page", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10],
      }),
    );

    act(() => {
      result.current.goNext("cursor-1");
      result.current.goNext("cursor-1");
    });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.request.cursor).toBe("cursor-1");
  });

  it("preserves backward and forward cursors", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10],
      }),
    );

    act(() => result.current.goNext("cursor-1"));
    act(() => result.current.goNext("cursor-2"));
    expect(result.current.request).toEqual({
      pageSize: 10,
      cursor: "cursor-2",
    });

    act(() => result.current.goPrevious());
    expect(result.current.request.cursor).toBe("cursor-1");

    act(() => result.current.goNext("cursor-2"));
    expect(result.current.request.cursor).toBe("cursor-2");
    expect(result.current.currentPage).toBe(3);
  });

  it("stops previous navigation at page one", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10],
      }),
    );

    act(() => result.current.goPrevious());

    expect(result.current.currentPage).toBe(1);
    expect(result.current.request.cursor).toBeNull();
  });

  it("reset starts a fresh first-page cursor space", () => {
    const { result } = renderHook(() =>
      useCursorTablePagination({
        scopeKey: "accounts",
        pageSizeOptions: [10],
      }),
    );

    act(() => result.current.goNext("cursor-1"));
    act(() => result.current.reset());

    expect(result.current.request).toEqual({ pageSize: 10, cursor: null });
    expect(result.current.currentPage).toBe(1);
  });
});

interface ScopeSnapshot {
  scopeKey: string;
  request: { pageSize: number; cursor: string | null };
  currentPage: number;
  canGoPrevious: boolean;
  controller: ReturnType<typeof useCursorTablePagination>;
}

function ScopeHarness({
  scopeKey,
  snapshots,
}: {
  scopeKey: string;
  snapshots: ScopeSnapshot[];
}) {
  const controller = useCursorTablePagination({
    scopeKey,
    pageSizeOptions: [10, 25],
  });
  snapshots.push({
    scopeKey,
    request: controller.request,
    currentPage: controller.currentPage,
    canGoPrevious: controller.canGoPrevious,
    controller,
  });
  return null;
}
