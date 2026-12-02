import { test, expect } from "@playwright/experimental-ct-react";
import AxeBuilder from "@axe-core/playwright";
import { resolveTokenColor } from "@test-utils/resolveTokenColor";
import {
  Default,
  TrailingAddon,
  LeadingAndTrailing,
  CapAddon,
  TrailingCap,
  CapWithButton,
  CapWithIconButton,
  WithText,
  WithButton,
  WithIconOnlyButton,
  WithOutlineButton,
  WithSelectTrigger,
  WithOutlineSelectTrigger,
  WithSpinner,
  Disabled,
  DisabledWithButton,
  Invalid,
  InputOnly,
  WithField,
  WithFieldInvalid,
  Controlled,
  ConformanceRoot,
  ConformanceAddon,
  ConformanceInput,
  ConformanceButton,
  ConformanceSelectTrigger,
  ConformanceText,
  ConformanceCap,
} from "./InputGroup.test-stories";

const axeConfig = {
  rules: {
    "landmark-one-main": { enabled: false },
    "page-has-heading-one": { enabled: false },
    region: { enabled: false },
    // Field description/error text contrast is a known token issue,
    // not specific to InputGroup. Tracked separately.
    "color-contrast": { enabled: false },
  },
};

test.describe("InputGroup", () => {
  test.describe("focus outline", () => {
    test("keeps an app's global focus-visible outline off the bare input", async ({
      mount,
      page,
    }) => {
      await mount(<Default />);
      // Loaded after the component's styles, as a legacy app global is.
      await page.addStyleTag({
        content: "*:focus-visible { outline: 1px dashed red; }",
      });
      const input = page.getByPlaceholder("Search...");

      await input.focus();
      await expect(input).toHaveCSS("outline-style", "none");
    });

    test("outlines the group on focus in forced colors", async ({
      mount,
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await mount(<Default />);
      const input = page.getByPlaceholder("Search...");

      await input.focus();
      await expect(input.locator("..")).toHaveCSS("outline-style", "solid");
    });
  });

  // ---------------------------------------------------------------------------
  // Accessibility
  // ---------------------------------------------------------------------------
  test.describe("Accessibility", () => {
    test("default has no violations", async ({ mount, page }) => {
      await mount(<Default />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("with button has no violations", async ({ mount, page }) => {
      await mount(<WithButton />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("with icon-only button has no violations", async ({ mount, page }) => {
      await mount(<WithIconOnlyButton />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("disabled has no violations", async ({ mount, page }) => {
      await mount(<Disabled />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("with field has no violations", async ({ mount, page }) => {
      await mount(<WithField />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("with field invalid has no violations", async ({ mount, page }) => {
      await mount(<WithFieldInvalid />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("cap with button has no violations", async ({ mount, page }) => {
      await mount(<CapWithButton />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("cap with icon button has no violations", async ({ mount, page }) => {
      await mount(<CapWithIconButton />);
      const results = await new AxeBuilder({ page })
        .options(axeConfig)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  test.describe("Rendering", () => {
    test("renders input with placeholder", async ({ mount, page }) => {
      await mount(<Default />);
      await expect(page.getByPlaceholder("Search...")).toBeVisible();
    });

    test("renders with leading addon", async ({ mount, page }) => {
      await mount(<Default />);
      const root = page.locator("[data-input-group]");
      // Addon is the first child, input is second
      const addon = root.locator("[data-input-group-addon]").first();
      await expect(addon).toBeVisible();
    });

    test("renders with trailing addon", async ({ mount, page }) => {
      await mount(<TrailingAddon />);
      const root = page.locator("[data-input-group]");
      const addon = root.locator("[data-input-group-addon]").first();
      await expect(addon).toBeVisible();
    });

    test("renders with both leading and trailing addons", async ({
      mount,
      page,
    }) => {
      await mount(<LeadingAndTrailing />);
      const root = page.locator("[data-input-group]");
      const addons = root.locator("[data-input-group-addon]");
      await expect(addons).toHaveCount(2);
    });

    test("renders cap", async ({ mount, page }) => {
      await mount(<CapAddon />);
      const cap = page.locator("[data-input-group-cap]");
      await expect(cap).toBeVisible();
      await expect(cap).toContainText("https://");
    });

    test("renders trailing cap", async ({ mount, page }) => {
      await mount(<TrailingCap />);
      const cap = page.locator("[data-input-group-cap]");
      await expect(cap).toBeVisible();
      await expect(cap).toContainText("USD");
    });

    test("renders cap with button", async ({ mount, page }) => {
      await mount(<CapWithButton />);
      const cap = page.locator("[data-input-group-cap]");
      await expect(cap).toBeVisible();
      const button = cap.getByRole("button", { name: "Copy" });
      await expect(button).toBeVisible();
    });

    test("renders cap with icon button", async ({ mount, page }) => {
      await mount(<CapWithIconButton />);
      const cap = page.locator("[data-input-group-cap]");
      await expect(cap).toBeVisible();
      const button = cap.getByRole("button", { name: "Search" });
      await expect(button).toBeVisible();
    });

    test("renders text part", async ({ mount, page }) => {
      await mount(<WithText />);
      const texts = page.locator("[data-input-group-text]");
      await expect(texts).toHaveCount(2);
      await expect(texts.first()).toContainText("$");
      await expect(texts.last()).toContainText("USD");
    });

    test("renders button", async ({ mount, page }) => {
      await mount(<WithButton />);
      const button = page.getByRole("button", { name: "Search" });
      await expect(button).toBeVisible();
    });

    test("renders outline button variant", async ({ mount, page }) => {
      await mount(<WithOutlineButton />);
      const button = page.getByRole("button", { name: "Search" });
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute("data-variant", "outline");
    });

    test("ghost button is default variant", async ({ mount, page }) => {
      await mount(<WithButton />);
      const button = page.getByRole("button", { name: "Search" });
      await expect(button).toHaveAttribute("data-variant", "ghost");
    });

    test("renders ghost select trigger", async ({ mount, page }) => {
      await mount(<WithSelectTrigger />);
      const trigger = page.locator("[data-input-group-select-trigger]");
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute("data-variant", "ghost");
    });

    test("renders outline select trigger", async ({ mount, page }) => {
      await mount(<WithOutlineSelectTrigger />);
      const trigger = page.locator("[data-input-group-select-trigger]");
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute("data-variant", "outline");
    });

    test("select trigger shows label text", async ({ mount, page }) => {
      await mount(<WithSelectTrigger />);
      const trigger = page.locator("[data-input-group-select-trigger]");
      await expect(trigger).toContainText("Label");
    });

    test("renders spinner addon", async ({ mount, page }) => {
      await mount(<WithSpinner />);
      const spinner = page.getByTestId("spinner");
      await expect(spinner).toBeVisible();
    });

    test("renders input only (no addons)", async ({ mount, page }) => {
      await mount(<InputOnly />);
      const root = page.locator("[data-input-group]");
      await expect(root).toBeVisible();
      await expect(page.getByPlaceholder("Plain input group")).toBeVisible();
    });
  });

  // ---------------------------------------------------------------------------
  // Interaction
  // ---------------------------------------------------------------------------
  test.describe("Interaction", () => {
    test("can type in input", async ({ mount, page }) => {
      await mount(<Default />);
      const input = page.getByPlaceholder("Search...");
      await input.fill("hello world");
      await expect(input).toHaveValue("hello world");
    });

    test("controlled input reflects external state", async ({
      mount,
      page,
    }) => {
      await mount(<Controlled />);
      const input = page.getByPlaceholder("Type here");
      const value = page.getByTestId("value");

      await expect(value).toHaveText("");
      await input.fill("Hello");
      await expect(value).toHaveText("Hello");
    });
  });

  // ---------------------------------------------------------------------------
  // Keyboard
  // ---------------------------------------------------------------------------
  test.describe("Keyboard", () => {
    test("Tab focuses the input", async ({ mount, page }) => {
      await mount(<Default />);
      const input = page.getByPlaceholder("Search...");

      await expect(input).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(input).toBeFocused();
    });

    test("Tab moves from input to button", async ({ mount, page }) => {
      await mount(<WithButton />);
      const input = page.getByPlaceholder("Search...");
      const button = page.getByRole("button", { name: "Search" });

      await expect(input).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(input).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
    });

    test("Tab moves from input to button inside cap", async ({
      mount,
      page,
    }) => {
      await mount(<CapWithButton />);
      const input = page.getByPlaceholder("Enter value...");
      const button = page.getByRole("button", { name: "Copy" });

      await expect(input).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(input).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
    });

    test("disabled input is not focusable via Tab", async ({ mount, page }) => {
      await mount(<Disabled />);
      const input = page.getByPlaceholder("Search...");

      await expect(input).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(input).not.toBeFocused();
    });
  });

  // ---------------------------------------------------------------------------
  // States
  // ---------------------------------------------------------------------------
  test.describe("States", () => {
    test("disabled root has data-disabled attribute", async ({
      mount,
      page,
    }) => {
      await mount(<Disabled />);
      const root = page.locator("[data-input-group]");
      await expect(root).toHaveAttribute("data-disabled", "");
    });

    test("disabled input is disabled", async ({ mount, page }) => {
      await mount(<Disabled />);
      const input = page.getByPlaceholder("Search...");
      await expect(input).toBeDisabled();
    });

    test("disabled button inherits disabled from root", async ({
      mount,
      page,
    }) => {
      await mount(<DisabledWithButton />);
      const button = page.getByRole("button", { name: "Search" });
      await expect(button).toBeDisabled();
    });

    test("invalid root has data-invalid attribute", async ({ mount, page }) => {
      await mount(<Invalid />);
      const root = page.locator("[data-input-group]");
      await expect(root).toHaveAttribute("data-invalid", "");
    });

    test("focus-within applies focus ring", async ({ mount, page }) => {
      await mount(<Default />);
      const input = page.getByPlaceholder("Search...");
      const root = page.locator("[data-input-group]");

      const borderControl = await resolveTokenColor(page, "--border-control");
      await expect(root).toHaveCSS("border-color", borderControl);

      await input.focus();

      const borderSecondary = await resolveTokenColor(
        page,
        "--border-secondary",
      );
      await expect(root).toHaveCSS("border-color", borderSecondary);
      expect(borderSecondary).not.toBe(borderControl);
    });
  });

  // ---------------------------------------------------------------------------
  // Field Integration
  // ---------------------------------------------------------------------------
  test.describe("Field integration", () => {
    test("input receives label association from Field", async ({
      mount,
      page,
    }) => {
      await mount(<WithField />);
      await expect(page.getByLabel("Email")).toHaveAttribute(
        "placeholder",
        "you@example.com",
      );
    });

    test("description is visible with Field", async ({ mount, page }) => {
      await mount(<WithField />);
      await expect(page.getByText("Enter your email address")).toBeVisible();
    });

    test("error message shows when Field is invalid", async ({
      mount,
      page,
    }) => {
      await mount(<WithFieldInvalid />);
      await expect(page.getByText("Please enter a valid email")).toBeVisible();
    });
  });

  // ---------------------------------------------------------------------------
  // Visual
  // ---------------------------------------------------------------------------
  test.describe("Visual", () => {
    test("root has correct height (36px)", async ({ mount, page }) => {
      await mount(<Default />);
      const root = page.locator("[data-input-group]");
      const box = await root.boundingBox();
      expect(box?.height).toBe(36);
    });

    test("root has correct border radius (6px)", async ({ mount, page }) => {
      await mount(<Default />);
      const root = page.locator("[data-input-group]");
      const borderRadius = await root.evaluate(
        (el) => getComputedStyle(el).borderRadius,
      );
      expect(borderRadius).toBe("6px");
    });

    test("disabled state has reduced opacity", async ({ mount, page }) => {
      await mount(<Disabled />);
      const root = page.locator("[data-input-group]");
      const opacity = await root.evaluate((el) => getComputedStyle(el).opacity);
      expect(parseFloat(opacity)).toBeLessThan(1);
    });

    test("cap has background", async ({ mount, page }) => {
      await mount(<CapAddon />);
      const cap = page.locator("[data-input-group-cap]");
      const bg = await cap.evaluate(
        (el) => getComputedStyle(el).backgroundColor,
      );
      // Should have a visible background (not transparent)
      expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    });

    test("ghost button has no border", async ({ mount, page }) => {
      await mount(<WithButton />);
      const button = page.getByRole("button", { name: "Search" });
      const border = await button.evaluate(
        (el) => getComputedStyle(el).borderStyle,
      );
      expect(border).toBe("none");
    });

    test("icon-only button geometry works in root and Cap compositions", async ({
      mount,
      page,
    }) => {
      await mount(
        <>
          <WithIconOnlyButton />
          <CapWithIconButton />
          <WithButton />
          <CapWithButton />
        </>,
      );
      const roots = page.locator("[data-input-group]");
      const directIconButton = roots
        .nth(0)
        .getByRole("button", { name: "Search" });
      const capIconButton = roots
        .nth(1)
        .getByRole("button", { name: "Search" });
      const directTextButton = roots
        .nth(2)
        .getByRole("button", { name: "Search" });
      const capTextButton = roots.nth(3).getByRole("button", { name: "Copy" });

      await expect(directIconButton).toHaveCSS("width", "24px");
      await expect(directIconButton).toHaveCSS("height", "24px");
      await expect(directIconButton).toHaveCSS("padding-left", "0px");
      await expect(directIconButton).toHaveCSS("padding-right", "0px");
      await expect(capIconButton).toHaveCSS("width", "24px");
      await expect(capIconButton).toHaveCSS("height", "24px");
      await expect(capIconButton).toHaveCSS("padding-left", "0px");
      await expect(capIconButton).toHaveCSS("padding-right", "0px");
      await expect(directTextButton).toHaveCSS("height", "24px");
      await expect(directTextButton).toHaveCSS("padding-left", "8px");
      await expect(directTextButton).toHaveCSS("padding-right", "8px");
      await expect(capTextButton).toHaveCSS("height", "34px");
      await expect(capTextButton).toHaveCSS("padding-left", "12px");
      await expect(capTextButton).toHaveCSS("padding-right", "12px");
    });

    test("outline button has border and shadow", async ({ mount, page }) => {
      await mount(<WithOutlineButton />);
      const button = page.getByRole("button", { name: "Search" });
      const border = await button.evaluate(
        (el) => getComputedStyle(el).borderStyle,
      );
      const shadow = await button.evaluate(
        (el) => getComputedStyle(el).boxShadow,
      );
      expect(border).not.toBe("none");
      expect(shadow).not.toBe("none");
    });

    test("outline select trigger has border and shadow", async ({
      mount,
      page,
    }) => {
      await mount(<WithOutlineSelectTrigger />);
      const trigger = page.locator("[data-input-group-select-trigger]");
      const shadow = await trigger.evaluate(
        (el) => getComputedStyle(el).boxShadow,
      );
      expect(shadow).not.toBe("none");
    });

    test("respects reduced motion preference", async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await mount(<Default />);
      const root = page.locator("[data-input-group]");
      const transition = await root.evaluate(
        (el) => getComputedStyle(el).transition,
      );
      expect(transition).toMatch(/none|0s/);
    });
  });

  // ---------------------------------------------------------------------------
  // Conformance (slot compatibility)
  // ---------------------------------------------------------------------------
  test.describe("Conformance", () => {
    test.describe("Root", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceRoot data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceRoot className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });

      test("forwards style", async ({ mount, page }) => {
        await mount(<ConformanceRoot style={{ color: "green" }} />);
        await expect(page.getByTestId("test-root")).toHaveCSS(
          "color",
          "rgb(0, 128, 0)",
        );
      });
    });

    test.describe("Addon", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceAddon data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceAddon className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    test.describe("Input", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceInput data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceInput className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    test.describe("Button", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceButton data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceButton className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    test.describe("SelectTrigger", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceSelectTrigger data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceSelectTrigger className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    test.describe("Text", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceText data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceText className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });

    test.describe("Cap", () => {
      test("forwards props", async ({ mount, page }) => {
        await mount(<ConformanceCap data-custom="custom-value" />);
        await expect(page.getByTestId("test-root")).toHaveAttribute(
          "data-custom",
          "custom-value",
        );
      });

      test("merges className", async ({ mount, page }) => {
        await mount(<ConformanceCap className="custom-class" />);
        await expect(page.getByTestId("test-root")).toHaveClass(/custom-class/);
      });
    });
  });
});
