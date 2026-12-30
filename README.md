# ui-review-kit

[![npm version](https://img.shields.io/npm/v/ui-review-kit)](https://www.npmjs.com/package/ui-review-kit)
[![Node.js version](https://img.shields.io/node/v/ui-review-kit)](https://www.npmjs.com/package/ui-review-kit)
[![CI status](https://github.com/chaeho95/ui-review-kit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/chaeho95/ui-review-kit/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](https://github.com/chaeho95/ui-review-kit/blob/main/LICENSE)

Compare the same page on two running builds in Chromium. One local HTML report shows both screenshots, layout changes, new console errors and failed requests. You can start without an account or saved baseline images.

[Read the guide](https://chaeho95.github.io/ui-review-kit/) | [Open the mobile demo](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues) | [Try Vite or Next.js](https://chaeho95.github.io/ui-review-kit/#frameworks)

## Try a mobile review

[PR #250](https://github.com/chaeho95/ui-review-kit/pull/250) shows how to catch a total pushed off the screen and check the fix. Try a harder case on these sample pages. A plan card already sticks out by 5px on mobile. One edit makes it 145px too wide and hides the green status indicator.

Run each command separately with Node.js 20 or later, pnpm and a POSIX shell. The first comparison should exit with **1**. In ui-review-kit 0.12.7, `--fail-on visual` catches the wider card even though the original already overflows.

```bash
pnpm dlx playwright@1.66.1 install chromium
demo=https://chaeho95.github.io/ui-review-kit/try
pnpm dlx ui-review-kit@0.12.7 --no-config --base "$demo/base/" --head "$demo/head/" --routes / --viewports mobile --fail-on visual --no-open --out .ui-review-kit/wide
pnpm dlx ui-review-kit@0.12.7 --no-config --base "$demo/base/" --head "$demo/fixed/" --routes / --viewports mobile --fail-on visual --no-open --out .ui-review-kit/recheck
```

Open `report.html` in each output folder. The second run restores the card from 520px to 380px. It exits with **0**, but the original 5px overflow remains. Zoom in beside "Active subscription" to find the missing 8 by 8 indicator. [Use the same steps on your app](#compare-one-page).

## Quick start

| What do you have?           | Start here                                                                                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two servers or preview URLs | [Compare one page](#compare-one-page)                                                                                                                                                                     |
| Changes in a Git checkout   | [Compare Vite or Next.js with a branch](https://github.com/chaeho95/ui-review-kit/blob/main/docs/getting-started.md#compare-your-changes-with-main)                                                       |
| One URL                     | [Inspect a page](https://github.com/chaeho95/ui-review-kit/blob/main/docs/getting-started.md#check-one-page) for screenshots and terminal output                                                          |
| No app yet                  | [Try the hosted pages](#try-a-mobile-review), [run locally](#try-the-order-summary) or [edit a Vite or Next.js example](https://github.com/chaeho95/ui-review-kit/blob/main/examples/first-run/README.md) |

### Compare one page

Have two URLs? Replace the addresses below. To try the command with sample pages, [start the order summary first](#try-the-order-summary). Use the older build as `--base` and the one you're reviewing as `--head`. Set `--routes` to a path both builds serve.

Run the first command once to install Chromium. The second runs the CLI with Node.js 20 or later, pnpm and a POSIX shell. [Use npm or install locally](https://github.com/chaeho95/ui-review-kit/blob/main/docs/getting-started.md#install) if you prefer.

```bash
pnpm dlx playwright@1.66.1 install chromium
pnpm dlx ui-review-kit@0.12.7 --no-config \
  --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 \
  --routes / --viewports mobile --out .ui-review-kit/first --no-open
```

On exit `0` or `1`, open `.ui-review-kit/first/report.html`. On macOS, run `open .ui-review-kit/first/report.html`. Check a heading or button you recognize in both screenshots. A server can return the home page for an unknown route with status 200. With a CLI build that lists `--expect-visible` in `--help`, [require an element unique to the page](https://github.com/chaeho95/ui-review-kit/blob/main/docs/compare.md#verify-the-screen).

| Exit code | What to do                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------- |
| `0`       | Review any visual changes. A color change alone can produce `WARN` and still pass.              |
| `1`       | Open `Issues` to find the element or request that failed. For a visual failure, check `Visual`. |
| `2`       | Read the terminal error. A report in the folder may belong to an older run.                     |

### Try the order summary

The [order pages](https://github.com/chaeho95/ui-review-kit/blob/main/examples/preview.mjs) live in this repository. If you already have the source, skip the checkout.

```bash
git clone --depth 1 https://github.com/chaeho95/ui-review-kit.git
cd ui-review-kit
```

From the repository root, start both versions with Node.js. You can skip installing the repository's dependencies.

```bash
node examples/preview.mjs
```

Leave this terminal running. Open a second terminal in the same directory. The example uses ports 4173 and 4174. **Expect exit code `1` on the first comparison.** At mobile width the new version pushes the total off screen. [Run the comparison above](#compare-one-page) in the second terminal, then [check the fix](#check-the-fix).

### Check the fix

In the order example, `Issues` flags a 145px overflow. The `main` element is 520px wide on a 375px screen.

1. In the first terminal, press Ctrl+C and run `node examples/preview.mjs --fixed`.
2. In the second terminal, repeat the comparison with `--out .ui-review-kit/restored` to keep both reports.
3. Open `.ui-review-kit/restored/report.html`. Both screenshots should show the $24.00 total and the command should exit with `0`. Stop the servers with Ctrl+C.

## Read the pricing report

[Open the accessibility audit](https://chaeho95.github.io/ui-review-kit/audit/) to check one page or [compare three user roles](https://chaeho95.github.io/ui-review-kit/roles/) to review a signed-in flow.

A CSS fix can clear one issue while the check still fails. Open the [pricing demo](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues) and look at `Issues`. The banner extends 157px beyond the viewport. A badge also fails to load, and `GET /api/plans` goes from 200 to 500. [Fix just the banner](https://github.com/chaeho95/ui-review-kit/blob/main/docs/development.md#change-one-rule-and-check-again) and compare the two reports.

![The mobile pricing check lists a wide banner, a broken badge and an API request that failed.](docs/assets/report-regressions.png)

## What it checks

| Check       | What to look for                                                         | Default comparison                                                     |
| ----------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Screenshots | Pixels, colors, movement and page size                                   | Review changes. Add `--fail-on visual` to fail on counted differences. |
| Layout      | Horizontal overflow and broken images                                    | Fails on new issues. The source build also flags increased overflow.   |
| Console     | Errors, uncaught exceptions and hydration warnings                       | Fails on new errors                                                    |
| Network     | Matching fetch or XHR responses that move from below 400 to 400 or above | Fails on those transitions                                             |
| JSON        | Added or removed top-level keys                                          | For review                                                             |

For a single URL, `inspect` prints the findings and saves screenshots. Use [`audit`](https://github.com/chaeho95/ui-review-kit/blob/main/docs/audit.md) for an accessibility and design report. See [what the checks measure](https://github.com/chaeho95/ui-review-kit/blob/main/docs/checks.md) for thresholds and request matching.

## Save settings for your project

After a [local install](https://github.com/chaeho95/ui-review-kit/blob/main/docs/getting-started.md#install), run `pnpm exec urk init --config`. Replace the two URLs in `ui-review-kit.config.json` and run `pnpm exec urk`. Leave out `--no-config` so the CLI reads your settings. Choose a fresh `--out` folder to keep each report.

If setup fails, run `pnpm exec urk doctor`. When the only warning is a missing agent guide, you can still compare pages. The guide is optional even though `doctor` exits with code 1.

## Automate the checks

### GitHub Actions

Start with the [complete workflow](https://github.com/chaeho95/ui-review-kit/blob/main/docs/ci.md#compare-a-pull-request-with-its-base-branch). It includes the checkout history and the config file. The action normally uploads the report and attempts to comment on the PR. The example turns both off. Logs and a job summary can still include route names.

### AI agents

Connect [Codex CLI](https://github.com/chaeho95/ui-review-kit/blob/main/docs/mcp.md#codex-cli), [Claude Code](https://github.com/chaeho95/ui-review-kit/blob/main/docs/mcp.md#claude-code) or [Antigravity CLI](https://github.com/chaeho95/ui-review-kit/blob/main/docs/mcp.md#antigravity-cli) over MCP. Check [tool permissions](https://github.com/chaeho95/ui-review-kit/blob/main/docs/mcp.md#approval-prompts) before allowing shell commands or interactions.

With the [order summary](#try-the-order-summary) running, try this prompt.

> Use `compare_urls` to compare http://127.0.0.1:4173 and http://127.0.0.1:4174 on `/` at mobile width. Check both screenshots. Can I see the $24.00 total on each page? Show the overflow in pixels, any capture warnings and the report path. Leave the app unchanged.

## Guides

[Open the single-page guide](https://chaeho95.github.io/ui-review-kit/#index) or [browse the guides by task](https://github.com/chaeho95/ui-review-kit/blob/main/docs/README.md).

<details>
<summary>All guides on GitHub</summary>

| Category          | Guides                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start             | [Get started](https://github.com/chaeho95/ui-review-kit/blob/main/docs/getting-started.md)                                                                                                                                                                                                                                                                                                                                                                                                  |
| Check and compare | [Compare two versions](https://github.com/chaeho95/ui-review-kit/blob/main/docs/compare.md), [Read a report](https://github.com/chaeho95/ui-review-kit/blob/main/docs/reports.md), [Review accessibility and design](https://github.com/chaeho95/ui-review-kit/blob/main/docs/audit.md), [Check pages behind a sign-in](https://github.com/chaeho95/ui-review-kit/blob/main/docs/auth.md), [Compare screens by role](https://github.com/chaeho95/ui-review-kit/blob/main/docs/scenarios.md) |
| Automate          | [GitHub Actions and CI](https://github.com/chaeho95/ui-review-kit/blob/main/docs/ci.md), [Review with an AI agent](https://github.com/chaeho95/ui-review-kit/blob/main/docs/agents.md), [MCP server](https://github.com/chaeho95/ui-review-kit/blob/main/docs/mcp.md), [Check design tokens and components](https://github.com/chaeho95/ui-review-kit/blob/main/docs/design-evidence.md)                                                                                                    |
| Reference         | [Commands and options](https://github.com/chaeho95/ui-review-kit/blob/main/docs/cli.md), [Config file](https://github.com/chaeho95/ui-review-kit/blob/main/docs/configuration.md), [What the checks measure](https://github.com/chaeho95/ui-review-kit/blob/main/docs/checks.md), [Private data](https://github.com/chaeho95/ui-review-kit/blob/main/docs/privacy.md), [Troubleshooting](https://github.com/chaeho95/ui-review-kit/blob/main/docs/troubleshooting.md)                       |
| Project           | [Upgrade notes](https://github.com/chaeho95/ui-review-kit/blob/main/docs/upgrading.md), [Development](https://github.com/chaeho95/ui-review-kit/blob/main/docs/development.md)                                                                                                                                                                                                                                                                                                              |

</details>

## Limits

- The checks run in Chromium. Test Firefox and Safari separately.
- Both versions must run during a comparison. The CLI sends no usage data. The browser still contacts the services your app uses.
- Content that changes between captures, such as an animated image, can produce a diff on every run. Use `--mask` to cover it in screenshots. Layout checks still run.

Review [what the report contains](https://github.com/chaeho95/ui-review-kit/blob/main/docs/privacy.md) before sharing screenshots and console messages. See [limits](https://github.com/chaeho95/ui-review-kit/blob/main/docs/checks.md#limits) for changes the default settings can miss.

## Contribute

To report an unexpected result, [open an issue](https://github.com/chaeho95/ui-review-kit/issues/new) with your CLI version, operating system and the smallest page that reproduces the problem. Leave tokens and private screenshots out. For a security problem, follow the [private reporting instructions](https://github.com/chaeho95/ui-review-kit/security/policy) instead. The [development guide](https://github.com/chaeho95/ui-review-kit/blob/main/docs/development.md) explains how to run the demo and the tests. The code is under the [MIT license](https://github.com/chaeho95/ui-review-kit/blob/main/LICENSE).
