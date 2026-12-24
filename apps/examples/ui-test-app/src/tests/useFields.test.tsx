import { expect, test } from "@jest/globals";
import useFields, {
  type FieldValueArg,
} from "@lightsparkdev/ui/hooks/useFields";
import { act, renderHook } from "@testing-library/react";

test("adding and removing validation preserves edits to a plain field", () => {
  const initialProps: { name: FieldValueArg } = { name: "Sam" };
  const { result, rerender } = renderHook(
    ({ name }) => useFields(() => ({ name }), [name]),
    { initialProps },
  );
  act(() => result.current.getUpdateField("name")("draft"));

  rerender({ name: ["Sam", true] });
  expect(result.current.fields.name).toBe("draft");
  rerender({ name: "Sam" });
  expect(result.current.fields.name).toBe("draft");

  rerender({ name: ["Lee", true] });
  expect(result.current.fields.name).toBe("Lee");
});

test("changed defaults update only their fields and validator changes preserve edits", () => {
  const { result, rerender } = renderHook(
    ({ name, email, validate }) =>
      useFields(
        () => ({ name, email: [email, validate] as [string, boolean] }),
        [name, email, validate],
      ),
    { initialProps: { name: "Sam", email: "", validate: false } },
  );
  act(() => result.current.getUpdateField("email")("draft"));

  rerender({ name: "Lee", email: "", validate: true });
  expect(result.current.fields).toEqual({ name: "Lee", email: "draft" });
  expect(result.current.allFieldsValid).toBe(false);

  rerender({ name: "Lee", email: "lee@example.com", validate: true });
  expect(result.current.fields.email).toBe("lee@example.com");
  expect(result.current.allFieldsValid).toBe(true);
});
