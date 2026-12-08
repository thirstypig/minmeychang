---
title: 'Wrapping buttons in balanced rows that also stretch edge to edge'
date: 2026-12-07
category: ui-bugs
problem_type: layout
component: src/styles/global.css (.nav-grid, phone block) / src/components/TopBar.astro (stretchMenu)
severity: low
symptoms:
  - 'the last page button ("Archive") sits alone on its own row (4/4/1)'
  - 'a lone flex-grow button stretches to the full width and looks like the most important page'
root_cause: 'Flex wrapping is greedy and has no balancing; text-wrap: balance balances but only inline content, which cannot grow to fill a row.'
---

# Wrapping buttons in balanced rows that also stretch edge to edge

## Problem

Nine phone menu buttons, sized to their words, in as few rows as fit. With
flex-wrap the rows filled greedily: 4/4/1 at some widths, Archive alone on
the last row. With `flex-grow`, that lone button stretched to the full width
(#91 first worked around it with an `::after` filler).

## What works

1. **Balance with CSS (#95).** `text-wrap: balance` evens out line lengths, but
   only for inline content. So: `ul.nav-grid { display: block; text-wrap: balance }`
   and `li { display: inline-block; margin: 0 6px 6px 0 }`. No whitespace text
   nodes between the `li`s, or each gap grows by a space's width. Nine buttons
   now split 5/4 or 3/3/3. Safari before 17.5 ignores `balance` and wraps
   greedily.
2. **Stretch with a script (#96).** CSS cannot stretch inline-blocks, and flex
   cannot balance. `stretchMenu()` resets any widths, lets the browser lay out
   the balanced rows, groups the `li`s by their `top`, and gives each row's
   buttons an equal share of the leftover width. Widths are rounded down to
   1/64px, the layout engine's unit, so a row never overflows. The last button
   in each row gets `margin-right: 0`. The script then switches to
   `text-wrap: wrap`: once every row is exactly full, greedy wrapping
   reproduces the same breaks. A row with a single button is left at its own
   width.
3. **Re-run triggers.** A `ResizeObserver` on the grid (width changes), a
   `MutationObserver` on `<html style>` (the A−/A+ control sets
   `--type-scale` there), `document.fonts.ready`, and `load`. All are queued
   through `requestAnimationFrame`, which avoids "ResizeObserver loop"
   console errors.

## Measuring it

`tests/e2e/top-nav.spec.ts` covers 320–430px × 1, 1.3 and 1.6× text, in both
languages:

- no row holds a single button, and row lengths differ by at most one button;
- each row's first button starts within 1px of the grid's left edge and its
  last button ends within 1.5px of the right edge;
- gaps stay ≤8px, so spreading the gaps apart (`text-align: justify`) can't
  pass for stretching.

The edge test failed before the script (rows 60–114px short of the edge).
`expect.poll` is needed, because the script runs in an animation frame.
