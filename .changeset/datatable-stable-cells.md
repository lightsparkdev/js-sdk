---
"@lightsparkdev/origin": patch
---

DataTable: a cell keeps its state, such as an open dialog, when the parent passes a rebuilt `columns` array. Before, every cell remounted whenever `columns` changed identity.
