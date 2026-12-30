import { NextLink } from "@lightsparkdev/ui/utils/NextLink";
import { render, screen, waitFor } from "@testing-library/react";
import { Profiler, type ProfilerOnRenderCallback } from "react";
import { describe, expect, test, vi } from "vitest";

/* Vite 5 and 6 production builds replace a missing optional peer with a module
   whose default export is an empty object. */
vi.mock("next/link.js", () => ({ default: {} }));

describe("NextLink without next", () => {
  test("renders a plain link when next/link exports no component", async () => {
    const onRender = vi.fn<ProfilerOnRenderCallback>();
    render(
      <Profiler id="next-link" onRender={onRender}>
        <NextLink href="/somewhere" text="Go" />
      </Profiler>,
    );

    /* The plain link renders before next/link loads too, so wait for the
       re-render that follows the import. */
    await waitFor(() =>
      expect(onRender.mock.calls.some(([, phase]) => phase !== "mount")).toBe(
        true,
      ),
    );
    expect(screen.getByRole("link", { name: "Go" })).toHaveAttribute(
      "href",
      "/somewhere",
    );
  });
});
