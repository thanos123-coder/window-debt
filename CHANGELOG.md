# Changes

## 0.2.0 · 15 December 2026

Added every efficient budget step and a minimum-spend tie break when two plans recover the same amount.

At cost 2 the best correction is 3. At cost 3 it rises to 5. A cap of 5 covers both reports for 8.

Every efficient spending level now shows the corresponding report selection.

At cost 2 the selected report is Tue. At cost 3 it changes to Mon, and at cost 5 both fit.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Measure which reports actually changed because of late arrivals and prioritize corrections under a rerun budget. Includes offline editing, example inputs, CLI, result exports and automated checks.
