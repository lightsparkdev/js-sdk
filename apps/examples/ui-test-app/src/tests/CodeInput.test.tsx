import { CodeInput } from "@lightsparkdev/ui/components/CodeInput/CodeInput";
import "@testing-library/jest-dom/vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "./render";

describe("CodeInput", () => {
  beforeEach(() => {
    const mockClipboardReadWithoutNumbers = vi.fn(() =>
      Promise.resolve("sdkjfnsd"),
    );
    // `userEvent.setup()` may install `navigator.clipboard` as a getter-only prop.
    // Use `defineProperty` so this mock is resilient regardless of that setup.
    Object.defineProperty(navigator, "clipboard", {
      value: {
        readText: mockClipboardReadWithoutNumbers,
      },
      configurable: true,
    });
  });

  it("renders the correct number of input fields", () => {
    render(<CodeInput codeLength={8} />);
    const inputFields = screen.getAllByRole("textbox");
    expect(inputFields).toHaveLength(8);
  });

  it("accepts a whole SMS code without keyboard or paste events", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(
      <CodeInput codeLength={6} onChange={onChange} onSubmit={onSubmit} />,
    );
    const fields = screen.getAllByRole<HTMLInputElement>("textbox");
    expect(fields[0]).toHaveAttribute("autocomplete", "one-time-code");
    fireEvent.input(fields[0], { target: { value: "012345" } });

    expect(fields.map((field) => field.value).join("")).toBe("012345");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("012345");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("handles autofill that sets the value before dispatching input", () => {
    const onChange = vi.fn();
    render(<CodeInput codeLength={6} onChange={onChange} />);
    const field = screen.getAllByRole<HTMLInputElement>("textbox")[0];
    field.value = "012345";
    fireEvent.input(field);
    expect(onChange).toHaveBeenCalledWith("012345");
    expect(field).toHaveValue("0");
  });

  it("keeps distinct input IDs across instances and rerenders", () => {
    const inputs = () => (
      <>
        <CodeInput codeLength={4} />
        <CodeInput codeLength={4} />
      </>
    );
    const { rerender } = render(inputs());
    const ids = () => screen.getAllByRole("textbox").map((node) => node.id);
    const initial = ids();
    expect(new Set(initial).size).toBe(8);
    expect(initial[0]).toMatch(/^two-factor-input-.+-0$/);
    rerender(inputs());
    expect(ids()).toEqual(initial);
  });

  it("prevents non-numeric characters from being entered", () => {
    render(<CodeInput codeLength={8} />);
    const inputField = screen.getAllByRole("textbox")[0];
    fireEvent.keyDown(inputField, { key: "A" });
    expect(inputField).toHaveValue("");
  });

  it("allows numeric characters to be entered", () => {
    render(<CodeInput codeLength={8} />);
    const inputField = screen.getAllByRole("textbox")[0];
    fireEvent.keyDown(inputField, { key: "1" });
    expect(inputField).toHaveValue("1");
  });

  it('handles the "Backspace" key correctly', () => {
    render(<CodeInput codeLength={8} />);
    const inputFields = screen.getAllByRole("textbox");
    const firstInput = inputFields[0];
    const secondInput = inputFields[1];
    fireEvent.keyDown(firstInput, { key: "1" });
    expect(secondInput).toHaveFocus();

    // deleting from the empty second input should move the focus back to the
    // first
    fireEvent.keyDown(inputFields[1], { key: "Backspace" });
    expect(firstInput).toHaveFocus();

    // deleting with a value should remove the value
    fireEvent.keyDown(firstInput, { key: "Backspace" });
    expect(firstInput).toHaveValue("");

    // test deleting past the first input
    fireEvent.keyDown(firstInput, { key: "Backspace" });
    expect(firstInput).toHaveFocus();
  });

  it('handles the "Delete" key correctly', () => {
    render(<CodeInput codeLength={8} />);
    const inputFields = screen.getAllByRole("textbox");
    const firstInput = inputFields[0];
    const secondInput = inputFields[1];
    fireEvent.keyDown(firstInput, { key: "1" });
    expect(secondInput).toHaveFocus();
    fireEvent.keyDown(secondInput, { key: "ArrowLeft" });
    expect(firstInput).toHaveFocus();
    fireEvent.keyDown(firstInput, { key: "Delete" });
    expect(firstInput).toHaveValue("");
    expect(inputFields[1]).toHaveFocus();
  });

  it('handles the "Arrow" keys correctly', () => {
    render(<CodeInput codeLength={4} />);
    const inputFields = screen.getAllByRole("textbox");
    fireEvent.keyDown(inputFields[0], { key: "ArrowRight" });
    expect(inputFields[1]).toHaveFocus();
    fireEvent.keyDown(inputFields[1], { key: "ArrowRight" });
    expect(inputFields[2]).toHaveFocus();
    fireEvent.keyDown(inputFields[2], { key: "ArrowRight" });
    expect(inputFields[3]).toHaveFocus();
    fireEvent.keyDown(inputFields[3], { key: "ArrowLeft" });
    expect(inputFields[2]).toHaveFocus();
    fireEvent.keyDown(inputFields[2], { key: "ArrowLeft" });
    expect(inputFields[1]).toHaveFocus();
    fireEvent.keyDown(inputFields[1], { key: "ArrowLeft" });
    expect(inputFields[0]).toHaveFocus();
    fireEvent.keyDown(inputFields[0], { key: "ArrowLeft" });
    expect(inputFields[0]).toHaveFocus();
  });

  it('handles the "Escape" key correctly', () => {
    render(<CodeInput codeLength={8} />);
    const inputFields = screen.getAllByRole("textbox");
    fireEvent.keyDown(inputFields[0], { key: "1" });
    expect(inputFields[1]).toHaveFocus();
    fireEvent.keyDown(inputFields[1], { key: "Escape" });
    expect(inputFields[1]).not.toHaveFocus();
  });

  it('handles the "Backspace" with meta keys correctly', () => {
    render(<CodeInput codeLength={8} />);
    const inputFields = screen.getAllByRole("textbox");
    fireEvent.keyDown(inputFields[0], { key: "1" });
    fireEvent.keyDown(inputFields[1], { key: "2" });
    fireEvent.keyDown(inputFields[2], { key: "3" });
    fireEvent.keyDown(inputFields[3], { key: "Backspace", metaKey: true });
    expect(inputFields[0]).toHaveValue("");
    expect(inputFields[1]).toHaveValue("");
    expect(inputFields[2]).toHaveValue("");
    expect(inputFields[3]).toHaveValue("");
    expect(inputFields[0]).toHaveFocus();
  });

  it("handles pasting data correctly", async () => {
    render(<CodeInput codeLength={8} />);

    const inputFields = screen.getAllByRole("textbox");
    fireEvent.paste(inputFields[0], {
      clipboardData: { getData: () => "sdkjfnsd" },
    });
    expect(inputFields[0]).toHaveValue("");
    expect(inputFields[1]).toHaveValue("");
    expect(inputFields[2]).toHaveValue("");

    fireEvent.paste(inputFields[0], {
      clipboardData: { getData: () => "234" },
    });
    await waitFor(() => expect(inputFields[0]).toHaveValue("2"));
    expect(inputFields[0]).toHaveValue("2");
    expect(inputFields[1]).toHaveValue("3");
    expect(inputFields[2]).toHaveValue("4");
    expect(inputFields[3]).toHaveValue("");
    expect(inputFields[2]).toHaveFocus();
  });

  it("redirects focus to first empty input when clicking on empty input in unified variant", async () => {
    const user = userEvent.setup();
    render(<CodeInput codeLength={6} variant="unified" />);
    const inputFields = screen.getAllByRole("textbox");
    expect(inputFields).toHaveLength(6);

    // Enter some digits in the first two positions
    fireEvent.keyDown(inputFields[0], { key: "1" });
    fireEvent.keyDown(inputFields[1], { key: "2" });

    // Now focus should be on the third input (index 2)
    expect(inputFields[2]).toHaveFocus();

    // Simulate clicking on the 5th input (index 4) - an empty position
    // onMouseDown should redirect focus to the first empty input (index 2)
    await user.click(inputFields[4]);
    expect(inputFields[2]).toHaveFocus();
  });

  it("allows clicking on any filled input in unified variant", async () => {
    const user = userEvent.setup();
    render(<CodeInput codeLength={6} variant="unified" />);
    const inputFields = screen.getAllByRole("textbox");

    // Enter some digits
    fireEvent.keyDown(inputFields[0], { key: "1" });
    fireEvent.keyDown(inputFields[1], { key: "2" });
    fireEvent.keyDown(inputFields[2], { key: "3" });

    // Focus should be on the 4th input (index 3)
    expect(inputFields[3]).toHaveFocus();

    // Clicking on a filled input (index 1) should work normally - no redirect
    await user.click(inputFields[1]);
    expect(inputFields[1]).toHaveFocus();

    // Can also click on index 0
    await user.click(inputFields[0]);
    expect(inputFields[0]).toHaveFocus();

    // Can also click on index 2
    await user.click(inputFields[2]);
    expect(inputFields[2]).toHaveFocus();
  });

  it("focuses first input when all inputs are empty in unified variant", () => {
    render(<CodeInput codeLength={6} variant="unified" />);
    const inputFields = screen.getAllByRole("textbox");

    // Blur the auto-focused first input
    fireEvent.blur(inputFields[0]);

    // Click on a middle input when all are empty
    fireEvent.mouseDown(inputFields[3]);
    expect(inputFields[0]).toHaveFocus();
  });
});
