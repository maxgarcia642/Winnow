# ADR-002: Reorder mechanism — CONFIRMED: hand-rolled

**Status:** Accepted (the plan's pre-designed fallback promoted to the decision).

**Context:** PM plan v1.1 §7.8 and the ranking research required drag-to-reorder with a *complete* keyboard path (grab/move/drop/Escape), a non-drag "move to position" alternative (WCAG 2.5.7), and live-region announcements. Candidates: SortableJS (MIT — would still need the entire keyboard layer custom-built), Atlassian Pragmatic drag-and-drop (license flagged for confirmation), or hand-rolled.

**Decision:** Hand-rolled. Since the keyboard layer — the hard, mandatory part — had to be custom regardless, the pointer-drag half is the cheap half; writing both keeps ADR-001's zero-dependency property intact and makes the accessibility idiom first-class rather than bolted onto a library's assumptions. SortableJS and Pragmatic remain fine choices for forks that want fancier drag physics.

**Consequence:** drag polish is deliberately modest (row-swap, no ghost animations); the keyboard idiom, move-to-position box, and ARIA announcements are complete.
