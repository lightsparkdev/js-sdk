import { NextLink } from "@lightsparkdev/ui/utils/NextLink";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";

/* Next's next/link default export is a forwardRef component, which is an
   object rather than a function. vi.mock is hoisted above the imports, so the
   factory loads React itself. */
vi.mock("next/link.js", async () => {
  const { forwardRef } = await import("react");
  return {
    default: forwardRef<
      HTMLAnchorElement,
      { href: string; children?: ReactNode }
    >(function MockNextLink({ href, children }, ref) {
      return (
        <a ref={ref} href={href} data-testid="next-link">
          {children}
        </a>
      );
    }),
  };
});

describe("NextLink with next", () => {
  test("renders next/link's component once it loads", async () => {
    render(<NextLink href="/somewhere" text="Go" />);

    expect(await screen.findByTestId("next-link")).toHaveAttribute(
      "href",
      "/somewhere",
    );
  });
});
