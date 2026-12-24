import { expect, test } from "@jest/globals";
import { CopyToClipboardButton } from "@lightsparkdev/ui/components/CopyToClipboardButton";
import { screen } from "@testing-library/react";
import { render } from "./render";

test("copy tooltips keep distinct IDs and honor an explicit ID", () => {
  const buttons = (value: string) => (
    <>
      <CopyToClipboardButton value={value} />
      <CopyToClipboardButton value={value} />
      <CopyToClipboardButton value={value} id="custom" />
    </>
  );
  const { rerender } = render(buttons("before"));
  const ids = () =>
    screen.getAllByRole("button").map((button) => button.dataset.tooltipId);
  const initial = ids();
  expect(new Set(initial).size).toBe(3);
  expect(initial[2]).toBe("copy-node-name-custom");
  rerender(buttons("after"));
  expect(ids()).toEqual(initial);
});
