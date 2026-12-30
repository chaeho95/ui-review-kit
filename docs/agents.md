[ui-review-kit](../README.md) / [Guides](README.md) / Automate

# Review with an AI agent

[Connect Codex CLI, Claude Code or Antigravity CLI](mcp.md#connect-a-client) over MCP or have the agent run the [CLI](getting-started.md#install). Give it a route, a screen size and a detail you expect to see. The [agent guide](#install-the-agent-guide) is optional.

## Ask for a review

Start the [two demo servers](development.md#run-two-servers-manually) or substitute your own running builds. For the demo, try this request.

> Compare the two running builds at http://127.0.0.1:4173 and http://127.0.0.1:4174 on /pricing at mobile width. Confirm that both screenshots show the pricing page. Read the capture warnings. Show which element overflows, what happened to GET /api/plans and where the report is saved. Leave the source files unchanged.

On the demo, expect a 375px viewport, a banner that extends 157px past its right edge and a request that changes from HTTP 200 to 500. The comparison should exit with code 1. Ask for the screenshots if the agent reports only a pass or fail.

For CLI comparisons, add `--json --no-open` and keep stdout even if the process exits with code 1. For MCP, read `ok` and `checks` for inspections and comparisons, `results[]` for each role in a scenario and `history[]` for saved comparisons. A check can finish and fail its policy. A tool error sets `isError` and includes a recovery hint.

For a comparison, `ok` describes the exit policy. Even on a pass, inspect both screenshots and read `checks[].visual.diffPixels`. A small change can fall below the visual threshold.

If `checks[].reviewRequired` is true, look for `visual.belowThreshold`, `layout.overflowChanges`, capture warnings and HTTP status changes.

The MCP server needs ui-review-kit 0.13.0 or later for `expectVisible`. On earlier versions, inspect both screenshots manually. To verify the page in an MCP comparison, pass a [screen-specific selector](compare.md#verify-the-screen) as `expectVisible` and check for `expectedVisibleConfirmed: true`.

Read `nextSteps` before you edit the app. If a check has `captureWarnings`, verify that the screenshot shows the intended page and role. For example, a sign-in page can have a broken image that never appears on the dashboard. Restore the expected state and rerun that check before you fix the dashboard.

Give the reviewer `reportHtmlPath` for a comparison or `screenshotPath` for an inspection. Pass the output directory, route and viewport from that run to `get_visual_diff`. For a size change use `"region": "size"`. Use a numeric region only when it appears in `visual.regions`. Confirm intentional changes with the reviewer. Save each run in a separate directory if you need both reports.

Only change the app if the user requests a fix. After an authorized edit, keep the same route, viewport, session and policy. Change the output folder so you can inspect both runs.

## Install the agent guide

Version 0.13.1 includes a [guide](https://github.com/chaeho95/ui-review-kit/blob/v0.13.1/SKILL.md) and a source helper for agents. After you [install the package as a development dependency](getting-started.md#install), run this command at the root of your app.

```bash
pnpm exec urk init --skill
```

The command copies `SKILL.md` and `scripts/design-evidence.mjs` to `.agents/skills/ui-review-kit/`. Read the result for each file. `unchanged` means the files match. `skipped` can mean a local edit would be lost. Check those edits before you use `pnpm exec urk init --skill --force`.

Run [`pnpm exec urk doctor`](cli.md#set-up-a-project) to check the installed copy. A warning about a missing optional guide can give `doctor` exit code 1 even when Chromium starts.

Antigravity CLI can read this [workspace skill](https://antigravity.google/docs/skills/). To use the MCP tools alone, skip this step.

## Review sign-in and role-specific screens

Build a route-by-role table from the product requirements, route guards and test fixtures. Include a guest, a permitted role and a restricted role when the project defines them. Record the expected destination and a visible landmark for each row. Mark expectations without a source as unverified. [Check pages behind a sign-in](auth.md) has the commands, and [Compare screens by role](scenarios.md) has the format of a plan.

1. Use only approved test fixtures. Keep credentials and saved state contents out of the conversation and reports. Use a separate output directory for every role and attempt. For a guest, omit `storageState` and headers in MCP. Use `--no-config` with CLI inspections and comparisons to exclude saved credentials. For `audit`, omit sign-in flags. For `scenario`, omit `storageState` and `headerEnv` on the guest role. Neither command accepts `--no-config`.
2. Check each build with `inspect_url` first. Read `captureWarnings` and verify the landmark in the screenshot. A redirect, sign-in form or access denial may be correct for one role and a coverage gap for another. A sign-in form can return HTTP 200 at the requested URL.
3. Compare the same role on both builds with the same routes and viewports. A comparison accepts one state file for both builds. If the two environments require separate states, keep the inspections separate and mark the automated comparison unverified. Keep the original exit code.
4. Give the reviewer the role label, route, viewport, expected and observed screen, warnings, verdict and local evidence path. Use `get_visual_diff` with the matching output folder. If a required fixture is missing or has expired, report that row as unverified. Never substitute a different role.

After the last interaction, check a landmark with `visible`. A covered element can pass this check, so inspect the screenshot too. If the final check is missing or the CLI cannot confirm it after capture, mark coverage as unverified until you confirm both screenshots. Rerun with a specific landmark in a fresh output directory. Read `results[].review.checks[].captureWarnings` for completed roles. If a role exits with code 2, skip older reports. Check `error` and, when present, `failure.side`, `failure.step` and `failure.hint` for that role.

## Verify a noninteractive run

Start with one route and a fresh output directory. Ask the agent to use `inspect_url` and retrieve the screenshot with `get_visual_diff`. Confirm that the file exists and that the agent can describe a detail visible in the screenshot. A policy failure with exit code 1 still provides evidence.

After a fix, keep the same route, viewport and sign-in state. Choose a new `out` directory so the first screenshot stays available. For example, ask the agent to run this check.

> Recheck /pricing on mobile with the same account. Save the result in a new folder. Read both screenshots and report the overflow measurements, any capture warnings and both file paths.

If a client cannot ask for approval, check for canceled tool calls before you troubleshoot Chromium. Codex CLI can cancel calls in a noninteractive session. Antigravity CLI can report `SUCCESS` with an empty response and entries in `denied_actions`. Use an interactive session or your client's approved tool policy. The five check tools write files. `get_visual_diff` and `compare_history` only read saved evidence.

## Sections that moved

Links from earlier versions lead here.

- <a id="connect-an-mcp-client"></a>[Connect an MCP client](mcp.md#connect-a-client)
- <a id="tool-annotations"></a>[Tool annotations](mcp.md#tool-annotations)
- <a id="approval-prompts"></a>[Approval prompts](mcp.md#approval-prompts)
- <a id="handle-large-screenshots"></a>[Handle large screenshots](mcp.md#handle-large-screenshots)
- <a id="retry-a-failed-tool-call"></a>[Retry a failed tool call](mcp.md#retry-a-failed-tool-call)
- <a id="share-a-read-only-report"></a>[Share a read-only report](mcp.md#share-a-read-only-report)
- <a id="check-design-tokens-and-shared-components"></a>[Check design tokens and components](design-evidence.md)
- <a id="source-evidence-helper-scope-and-boundaries"></a>[Source evidence helper scope and boundaries](design-evidence.md#source-evidence-helper-scope-and-boundaries)
- <a id="review-procedure"></a>[Review procedure](design-evidence.md#review-procedure)
- <a id="check-a-design-policy"></a>[Check a design policy](design-evidence.md#check-a-design-policy)

[Previous: GitHub Actions and CI](ci.md) | [All guides](README.md) | [Next: MCP server](mcp.md)
