/* Import node libs to polyfill browser objects */
import crypto from "crypto";

import { TextDecoder, TextEncoder } from "util";

Object.defineProperties(global.self, {
  crypto: {
    value: {
      getRandomValues: (arr: NodeJS.ArrayBufferView) =>
        crypto.randomFillSync(arr),
      subtle: crypto.webcrypto.subtle,
    },
  },
  TextEncoder: {
    value: TextEncoder,
  },
  TextDecoder: {
    value: TextDecoder,
  },
});

// jsdom has no layout. Tests that need measurements supply their own observer.
global.ResizeObserver = class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
