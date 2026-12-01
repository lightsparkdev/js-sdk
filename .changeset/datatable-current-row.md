---
"@lightsparkdev/origin": patch
---

DataTable: add `currentRowId`, which marks the row whose details a master-detail page is showing. Table: add the `current` prop on `Table.Row` that it uses. A current row sets `aria-current` and gets a light background with a bar on its leading edge.
