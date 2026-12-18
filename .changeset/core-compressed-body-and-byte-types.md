---
"@lightsparkdev/core": patch
---

- Compressed request bodies no longer end with the text "undefined". The deflate stream before it was intact, so servers that stop reading at its end were unaffected.
- `SigningKey.sign` is typed as returning `ArrayBuffer | Uint8Array`, which matches what `Secp256k1SigningKey` returns.
- `b64encode` accepts a `Uint8Array` as well as an `ArrayBuffer`.
