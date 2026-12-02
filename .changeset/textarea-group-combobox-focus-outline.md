---
"@lightsparkdev/origin": patch
---

TextareaGroup and Combobox: reset the textarea's and input's outline on `:focus-visible` too, so an app's global `*:focus-visible` outline no longer draws a dashed box inside the component's focus ring. In forced colors the group or input wrapper now draws a Highlight outline on focus.
