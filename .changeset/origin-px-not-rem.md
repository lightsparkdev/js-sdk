---
"@lightsparkdev/origin": patch
---

Alert and Drawer: use px instead of rem for the alert's text measure (480px) and the drawer's bleed, peek and handle sizes. In apps whose root font isn't 16px, they no longer shrink; in ops, alert text had been wrapping at 360px.
