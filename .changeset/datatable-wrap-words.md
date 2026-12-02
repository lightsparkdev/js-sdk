---
"@lightsparkdev/origin": patch
---

DataTable: add `cellOverflow: "wrap-words"`, which wraps a column like `"wrap"` but breaks only between words, so names and prose don't split mid-word in a narrow table. Table: `Table.Cell`'s `wrap` prop takes `"words"`, which breaks between words and splits a word only when it alone is wider than its column.
