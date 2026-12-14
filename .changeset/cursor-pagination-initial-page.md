---
"@lightsparkdev/origin": patch
---

DataTable: `useCursorTablePagination` takes an optional `initialPage` (page and cursor) and `initialPageSize` to open on a page and page size restored from the URL. `initialPage` also applies when `scopeKey` changes, so a page restored by Back opens on that page. Going back from a page whose earlier cursors aren't known returns to page one.
