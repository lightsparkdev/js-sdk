---
"@lightsparkdev/origin": patch
---

DataTable: add `cellOverflow: "wrap"`, which breaks a column's long values onto more lines once the table runs out of width, so the full value stays readable and later columns stay in view. Table: add the `wrap` prop on `Table.Cell` that it uses. `Table.CellContent` text inside a wrapping cell wraps as well.
