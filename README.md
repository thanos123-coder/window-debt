# Window Debt

Measure which reports actually changed because of late arrivals and prioritize corrections under a rerun budget.

A reporting engineer has enough processing time to rerun only one release. Two late events add 7 and subtract 2 for Monday while Tuesday missed 3. Prioritize material net corrections.

## Price each improvement in recovery

Added every efficient budget step and a minimum-spend tie break when two plans recover the same amount. At cost 2 the best correction is 3. At cost 3 it rises to 5. A cap of 5 covers both reports for 8.

Every efficient spending level now shows the corresponding report selection.

![Window Debt offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `frontier` in Results. Find the lowest spend that yields your preferred recovered amount. Set the budget to that cost and recalculate to see the reports to rerun. Steps can replace earlier choices.

Match the cost in frontierChoices to the recovery frontier. A complete row shows all report IDs at that budget.

The objective sums absolute corrections by report. One late event may affect more than one report. Long selection previews are marked incomplete after 200 items or a cumulative text budget. Set the exact cost as the budget for a full selection.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Monday closes one tick later** — Move Monday’s cutoff from 12 to 13. The 7 arrives on time, leaving a correction of −2, so Tuesday’s correction of 3 now wins the rerun budget.

Choose **Compare examples** to load the second case and inspect `reports`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check events outside the reporting windows before spending the rerun budget. An event exactly at a window’s end belongs to the next window if one exists.

## Input reference

- **`reports`** · id names a publication, start and end define event ticks in a half-open range, cutoff is inclusive arrival time, cost is positive rerun units.
  
  Headers — `id`, `start`, `end`, `cutoff`, `cost`
- **`events`** · id is unique, at is event tick, arrived is receipt tick and amount is signed.
  
  Headers — `id`, `at`, `arrived`, `amount`
- **`plan`** · One row gives budget in whole units.
  
  Headers — `budget`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `reports` · 2 sample rows
- `late` · 3 sample rows
- `frontier` · 3 sample rows
- `frontierChoices` · 3 sample rows
- `outsideWindows` · 0 sample rows

First row of `frontier` from the included example

```json
{
  "cost": 0,
  "recovered": 0,
  "improvement": 0,
  "remaining": 8
}
```

Read published and corrected values alongside the late evidence. Send the proposed reruns to the pipeline owner. Try another budget to locate expensive omissions.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv frontier
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace reports=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `window-debt --demo`. Remove it with `npm uninstall --global window-debt`.

## Method and limits

For each report split matching events by arrival. Preserve late records and net correction. Use integer knapsack over report costs to maximize total absolute correction within budget, retaining the chosen IDs. Bound the number of budget states.

Overlapping reports are independently valuable in this model. A rerun sees all supplied records. No inference about future arrivals.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
