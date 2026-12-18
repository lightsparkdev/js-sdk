---
"@lightsparkdev/core": patch
---

`mapCurrencyAmount` and other `CurrencyAmountArg` inputs again reject object literals that mix `value` or `unit` with `original_value`, which TypeScript 5.9 stopped flagging.
