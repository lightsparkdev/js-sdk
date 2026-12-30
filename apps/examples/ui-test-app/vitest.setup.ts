import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library unmounts after each test only when afterEach is a global,
// and these tests import it from vitest instead.
afterEach(() => {
  cleanup();
});

// jsdom has no layout. Tests that need measurements supply their own observer.
globalThis.ResizeObserver = class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
