[ui-review-kit](../README.md) / [Guides](README.md) / Check and compare

# Read a report

Open the `report.html` path printed in the terminal. If you didn't set `--out`, the default is `.ui-review-kit/report.html`. The file usually includes the images. If you see a warning about linked images, keep the [whole output folder](#choose-an-output) together.

Before you count differences, check that both screenshots show the page and account you expected. A login screen on both sides can pass every comparison.

| Example                                                                             | What to look for                                                                    | What happens after the edit                        |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------- |
| [Order summary](../README.md#try-the-order-summary)                                 | The $24.00 total sits outside the mobile viewport.                                  | Restart with `--fixed` and the check passes.       |
| [Vite and Next.js](../examples/first-run/README.md)                                 | The `main` element is 145px too wide.                                               | Restore `width: 100%` and the overflow disappears. |
| [Mobile pricing](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues) | The banner extends 157px beyond the viewport. A badge and an API request also fail. | Resizing the banner clears only one layout issue.  |

Review [private data](privacy.md) before sharing the files.

## See what changed

Open the [demo home page comparison](https://chaeho95.github.io/ui-review-kit/demo/). The top row counts checks, failures and each kind of issue. The list on the left has one entry per route and viewport, and the panel on the right shows the selected check.

![The Visual tab tints the changed parts of the demo home page pink on a gray head screenshot and boxes each changed region.](assets/report-visual-overlay.png)

For a check with changed pixels, the `Visual` tab opens in `Overlay` mode.

1. Read the summary above the screenshot. Below it, the report lists up to five color changes.
2. The head screenshot is gray, and the changed pixels carry a pink tint. The initial opacity depends on the scale. Text under the tint stays readable, so you can see what the change is.
3. A blue box outlines each changed region. The strip on the right edge shows where the regions are on a long page.

Raise the opacity slider for a solid mask, or select `Mask only` to see the mask without the page.

When the two screenshots differ in size, the report marks the area that only one of them covers. The mobile pricing page below became 157 pixels wider than its 375-pixel viewport. The red dashed line marks the viewport edge, and the amber area is the part that the base screenshot does not have.

![The Visual tab shows the mobile pricing page with a red viewport line and an amber area where the head screenshot is wider than the base screenshot.](assets/report-size-change.png)

### Compare the screenshots in another way

| Mode           | Use it to                                                       |
| -------------- | --------------------------------------------------------------- |
| `Overlay`      | Find what changed. Switch the background between head and base. |
| `Slider`       | Drag a divider across the base and head screenshots.            |
| `Side by side` | Read both screenshots at once. The two panes scroll together.   |
| `Blink`        | Flip between base and head in place to catch a one-pixel move.  |
| `Onion`        | Fade the head screenshot over the base screenshot.              |

`Fit` shows the full width and `1:1` shows real pixels. A zoom step keeps the same part of the page in the middle of the stage. In the modes that show the screenshots themselves, a hatch pattern fills the area a smaller screenshot does not cover.

### Use the keyboard

| Key              | Action                                    |
| ---------------- | ----------------------------------------- |
| `J`, `K`         | Next and previous check                   |
| `N`, `Shift`+`N` | Next and previous check that has an issue |
| `1` to `5`       | Visual, Issues, Layout, Console, Network  |
| `[`, `]`         | Previous and next changed region          |
| `+`, `-`, `0`    | Zoom in, zoom out, fit                    |
| `B`, `F`         | Blink mode, full-window comparison        |
| `/`, `S`         | Search routes, hide the check list        |
| `?`              | List every shortcut                       |

With focus on a detail tab or inside its panel, press `1` to `5` to select and focus a tab. Use the arrow keys on the tab strip to move between tabs. A screen reader announces the check or tab that a shortcut or a button brings up. On narrow screens, the counts are below the labels. In the Network tab, read the status codes from top to bottom when the arrow points down.

The shortcut list has a switch that turns single-key shortcuts off. Letter shortcuts also work while a Korean or other non-Latin input method is active. Select a summary count such as `Layout issues` to list only the checks that have that kind of issue. The report follows the system color theme and has a manual toggle. The URL hash keeps the selected check and tab, so a copied address opens the same check. The report also works on a phone-sized screen with touch input.

## Find the cause of a failed check

In the [pricing demo](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues), select `Failed`, choose `/pricing` at `mobile`, then open `Issues`. The page extends to 532px on a 375px viewport. The `Layout` tab identifies two separate problems, the wide banner and a broken badge image. Fixing the banner still leaves the missing image and the failed request. [Try the CSS change locally](development.md#change-one-rule-and-check-again).

![The Issues tab lists the wide banner, broken image, console messages and API status change for the mobile pricing page.](assets/report-regressions.png)

Use `Layout` or `Console` to separate new issues from ones the base page already had. The `Network` tab also shows endpoint and response key changes. When a tab has focus, use the left and right arrow keys to switch tabs. Home and End select the first and last tabs.

If you do not know why a run failed or why a change is missing, see [Troubleshooting](troubleshooting.md).

## Choose an output

| Output                                     | What you get                                                                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `report.html`                              | Open this file in a browser. Keep `images/` beside it if the CLI reports linked images.                                                               |
| `report.json`                              | The saved comparison, with image data or paths to linked PNGs.                                                                                        |
| `images/`                                  | PNG files for each route and viewport. `inspect` saves one screenshot per check. Compare saves base, head and diff images.                            |
| `--json`                                   | One JSON object on stdout with check results or an error. Image paths replace embedded screenshot data. `nextSteps` lists what to do with the result. |
| `--markdown-out .ui-review-kit/summary.md` | A comparison summary and a table of route checks for a pull request.                                                                                  |

When the combined length of the base, head and diff image data URLs exceeds 400,000,000 characters across all checks, `report.html` and `report.json` link to the files in `images/` and do not embed them. The terminal and `nextSteps` say so. Share the whole output directory in that case.

A run replaces the results of the last run in the same directory, and only after it has captured every page. If you press Ctrl+C before that, the earlier results stay. If you press it while the files are written, the run finishes them first and then ends with exit code 130. On Windows, the run waits up to two seconds for a file that another program has open, such as a virus scanner. If the new files cannot be saved, the earlier ones go back. When another program blocks that as well, the error names the folder that holds them.

For scripts and agents, `--json` returns the suggested actions in `nextSteps`. Each check also includes a description of the visual change in `visual.summary`.

An 8 by 8 pixel status indicator can disappear without reaching the visual threshold. In the [second mobile comparison](getting-started.md#from-the-sample-to-your-app), check `checks[0].visual.diffPixels` even though `visual.changed` is false. This works with ui-review-kit 0.12.7 from npm.

In the source build's `--json` output, `checks[].reviewRequired` flags evidence worth checking even with exit code 0. The missing indicator sets `visual.belowThreshold` to true. For requests, `network.otherStatusChanges` lists HTTP changes outside the regression policy, such as 403 to 200. A check without `expectedVisibleConfirmed` did not [verify a screen marker](compare.md#verify-the-screen).

For a failed comparison, start with `nextSteps`. This excerpt shows three fields from a pricing check.

```json
{
  "ok": false,
  "exitCode": 1,
  "nextSteps": [
    "Fix the failing check first: /pricing [mobile]. Each check lists its cause under layout, console and network.regressions.",
    "Review /pricing [mobile] via visual.summary and visual.images.diff or get_visual_diff (kind \"overlay\"). Use a visual.regions index for region.",
    "After the fix, rerun the same check in a fresh output directory. Exit code 0 means the policy passed."
  ]
}
```

Read `checks[0]` in the `--json` output and `results[0]` in the saved `report.json`. Both describe the first route and viewport. For the total number of new layout issues, read `summary.newLayoutIssues`. The corresponding change between two saved reports is `delta.layoutIssues` in `history`.

Inspect writes screenshots and an image index. Use `--out` to keep separate runs in different directories. The last run replaces the files of an earlier one. A new run removes the PNGs that its previous run wrote for checks that no longer exist. It leaves every other file in `images/` alone. Review page content and console messages before you share a report.

[Private data](privacy.md) lists what a report contains and what stays out of it.

## Compare report history

For the [order example](../README.md#check-the-fix), run this from the directory that contains both reports. Look at the second entry. Its `delta.layoutIssues` should be `-1`.

```bash
pnpm dlx ui-review-kit@0.12.7 history .ui-review-kit/first/report.json .ui-review-kit/restored/report.json
```

Keep comparison reports in separate output directories. For example, if you ran the [banner exercise](development.md#change-one-rule-and-check-again), compare the files it created.

```bash
node packages/cli/dist/index.js history .ui-review-kit/before/report.json .ui-review-kit/after/report.json
```

In your own app, pass two or more full `report.json` files in order. Replace these example paths with your saved files.

```bash
pnpm exec urk history monday/report.json tuesday/report.json today/report.json
```

Read `history` in argument order. The first entry has a null `delta`. Each later entry compares with the previous one. A match requires the same route, viewport name, width, and height. Check `added` and `removed` first. A new screen size changes coverage. Only matched checks count toward `newVisualChanges` and `clearedVisualChanges`.

The other deltas subtract previous totals from current totals across all checks. Keep the base build, roles, masks, color scheme and thresholds the same, because each of them changes the counts. The command reads each file locally and prints JSON counts without screenshots or URLs. Exit code 0 means the comparison completed, even if a report contains failures. Exit code 2 indicates invalid input. An agent with an MCP connection can call [`compare_history`](mcp.md#choose-a-tool) with the same files.

[Previous: Compare two versions](compare.md) | [All guides](README.md) | [Next: Review accessibility and design](audit.md)
