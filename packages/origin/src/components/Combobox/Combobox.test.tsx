import { test, expect } from "@playwright/experimental-ct-react";
import {
  TestCombobox,
  TestComboboxLongList,
  TestComboboxMultiple,
  TestComboboxDisabled,
  TestComboboxDefaultValue,
  TestComboboxControlled,
  TestComboboxWithGroups,
  TestComboboxWithClear,
  TestComboboxWithClearClassNameCallback,
  TestComboboxChipPassThrough,
  TestComboboxChipsHeight,
  ConformanceInputWrapper,
  ConformanceActionButtons,
} from "./Combobox.test-stories";

test.describe("Combobox", () => {
  test.describe("focus outline", () => {
    test("keeps an app's global focus-visible outline off the bare input", async ({
      mount,
      page,
    }) => {
      await mount(<TestCombobox />);
      // Loaded after the component's styles, as a legacy app global is.
      await page.addStyleTag({
        content: "*:focus-visible { outline: 1px dashed red; }",
      });
      const input = page.getByPlaceholder("Select a fruit...");

      await input.focus();
      await expect(input).toHaveCSS("outline-style", "none");
    });

    test("outlines the wrapper on focus in forced colors", async ({
      mount,
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await mount(<TestCombobox />);
      const input = page.getByPlaceholder("Select a fruit...");

      await input.focus();
      await expect(input.locator("..")).toHaveCSS("outline-style", "solid");
    });

    test("outlines the wrapper around chips on focus in forced colors", async ({
      mount,
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await mount(<TestComboboxChipsHeight />);

      await page.getByPlaceholder("Select fruits...").focus();
      await expect(page.getByTestId("chips-wrapper")).toHaveCSS(
        "outline-style",
        "solid",
      );
    });
  });

  test.describe("Core", () => {
    test("has no accessibility violations", async ({ mount, page }) => {
      await mount(<TestCombobox />);
      const AxeBuilder = (await import("@axe-core/playwright")).default;
      const results = await new AxeBuilder({ page })
        .exclude("html")
        .disableRules([
          "landmark-one-main",
          "page-has-heading-one",
          "region",
          // Base UI Combobox pattern: trigger wraps focusable input
          "nested-interactive",
        ])
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("closes popup on item selection", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await page.getByRole("option", { name: "Apple" }).click();
      await expect(page.getByRole("listbox")).toBeHidden();
    });

    test("displays all options when opened", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await expect(page.getByRole("option", { name: "Apple" })).toBeVisible();
      await expect(page.getByRole("option", { name: "Cherry" })).toBeVisible();
      await expect(page.getByRole("option", { name: "Grape" })).toBeVisible();
    });

    test("keeps long-list scrolling on the list", async ({ mount, page }) => {
      const component = await mount(<TestComboboxLongList />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();

      const popup = page.getByTestId("combobox-long-list-popup");
      const listbox = page.getByTestId("combobox-long-list");
      await expect(listbox).toBeVisible();

      const state = await listbox.evaluate((list) => {
        const popup = document.querySelector(
          '[data-testid="combobox-long-list-popup"]',
        );
        const firstItem = list.querySelector('[role="option"]');

        if (!(popup instanceof HTMLElement)) {
          throw new Error("Combobox long-list popup is missing");
        }

        if (!(firstItem instanceof HTMLElement)) {
          throw new Error("Combobox list is missing option rows");
        }

        const listStyles = window.getComputedStyle(list);
        const popupStyles = window.getComputedStyle(popup);
        const itemStyles = window.getComputedStyle(firstItem);
        popup.scrollTop = popup.scrollHeight;
        list.scrollTop = list.scrollHeight;

        return {
          itemFlexShrink: itemStyles.flexShrink,
          popupMaxHeight: popupStyles.maxHeight,
          popupOverflowY: popupStyles.overflowY,
          popupHasScrollableOverflow: popup.scrollHeight > popup.clientHeight,
          popupCanScroll: popup.scrollTop > 0,
          listMaxHeight: listStyles.maxHeight,
          listOverflowY: listStyles.overflowY,
          listOverscrollBehaviorY: listStyles.overscrollBehaviorY,
          listScrollPaddingBlockEnd: listStyles.scrollPaddingBlockEnd,
          listScrollPaddingBlockStart: listStyles.scrollPaddingBlockStart,
          listHasScrollableOverflow: list.scrollHeight > list.clientHeight,
          listCanScroll: list.scrollTop > 0,
        };
      });

      expect(state.itemFlexShrink).toBe("0");
      expect(state.popupMaxHeight).toBe("none");
      expect(state.popupOverflowY).toBe("hidden");
      expect(state.popupHasScrollableOverflow).toBe(false);
      expect(state.popupCanScroll).toBe(false);
      expect(state.listMaxHeight).not.toBe("none");
      expect(state.listOverflowY).toBe("auto");
      expect(state.listOverscrollBehaviorY).toBe("contain");
      expect(
        Number.parseFloat(state.listScrollPaddingBlockStart),
      ).toBeGreaterThan(0);
      expect(
        Number.parseFloat(state.listScrollPaddingBlockEnd),
      ).toBeGreaterThan(0);
      expect(state.listHasScrollableOverflow).toBe(true);
      expect(state.listCanScroll).toBe(true);

      await expect(popup).toBeVisible();
      await expect(
        page.getByRole("option", { name: "Fruit 40" }),
      ).toBeVisible();
    });

    test("shows empty state when no matches", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await input.fill("xyz");
      await expect(page.getByText("No results found.")).toBeVisible();
    });

    test("respects prefers-reduced-motion", async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const component = await mount(<TestCombobox />);
      const icon = component.locator("svg").first();
      const transition = await icon.evaluate(
        (el) => window.getComputedStyle(el.parentElement!).transition,
      );
      expect(transition).toMatch(/none|all 0s/);
    });
  });

  test.describe("Keyboard", () => {
    test("Enter selects highlighted item", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(input).toHaveValue("Apple");
    });

    test("ArrowDown moves highlight down", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      const highlighted = page.locator("[data-highlighted]");
      await expect(highlighted).toContainText("Banana");
    });

    test("ArrowUp moves highlight up", async ({ mount, page }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowUp");
      const highlighted = page.locator("[data-highlighted]");
      await expect(highlighted).toContainText("Apple");
    });

    test("opens on input click and closes on Escape", async ({
      mount,
      page,
    }) => {
      const component = await mount(<TestCombobox />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();
    });
  });

  test.describe("multiple prop", () => {
    test("allows selecting multiple items", async ({ mount, page }) => {
      const component = await mount(<TestComboboxMultiple />);
      const input = component.getByPlaceholder("Select fruits...");

      await input.click();
      await page.getByRole("option", { name: "Apple" }).click();
      await page.getByRole("option", { name: "Banana" }).click();

      const apple = page.getByRole("option", { name: "Apple" });
      const banana = page.getByRole("option", { name: "Banana" });
      await expect(apple).toHaveAttribute("data-selected", "");
      await expect(banana).toHaveAttribute("data-selected", "");
    });

    test("renders chip children directly and removes through wrapped ChipRemove", async ({
      mount,
      page,
    }) => {
      await mount(<TestComboboxChipPassThrough />);
      const chip = page.getByTestId("combobox-chip");

      await expect(
        chip.locator("> [data-testid='chip-label-child']"),
      ).toHaveText("Apple");
      await expect(
        chip.locator("> [data-testid='remove-wrapper']"),
      ).toBeVisible();

      await page.getByRole("button", { name: "Remove Apple" }).click();
      await expect(chip).toBeHidden();
    });

    test("a one-row chip field matches the empty control height", async ({
      mount,
      page,
    }) => {
      const component = await mount(<TestComboboxChipsHeight />);
      const wrapper = page.getByTestId("chips-wrapper");
      await expect(wrapper).toHaveCSS("height", "36px");

      await component.getByPlaceholder("Select fruits...").click();
      await page.getByRole("option", { name: "Apple" }).click();

      await expect(
        page.getByRole("button", { name: "Remove Apple" }),
      ).toBeVisible();
      await expect(wrapper).toHaveCSS("height", "36px");
    });
  });

  test.describe("disabled prop", () => {
    test("disabled combobox cannot be opened", async ({ mount, page }) => {
      const component = await mount(<TestComboboxDisabled />);
      const input = component.getByPlaceholder("Disabled...");

      await input.click({ force: true });
      await expect(page.getByRole("listbox")).toBeHidden();
    });
  });

  test.describe("defaultValue prop", () => {
    test("selects specified item on mount", async ({ mount }) => {
      const component = await mount(<TestComboboxDefaultValue />);
      const input = component.getByPlaceholder("Select a fruit...");
      await expect(input).toHaveValue("Cherry");
    });
  });

  test.describe("controlled mode", () => {
    test("value/onValueChange controls selection", async ({ mount, page }) => {
      let lastValue: string | null = null;
      const component = await mount(
        <TestComboboxControlled onChange={(v) => (lastValue = v)} />,
      );
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await page.getByRole("option", { name: "Banana" }).click();
      expect(lastValue).toBe("Banana");
    });
  });

  test.describe("groups", () => {
    test("renders groups with labels", async ({ mount, page }) => {
      const component = await mount(<TestComboboxWithGroups />);
      const input = component.getByPlaceholder("Select a fruit...");

      await input.click();
      await expect(page.getByText("Common")).toBeVisible();
      await expect(page.getByText("Exotic")).toBeVisible();
    });
  });

  test.describe("clear button", () => {
    test("defaults to active visibility and clears selection on click", async ({
      mount,
      page,
    }) => {
      const component = await mount(<TestComboboxWithClear />);
      const input = component.getByPlaceholder("Select a fruit...");
      const clear = component.getByRole("button", {
        name: "Clear selection",
        includeHidden: true,
      });

      await expect(input).toHaveValue("Apple");
      await expect(clear).toHaveCSS("display", "none");

      await input.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await expect(clear).toBeVisible();
      await clear.click();
      await expect(input).toHaveValue("");
    });

    test("always clear remains visible while clearable", async ({ mount }) => {
      const component = await mount(
        <TestComboboxWithClear visibility="always" />,
      );
      const input = component.getByPlaceholder("Select a fruit...");
      const clear = component.getByRole("button", { name: "Clear selection" });

      await expect(input).toHaveValue("Apple");
      await expect(clear).toBeVisible();
      await expect(clear).not.toHaveAttribute("visibility", "always");
      await expect(clear).not.toHaveAttribute(
        "data-clear-visibility",
        "always",
      );
      await clear.click();
      await expect(input).toHaveValue("");
      await expect(clear).toBeHidden();
    });

    test("preserves Base UI stateful clear className callback", async ({
      mount,
    }) => {
      const component = await mount(<TestComboboxWithClearClassNameCallback />);
      const clear = component.getByRole("button", { name: "Clear selection" });

      await expect(clear).toHaveClass(/clear-closed/);
    });

    test("active clear is hidden at rest and appears while focused or open", async ({
      mount,
      page,
    }) => {
      const component = await mount(
        <TestComboboxWithClear visibility="active" />,
      );
      const input = component.getByPlaceholder("Select a fruit...");
      const wrapper = page.getByTestId("combobox-clear-wrapper");
      const clear = component.getByRole("button", {
        name: "Clear selection",
        includeHidden: true,
      });

      const restingPadding = await wrapper.evaluate((element) =>
        Number.parseFloat(window.getComputedStyle(element).paddingRight),
      );

      await expect(input).toHaveValue("Apple");
      await expect(clear).toHaveCSS("display", "none");
      await expect(
        component.getByRole("button", { name: "Clear selection" }),
      ).toBeHidden();

      await input.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await expect(clear).toBeVisible();

      const activePadding = await wrapper.evaluate((element) =>
        Number.parseFloat(window.getComputedStyle(element).paddingRight),
      );
      expect(activePadding).toBeGreaterThan(restingPadding);

      await clear.click();
      await expect(input).toHaveValue("");
    });

    test("omitting Clear does not render the clear affordance", async ({
      mount,
    }) => {
      const component = await mount(<TestCombobox />);

      await expect(
        component.getByRole("button", {
          name: "Clear selection",
          includeHidden: true,
        }),
      ).toHaveCount(0);
    });
  });

  test.describe("Conformance (slot compatibility)", () => {
    test.describe("InputWrapper", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceInputWrapper data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceInputWrapper className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });

      test("forwards style", async ({ mount, page }) => {
        await mount(<ConformanceInputWrapper style={{ color: "green" }} />);
        await expect(page.getByTestId("test-root")).toHaveCSS(
          "color",
          "rgb(0, 128, 0)",
        );
      });
    });

    test.describe("ActionButtons", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceActionButtons data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceActionButtons className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    // ItemText tests skipped - requires popup to be visible in DOM
    // The component itself follows slot pattern, but testing requires complex setup

    // ChipText tests skipped - requires multi-select chips to render
    // The component itself follows slot pattern, but testing requires complex setup
  });
});
