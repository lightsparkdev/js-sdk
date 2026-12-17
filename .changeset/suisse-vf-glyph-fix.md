---
"@lightsparkdev/origin": patch
---

Suisse Intl VF: fix accented capitals and fractions that drew stray shapes over neighbouring letters (Å Ů Č Š Ž Ř Ě Ť Ď Ň Ő Ű Ǎ Ǐ Ǒ Ǔ Ǧ, ½ ⅓ ⅔ ⅒, and superscript, subscript, case and ss02 forms). Only those glyphs change: metrics, spacing, kerning and every other glyph are identical. Apps that copy Origin's fonts should re-copy `public/fonts/`.
