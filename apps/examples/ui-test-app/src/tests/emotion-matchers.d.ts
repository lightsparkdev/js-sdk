import type { StyleRuleOptions } from "@emotion/jest";

// @emotion/jest types toHaveStyleRule for Jest's expect only.
declare module "vitest" {
  interface Matchers<T = unknown> {
    toHaveStyleRule(
      property: string,
      value: unknown,
      options?: StyleRuleOptions,
    ): T;
  }
}
