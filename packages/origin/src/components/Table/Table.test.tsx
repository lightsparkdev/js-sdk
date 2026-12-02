import { test, expect } from "@playwright/experimental-ct-react";
import {
  BasicTable,
  SortableTable,
  AlignedTable,
  SortableAlignedTable,
  LoadingTable,
  LoadingSortableHeaderTable,
  DescriptionTable,
  FooterTable,
  CompactFooterTable,
  ClickableRowTable,
  FixedLayoutWrapWords,
} from "./Table.test-stories";

test.describe("Table", () => {
  test.describe("Basic", () => {
    test("renders table with data", async ({ mount }) => {
      const component = await mount(<BasicTable />);

      // Check data is visible
      await expect(component.locator("text=Alice Johnson")).toBeVisible();
      await expect(component.locator("text=bob@example.com")).toBeVisible();
    });

    test("retains fixed layout for direct Table consumers", async ({
      mount,
      page,
    }) => {
      await mount(<BasicTable />);

      await expect(page.locator("table")).toHaveCSS("table-layout", "fixed");
    });
  });

  test.describe("Word wrapping", () => {
    test("wraps between words in a fixed layout, and splits only a word wider than its column", async ({
      mount,
      page,
    }) => {
      await mount(<FixedLayoutWrapWords />);

      const layout = await page.locator("table").evaluate((table) => {
        const linesOf = (text: Text, start: number, end: number) => {
          const range = document.createRange();
          range.setStart(text, start);
          range.setEnd(text, end);
          return new Set(
            [...range.getClientRects()].map((rect) => Math.round(rect.top)),
          ).size;
        };
        const cells = [...table.querySelectorAll("td[data-wrap='words']")];
        return cells.map((cell) => {
          const text = cell.firstChild;
          if (!(text instanceof Text)) throw new Error("Expected a text node");
          const words = [...text.data.matchAll(/\S+/g)];
          return {
            lines: linesOf(text, 0, text.data.length),
            wordLines: words.map((word) =>
              linesOf(text, word.index, word.index + word[0].length),
            ),
            overflow: cell.scrollWidth - cell.clientWidth,
          };
        });
      });

      const [name, longWord] = layout;
      expect(name?.lines).toBeGreaterThan(1);
      expect(name?.wordLines).toEqual([1, 1, 1]);
      expect(longWord?.lines).toBeGreaterThan(1);
      expect(longWord?.overflow).toBeLessThanOrEqual(0);
    });
  });

  test.describe("Border model", () => {
    // DES-77: the collapsed border model makes Chromium snap the 0.5px
    // hairline borders to a whole device pixel (double-weight edges) and
    // detaches borders from sticky header cells. Table owns the separate
    // model; these tests pin it.
    test("uses the separate border model with zero spacing", async ({
      mount,
      page,
    }) => {
      await mount(<BasicTable />);

      const model = await page.locator("table").evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          borderCollapse: style.borderCollapse,
          borderSpacing: style.borderSpacing,
        };
      });

      expect(model.borderCollapse).toBe("separate");
      // Chromium serializes equal horizontal/vertical spacing as one value.
      expect(model.borderSpacing).toBe("0px");
    });

    test("header and body cells draw bottom-only borders", async ({
      mount,
      page,
    }) => {
      await mount(<BasicTable />);

      const readBorders = (el: Element) => {
        const style = getComputedStyle(el);
        return {
          top: parseFloat(style.borderTopWidth),
          right: parseFloat(style.borderRightWidth),
          bottom: parseFloat(style.borderBottomWidth),
          left: parseFloat(style.borderLeftWidth),
        };
      };

      // Under `separate`, adjacent borders no longer merge — bottom-only
      // borders are what keeps edges from doubling.
      const headerBorders = await page
        .locator("thead th")
        .first()
        .evaluate(readBorders);
      expect(headerBorders.bottom).toBeGreaterThan(0);
      expect(headerBorders.top).toBe(0);
      expect(headerBorders.left).toBe(0);
      expect(headerBorders.right).toBe(0);

      const cellBorders = await page
        .locator("tbody td")
        .first()
        .evaluate(readBorders);
      expect(cellBorders.bottom).toBeGreaterThan(0);
      expect(cellBorders.top).toBe(0);
      expect(cellBorders.left).toBe(0);
      expect(cellBorders.right).toBe(0);
    });

    test("last row drops its bottom border", async ({ mount, page }) => {
      // FooterTable marks its final row with the `last` prop.
      await mount(<FooterTable />);

      const lastRowBottom = await page
        .locator("tbody tr")
        .last()
        .locator("td")
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).borderBottomWidth));

      expect(lastRowBottom).toBe(0);
    });
  });

  test.describe("Sorting", () => {
    test("clicking sortable header toggles sort", async ({ mount }) => {
      const component = await mount(<SortableTable />);

      const nameHeader = component.locator("th").filter({ hasText: "Name" });

      // Initial state - no sort
      await expect(nameHeader).not.toHaveAttribute("data-sorted");

      // Click to sort ascending
      await nameHeader.click();
      await expect(nameHeader).toHaveAttribute("data-sorted", "asc");

      // Click to sort descending
      await nameHeader.click();
      await expect(nameHeader).toHaveAttribute("data-sorted", "desc");

      // Click to clear sort
      await nameHeader.click();
      await expect(nameHeader).not.toHaveAttribute("data-sorted");
    });

    test("non-sortable column has no sort indicator", async ({ mount }) => {
      const component = await mount(<SortableTable />);

      const roleHeader = component.locator("th").filter({ hasText: "Role" });

      // Should not have sortable attribute
      await expect(roleHeader).not.toHaveAttribute("data-sortable");
    });
  });

  test.describe("Alignment", () => {
    test("right-aligned cells have correct data attribute", async ({
      mount,
    }) => {
      const component = await mount(<AlignedTable />);

      // Status column should be right-aligned
      const statusHeader = component
        .locator("th")
        .filter({ hasText: "Status" });
      await expect(statusHeader).toHaveAttribute("data-align", "right");
    });

    test("sort icon position respects alignment", async ({ mount }) => {
      const component = await mount(<SortableAlignedTable />);

      // Left-aligned Name column: label should come before icon
      const nameHeader = component.locator("th").filter({ hasText: "Name" });
      const nameContent = nameHeader.locator("span").first();
      const nameText = await nameContent.textContent();
      // For left-aligned, text should start with "Name" (icon after)
      expect(nameText?.startsWith("Name")).toBe(true);

      // Right-aligned Status column: icon should come before label
      const statusHeader = component
        .locator("th")
        .filter({ hasText: "Status" });
      const statusContent = statusHeader.locator("span").first();
      const statusText = await statusContent.textContent();
      // For right-aligned, text should end with "Status" (icon before)
      expect(statusText?.endsWith("Status")).toBe(true);
    });
  });

  test.describe("Loading", () => {
    test("loading cells have loading attribute", async ({ mount }) => {
      const component = await mount(<LoadingTable />);

      // Find cells with loading state
      const loadingCells = component.locator('[data-loading="true"]');
      await expect(loadingCells.first()).toBeVisible();
    });

    test("loading sortable header is non-interactive", async ({
      mount,
      page,
    }) => {
      const component = await mount(<LoadingSortableHeaderTable />);
      const header = component.locator("th").first();

      await expect(header).not.toHaveAttribute("tabindex");
      await expect(header).not.toHaveAttribute("aria-sort");
      await expect(header).not.toHaveAttribute("data-sortable");
      await expect(header).not.toHaveAttribute("data-sorted");
      await expect(header).toHaveCSS("pointer-events", "none");

      await header.click({ force: true });
      await header.press("Enter");
      await header.press("Space");

      await expect(component.getByTestId("sort-count")).toHaveText("0");
      await page.keyboard.press("Tab");
      await expect(header).not.toBeFocused();
    });
  });

  test.describe("Cell Content", () => {
    test("renders label and description", async ({ mount }) => {
      const component = await mount(<DescriptionTable />);

      // Check name and email are visible
      await expect(component.locator("text=Alice Johnson")).toBeVisible();
      await expect(component.locator("text=alice@example.com")).toBeVisible();
    });
  });

  test.describe("Footer", () => {
    test("renders footer content", async ({ mount }) => {
      const component = await mount(<FooterTable />);

      await expect(component.locator("text=Showing 1–5 of 20")).toBeVisible();
    });

    test("footer supports navigation role and aria-label", async ({
      mount,
    }) => {
      const component = await mount(<FooterTable />);

      const footer = component.locator('[role="navigation"]');
      await expect(footer).toBeVisible();
      await expect(footer).toHaveAttribute("aria-label", "Table pagination");
    });

    test("compact footer renders at reduced height", async ({ mount }) => {
      const component = await mount(<CompactFooterTable />);

      const footer = component.locator('[role="navigation"]');
      await expect(footer).toHaveAttribute("data-size", "compact");
    });
  });

  test.describe("Keyboard Navigation", () => {
    test("sortable headers respond to keyboard", async ({ mount, page }) => {
      const component = await mount(<SortableTable />);

      const nameHeader = component.locator("th").filter({ hasText: "Name" });

      // Focus and press Enter to sort
      await nameHeader.focus();
      await page.keyboard.press("Enter");
      await expect(nameHeader).toHaveAttribute("data-sorted", "asc");

      // Press Space to toggle to descending
      await page.keyboard.press("Space");
      await expect(nameHeader).toHaveAttribute("data-sorted", "desc");
    });
  });

  test.describe("Clickable Rows", () => {
    test("rows with onClick are focusable", async ({ mount }) => {
      const component = await mount(<ClickableRowTable />);

      const firstRow = component.locator("tbody tr").first();
      await expect(firstRow).toHaveAttribute("tabindex", "0");
    });

    test("Enter key triggers onClick", async ({ mount, page }) => {
      const component = await mount(<ClickableRowTable />);

      const firstRow = component.locator("tbody tr").first();
      await firstRow.focus();
      await page.keyboard.press("Enter");

      await expect(component.locator('[data-testid="clicked-row"]')).toHaveText(
        "Alice Johnson",
      );
    });

    test("Space key triggers onClick", async ({ mount, page }) => {
      const component = await mount(<ClickableRowTable />);

      const secondRow = component.locator("tbody tr").nth(1);
      await secondRow.focus();
      await page.keyboard.press("Space");

      await expect(component.locator('[data-testid="clicked-row"]')).toHaveText(
        "Bob Smith",
      );
    });

    test("non-clickable rows are not focusable", async ({ mount }) => {
      const component = await mount(<BasicTable />);

      const firstRow = component.locator("tbody tr").first();
      await expect(firstRow).not.toHaveAttribute("tabindex");
    });

    // Edge cases (child bubbling, consumer onKeyDown) tested in Table.unit.test.tsx
    // Playwright CT has issues with keyboard events on <tr> elements
  });
});
