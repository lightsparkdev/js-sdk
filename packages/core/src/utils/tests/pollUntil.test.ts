import { describe, expect, it, vi } from "vitest";
import { pollUntil } from "../pollUntil.js";

describe("pollUntil", () => {
  const error = new Error("temporary failure");
  const read = () =>
    vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValue("ready");
  const done = (value: string) => ({ stopPolling: true, value });

  it("retries only errors accepted by the predicate", async () => {
    const shouldRetry = vi.fn((e: unknown) => e === error);
    await expect(pollUntil(read(), done, 2, 0, shouldRetry)).resolves.toBe(
      "ready",
    );
    expect(shouldRetry).toHaveBeenCalledWith(error);
    await expect(pollUntil(read(), done, 2, 0, () => false)).rejects.toBe(
      error,
    );
  });

  it("propagates errors by default and retries when requested", async () => {
    await expect(pollUntil(read(), done, 2, 0)).rejects.toBe(error);
    await expect(pollUntil(read(), done, 2, 0, true)).resolves.toBe("ready");
  });
});
