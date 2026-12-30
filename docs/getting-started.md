[ui-review-kit](../README.md) / [Guides](README.md) / Start

# Get started

Start with a page you can open without signing in. If you have no app yet, [compare three hosted pages](../README.md#try-a-mobile-review), [try the order summary](../README.md#try-the-order-summary) or [copy a Vite or Next.js example](../examples/first-run/README.md). You can also [view a finished report](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues).

| What you want to check                                    | Command pattern after a pnpm install             | Where to look     |
| --------------------------------------------------------- | ------------------------------------------------ | ----------------- |
| [One URL](#check-one-page)                                | `pnpm exec urk inspect URL`                      | Terminal and PNGs |
| [Two running versions](#compare-two-running-versions)     | `pnpm exec urk --base URL --head URL`            | `report.html`     |
| [Your edits against Git](#compare-your-changes-with-main) | `pnpm exec urk --base-ref REF --serve-cmd "CMD"` | `report.html`     |

Replace `URL`, `REF` and `CMD` with your URL, Git reference and server command. The published CLI supports Node.js 20 or later. Use Node.js 22 and pnpm 12.11.2 to [build this repository](development.md#run-the-repository-demo).

## Install

Run one of these pairs of commands from your app's root directory. The first adds `ui-review-kit` to your dev dependencies. The second installs the browser Playwright needs. Let the download finish, including the headless shell.

### pnpm

```bash
pnpm add -D ui-review-kit@0.12.7
pnpm dlx playwright@1.66.1 install chromium
```

### npm

After installation, use `npx urk` wherever the examples use `pnpm exec urk`.

```bash
npm install -D ui-review-kit@0.12.7
npx playwright@1.66.1 install chromium
```

### Run once

To leave your package files unchanged, follow the [one-time example](../README.md#compare-one-page). Install Chromium once for the required Playwright version. Run the CLI with `pnpm dlx ui-review-kit@0.12.7` or `npx ui-review-kit@0.12.7`. If the CLI requests another Chromium build, run the exact command it prints in the same environment.

### Before you run a check

The commands below assume a local install. They use `--no-config` to skip existing project settings. Add `.ui-review-kit/` to your app's `.gitignore`. Reports can contain private data, including screenshots. In PowerShell, put each multiline command on one line without the trailing backslashes.

To verify the browser installation, run `pnpm exec urk doctor`. If Chromium starts and the only warning is about a missing agent guide, you can continue. [Read the setup output](#diagnose-setup) if you're unsure.

## From the sample to your app

Open the [original card](https://chaeho95.github.io/ui-review-kit/try/base/), [wider card](https://chaeho95.github.io/ui-review-kit/try/head/) and [card with the width restored](https://chaeho95.github.io/ui-review-kit/try/fixed/). Each should say "Team plan". Run the [two mobile comparisons](../README.md#try-a-mobile-review). Keep the base, viewport and policy the same and save each report in a separate folder. If the pages are unavailable, [run the order example locally](../README.md#try-the-order-summary).

With ui-review-kit 0.12.7 from npm, `--fail-on visual` catches the width change. The source build also counts increased overflow under the default policy. Add `--json` to the second comparison and check `checks[0].visual.diffPixels`. The missing indicator accounts for 64 pixels even though the command exits with 0.

If `--help` lists `--expect-visible`, use `--expect-visible '#pricing'` for these hosted pages on `/`. For your own app, [choose a marker unique to the intended page](compare.md#verify-the-screen).

## Compare two running versions

Open each URL first. Keep both servers running. The example uses the [order pages](../README.md#try-the-order-summary). For your own app, replace both URLs and choose a route that exists on both versions.

```bash
pnpm exec urk --no-config \
  --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 \
  --routes / --viewports mobile --out .ui-review-kit/first
```

Open `.ui-review-kit/first/report.html` and [read the result](#read-the-result). On macOS, run `open .ui-review-kit/first/report.html` from the same directory. For previews under different folders, see [paths in URLs](compare.md#use-a-url-with-a-path).

## Compare your changes with main

Use this mode if your app is in Git and you want to check uncommitted changes. The CLI runs the same dev command in your checkout and in a temporary worktree at the reference commit.

1. Stop any dev server already running in this checkout. Check that you trust the code in both versions.
2. Run `git rev-parse --verify main`. If your base is `origin/main` or a tag, use that reference in place of `main` below.
3. Choose the command for your framework. Leave `{port}` as written. The CLI assigns a different port to each server.

Use the command for your app's `dev` script. In an npm project, replace `pnpm exec urk` with `npx urk` **and** change the server command inside the quotes. Both examples compare `/` at 375px. Pick a different route if your app redirects visitors from `/`.

### Vite

Run this in a project whose `dev` script starts Vite. For a working copy you can edit, [try the Vite example](../examples/first-run/README.md).

```bash
pnpm exec urk --no-config --base-ref main \
  --serve-cmd "pnpm dev --host 127.0.0.1 --port {port} --strictPort" \
  --routes / --viewports mobile --out .ui-review-kit/vite
```

Open `.ui-review-kit/vite/report.html`. [Check the working tree](compare.md#compare-your-working-tree-with-git) for files created by your package manager or dev command. For npm, the server command is `npm run dev -- --host 127.0.0.1 --port {port} --strictPort`.

### Next.js

Use a `dev` script that runs `next dev`. On Windows, add `--base-setup-cmd "pnpm install --frozen-lockfile"` to this command for a pnpm project. On other systems, include that option when the base needs different dependency versions. Use the matching lockfile and package manager.

```bash
pnpm exec urk --no-config --base-ref main \
  --serve-cmd "pnpm dev --hostname 127.0.0.1 --port {port}" \
  --routes / --viewports mobile --out .ui-review-kit/next
```

Open `.ui-review-kit/next/report.html`. The [Next.js sample](../examples/first-run/README.md) uses `/pricing` and webpack with polling. The command above uses your default dev server on `/`. For npm, use `npm run dev -- --hostname 127.0.0.1 --port {port}` and `npm ci` for base setup with a compatible lockfile. If the first compile takes longer than 30 seconds, try `--ready-timeout 90000`. For a page such as `/pricing`, set both `--ready-path /pricing` and `--routes /pricing`. If Next.js reports `unable to start FSEvent stream` on macOS, see the [file watching workaround](troubleshooting.md#a-server-does-not-start). Both Git examples expect a server on `127.0.0.1`. See [base dependencies](compare.md#packages-of-the-base-version) and [server errors](troubleshooting.md#a-server-does-not-start).

### Check that the comparison catches a change

The [sample apps](../examples/first-run/README.md) start with the same page in both versions. In your own app, choose a route that matches the base commit. Confirm the first comparison passes before you edit anything.

To try an overflow, give a block on the page a fixed width of `520px`. Run the same command with `--out .ui-review-kit/wide`. At mobile width, look for a new horizontal overflow in `Issues` and exit code `1`. If the block starts at the left edge and nothing clips it, it extends 145px past the viewport. A page margin changes that number.

Undo just that CSS edit and repeat with `--out .ui-review-kit/restored`. The new overflow should disappear. If the command still exits with `1`, check the other findings in `Issues`.

## Check one page

If you only have one version running, pass its URL to `inspect`. Replace the sample URL with the page you want to check.

```bash
pnpm exec urk inspect http://127.0.0.1:3000/ --no-config --viewports mobile --out .ui-review-kit/one
```

`inspect` prints the findings and saves a PNG in `.ui-review-kit/one/images/`. It doesn't create an HTML report. Omit `--viewports mobile` to check both desktop and mobile widths. Add `--json` for selectors, messages and request paths. To see which issues are new, [compare two versions](#compare-two-running-versions).

## Diagnose setup

`urk` is the short name of `ui-review-kit`. Run `pnpm exec urk doctor` to check Node.js, Chromium, the config file and the optional agent guide. On a new project, you may see this warning.

```text
OK      node: Node.js 22.23.4
OK      chromium: Chromium starts.
OK      config: No ui-review-kit.config.json. It is optional.
WARNING skill: Missing in .agents/skills/ui-review-kit: SKILL.md, scripts/design-evidence.mjs.
        Run "ui-review-kit init --skill". Skip this if your agent uses the MCP tools alone.
```

Here, Chromium started and only the guide is missing. You can still compare pages even though `doctor` exits with code 1. If it exits with code 2, [check the setup error](cli.md#set-up-a-project) before you continue.

## Read the result

The [order example](../README.md#try-the-order-summary) has one new problem. The total is off screen because `main` is 145px wider than the viewport. In the [pricing demo](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues), several things break at once. The screenshot below shows the pricing demo.

In an interactive local terminal, a comparison normally opens `report.html` in its output folder. The default folder is `.ui-review-kit/`. The examples above set a different folder with `--out`. Add `--no-open` to keep the report closed. Check the screenshots and warnings first, even on exit 0. For example, a Vite app with no pricing route can show its home page at `/pricing` and return HTTP 200. Look for a heading, price or button that only appears on the page you meant to test.

![The Issues tab for the mobile pricing page of the demo lists a wide banner, a broken image, three console errors and an API call that changed from HTTP 200 to 500.](assets/report-regressions.png)

On the demo's mobile pricing page, select `Issues`. The right edge of `div.pricing-wide-banner` reaches 532px in a 375px viewport. The browser couldn't load `/missing-badge.png`, and `GET /api/plans` changed from HTTP 200 to 500. Switch to `Visual` to see the changed pixels. Press `N` for the next check with an issue or `?` for keyboard shortcuts. See [Read a report](reports.md) for the other comparison modes.

Use this table for comparisons and inspections. [Other commands](cli.md#exit-codes) have different policies.

| Exit code | Meaning                          | What to do                                                                |
| --------- | -------------------------------- | ------------------------------------------------------------------------- |
| `0`       | The run met your policy.         | Look at the visual changes that the policy allows.                        |
| `1`       | A finding triggered `--fail-on`. | Check the screenshot before changing the page.                            |
| `2`       | The run did not finish.          | Read the error. A report in the output folder can be from an earlier run. |

A color change alone can produce `WARN` and exit code `0`. With `--fail-on visual`, the same `WARN` can exit with code `1`. [Choose what fails a run](compare.md#choose-what-fails-a-run) shows how to change that.

## Save your settings

Keep the config that came with either sample app. In your own project, save the options you reuse in `ui-review-kit.config.json` at the project root. Run `pnpm exec urk` without arguments to use them.

This example assumes Vite and an `origin/main` reference. For Next.js, change `serveCmd` to `pnpm dev --hostname 127.0.0.1 --port {port}`. If you only have a local `main` branch, set `baseRef` to `main`.

```json
{
  "$schema": "https://raw.githubusercontent.com/chaeho95/ui-review-kit/main/packages/cli/ui-review-kit.schema.json",
  "baseRef": "origin/main",
  "serveCmd": "pnpm dev --host 127.0.0.1 --port {port} --strictPort",
  "routes": ["/", "/pricing"],
  "viewports": ["desktop", "mobile", "tablet:768x1024"],
  "mask": [".timestamp"]
}
```

An option on the command line takes precedence over the corresponding setting in the file. With the `$schema` line, editors such as VS Code complete and check the keys. Replace `/pricing` and `.timestamp` with a route and selector from your app, or omit them.

To generate a starter file instead, run `pnpm exec urk init --config`. It sets `base`, `head` and `open: false`. For Git, remove both URLs and set `baseRef` and `serveCmd`. Remove `--no-config` from any comparison or inspection that should read the file. Plain `init` also installs the guide for agents and prints an MCP entry. The [config file](configuration.md) page lists every key.

## Continue

| I want to                                         | Read                                    |
| ------------------------------------------------- | --------------------------------------- |
| Compare two deployed previews                     | [Compare two versions](compare.md)      |
| Check pages that need an account                  | [Check pages behind a sign-in](auth.md) |
| Run the comparison for every pull request         | [GitHub Actions and CI](ci.md)          |
| Let an AI agent run the checks                    | [Review with an AI agent](agents.md)    |
| Find out why a run stopped or a change is missing | [Troubleshooting](troubleshooting.md)   |

[All guides](README.md) | [Next: Compare two versions](compare.md)
