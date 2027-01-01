[ui-review-kit](../README.md) / [Guides](README.md) / Project

# Development

For a first comparison, [run two order pages](../README.md#try-the-order-summary) with Node.js. To work on the CLI or the viewer, use the demo app below. It exercises the layout, console and network checks, the accessibility report and three user roles.

## Run the repository demo

To see the results without building, open the [mobile comparison](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues), [accessibility review](https://chaeho95.github.io/ui-review-kit/audit/) or [role summary](https://chaeho95.github.io/ui-review-kit/roles/).

Use Node.js 22 and pnpm 12.11.2. If you already have the source, open the repository root and skip the clone step.

### Get the source

```bash
git clone https://github.com/chaeho95/ui-review-kit.git
cd ui-review-kit
```

### Generate the reports

The script prefers ports 4173 and 4174 and can choose free ports if those are busy. The viewer build can run in a test job. Install development dependencies before running the commands. Use these commands at the repository root.

```bash
pnpm install --frozen-lockfile
pnpm --filter ui-review-kit exec playwright install chromium
pnpm run build
pnpm run build:demo-report
```

Open `.demo-pages/index.html` for the guide. The reports are in `.demo-pages/demo/index.html`, `.demo-pages/audit/index.html` and `.demo-pages/roles/index.html`. If Finder hides the folder, run `open .demo-pages` from the repository root on macOS.

The demo script starts both servers and stops them when it finishes. The comparison and the `scenario` command both exit with code 1 because the demo contains deliberate errors. The audit exits with code 0. The script checks the exit codes and report contents. When those checks pass, it exits with code 0 and leaves the guide and six report files, including one for each role.

## Run two servers manually

Use this path to edit the demo. Complete the [setup steps](#generate-the-reports) through `pnpm run build`. If the [order example](../README.md#try-the-order-summary) is running, stop it first. It uses the same ports. Use `127.0.0.1` and the ports below so the role plan can reuse its test cookies.

**Terminal 1** starts the base version from the repository root.

```bash
VITE_DEMO_VARIANT=base pnpm --filter @ui-review-kit/demo-app dev --host 127.0.0.1 --port 4173 --strictPort --bypass-lock
```

**Terminal 2** starts the changed version from the same directory.

```bash
VITE_DEMO_VARIANT=head pnpm --filter @ui-review-kit/demo-app dev --host 127.0.0.1 --port 4174 --strictPort --bypass-lock
```

**Terminal 3** runs the CLI you just built. Run this at the repository root. In your own app, the equivalent is `pnpm exec urk` after a local install. The demo intentionally fails the comparison on `/pricing`, so expect exit code 1 and four checks. Keep the servers running for the CSS exercise below. Otherwise, stop each server with Ctrl+C.

```bash
node packages/cli/dist/index.js --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 --routes /,/pricing --no-open
```

## Change one rule and check again

With both servers running, compare the base build with itself in a third terminal. This check should pass. If the screenshots already differ, look for content that changes between page loads before you edit the CSS.

```bash
node packages/cli/dist/index.js --no-config --base http://127.0.0.1:4173 --head http://127.0.0.1:4173 --routes /pricing --viewports mobile --out .ui-review-kit/control --no-open
```

Now use the changed build on port 4174. Expect exit code 1. In `.ui-review-kit/before/report.html`, look for a banner wider than the viewport, a broken badge and a 500 response for `/api/plans`.

```bash
node packages/cli/dist/index.js --no-config --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 --routes /pricing --viewports mobile --out .ui-review-kit/before --no-open
```

In a disposable local copy, find `.pricing-wide-banner` in `examples/demo-app/src/styles.css`. Change only `width: 520px` and `min-width: 520px` to the two declarations below. Keep the other styles.

```css
.pricing-wide-banner {
  width: min(520px, 100%);
  min-width: 0;
}
```

Run the same comparison into a new directory.

```bash
node packages/cli/dist/index.js --no-config --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 --routes /pricing --viewports mobile --out .ui-review-kit/after --no-open
```

Open `.ui-review-kit/after/report.html`. The banner now fits. The badge still fails to load, `/api/plans` still returns 500 and the page still logs a pricing error. The comparison exits with code 1 again. [Compare the saved reports](reports.md#compare-report-history) and look for `layoutIssues: -1` in the second entry's `delta`. Restore both original declarations before running the tests or rebuilding the demo. Stop both servers with Ctrl+C.

## Build the live demo pages

If you ran the [repository demo](#run-the-repository-demo), you already have these pages. To rebuild them, stop the two manual servers first and restore the original CSS.

```bash
pnpm run build:demo-report
```

| Page                                                               | Command                                              | File in `.demo-pages/`                          |
| ------------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------- |
| [Guide](https://chaeho95.github.io/ui-review-kit/)                 | The README, guides and example sources               | `index.html`                                    |
| [Comparison](https://chaeho95.github.io/ui-review-kit/demo/)       | The comparison above, on `/` and `/pricing`          | `demo/index.html`                               |
| [Page review](https://chaeho95.github.io/ui-review-kit/audit/)     | `audit` on `/pricing` of the head build              | `audit/index.html`                              |
| [Results by role](https://chaeho95.github.io/ui-review-kit/roles/) | `scenario` with `examples/demo-app/roles/roles.json` | `roles/index.html` and one report for each role |

The script starts both demo variants and prints the size of each file in bytes. It stops when a page lacks one of the demo findings or contains a path from the build machine. Pass `--out` after the script path to write to another directory. Git ignores `.demo-pages/`.

To run the roles alone, start the two servers from the previous section and pass the plan to the CLI. Expect exit code 1.

```bash
node packages/cli/dist/index.js scenario examples/demo-app/roles/roles.json --out .ui-review-kit/roles
```

The page `/workspace` of the demo app reads the role from a plain cookie, so the two state files next to the plan hold no secret. A real app must take the role from a session that the server checks.

Pages publishes the guide and reports from `main`. The build reads the Markdown files and examples directly. Edit those files to change the text and `scripts/guide.html` to change the layout. Existing report links with a `#check=` or `#tab=` fragment still open the comparison. It also runs on manual start. Pull requests and release events do not trigger it.

## Run the end-to-end tests

Run `pnpm run test:e2e` after building in a Git checkout. The smoke test creates a temporary Git worktree from `HEAD`. If you see `Setup did not start`, check `git rev-parse --verify HEAD`. A ZIP of the source has no Git history. You can still use `pnpm run build:demo-report` to generate and keep the example reports.

If `inspect_url` reports `BROWSER_MISSING` but the CLI works, check which browser directory the MCP process can see. The smoke test starts an MCP client that can drop `PLAYWRIGHT_BROWSERS_PATH`. On Linux or macOS, run `(unset PLAYWRIGHT_BROWSERS_PATH XDG_CACHE_HOME && pnpm --filter ui-review-kit exec playwright install chromium)` as the same user to install Chromium in Playwright's default cache.

`test:e2e` runs the scripts in `scripts/run-e2e.mjs` at the same time, by default as many as half of the CPU cores and at least two. Each script gets its own temporary directory and free ports. The longer scripts also run their parts at the same time, and a failure names the part. The run continues after a failure, prints the log of every failed script at the end and exits with code 1. Set `E2E_CONCURRENCY=1` to run one script at a time, or start one script directly with `node scripts/e2e-smoke.mjs`. Add a new `scripts/e2e-*.mjs` file to the list in `scripts/run-e2e.mjs`. A test fails when one is missing.

## Keep the supported Node.js versions

The published CLI supports Node.js 20 and later. The repository builds with Node.js 22. Both the core and CLI packages use Node.js 20 types to catch calls to newer APIs during type checking.

On pull requests and pushes to `main`, CI runs `check`, `windows-worktree` and `e2e`. The Windows job checks Git worktrees, dependency copies, report paths, file locks, MCP, scenario plans and design evidence. The Linux job runs the end-to-end scripts and tests the composite action.

For broader coverage, open **Actions > Compatibility > Run workflow**, select your branch and choose a suite.

| Suite           | When to run it                                        | What it runs                                                                                         |
| --------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `windows-e2e`   | After changing paths, process handling or file access | The workspace tests and end-to-end scripts on Windows. Tests that require Unix behavior are skipped. |
| `node-versions` | After changing runtime APIs or dependencies           | A build with Node.js 22 followed by the end-to-end scripts on Node.js 20, 24 and 26.                 |
| `all`           | Before a release                                      | Both suites.                                                                                         |

To repeat a Node.js check locally, build with Node.js 22, switch to the version you want to test and run `node scripts/run-e2e.mjs`. To check a 100-route report twice, run the **CI** workflow manually.

## Check rendering changes

After the build, run these checks from the repository root.

```bash
node --test scripts/design-evidence.test.mjs
node scripts/e2e-policy.mjs
node scripts/e2e-audit.mjs
```

Run `node scripts/e2e-mcp-tools.mjs` after the build to call the MCP tools and the setup commands. The release check runs the same script on the published package.

The source test traces aliases and cycles. Check the active theme and [CSS fallback rules](https://www.w3.org/TR/css-variables/) in the browser. The policy test waits for a delayed control. The audit test checks a pixel below the viewport and the warning for a missing image.

A quiet network can precede the final render. Follow [Playwright's guidance on readiness](https://playwright.dev/docs/api/class-page#page-wait-for-load-state) and check [image decoding](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) before capture. For more examples, see the [study of visual test instability](https://www.sciencedirect.com/science/article/abs/pii/S0164121226000609).

## Source evidence helper scope and boundaries

The scope of `scripts/design-evidence.mjs` is frozen. Fix defects inside the [supported scope](design-evidence.md#source-evidence-helper-scope-and-boundaries), and keep the parser list and the syntax it reads as they are. The helper reads CSS custom properties in `.css`, `.scss` and `.less` files, static JSX through TypeScript 5, 6 or 7, relative named re-exports and an `export *` statement with one providing module.

Decline requests for `tsconfig` path aliases, bundler plugins, `export * as` namespaces, Sass or Less evaluation, CSS-in-JS, Vue or Svelte parsing, and specificity or shorthand modeling. Those cases belong to the browser capture, where the CLI and MCP tools record what the page renders. Add a new runtime check in `packages/core` when a review needs more evidence.

## Check large reports

Run `node scripts/e2e-viewer.mjs --large` after the build. The CLI compares 100 local routes at two viewport sizes. The test checks all 200 entries, opens the report offline and exercises keyboard navigation and route selection. It prints the HTML size in bytes and the elapsed time through capture and file reads. Viewer interaction time is separate from this measurement.

Start the CI workflow manually to run this check twice after the standard suite. Each run creates a new report. A failure stops the job. Push and pull request runs keep the 30-route fixture.

## Troubleshoot a fresh checkout

Run `pnpm test` at the repository root for the tests alone. It builds core before the CLI imports it. The full `pnpm run check` reuses the core build from type checking. A worker can run either command first, even if there is no `dist` directory yet.

| Symptom                                                     | What to do                                                                                                                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Failed to resolve entry for package "@ui-review-kit/core"` | For a filtered CLI test, run `pnpm --filter @ui-review-kit/core build` first or use `pnpm test` from the root.                                                                |
| `act is not a function` in viewer tests                     | Check for `NODE_ENV=production`. Run `NODE_ENV=test pnpm run check` in a POSIX shell. React's production build omits this test helper.                                        |
| `The viewer bundle contains the development sample report.` | Run `pnpm run build` from the root. The viewer uses production settings when the build inherits `NODE_ENV=test`. Check the Vite configuration if the sample is still present. |

If a job combines multiple test suites, a line such as `fail 0` can refer to just one suite. Check the command's exit code and the first error from the package that failed. Keep test-only variables local to the test step.

## Check the viewer size

Every report embeds the viewer, so `pnpm run build` ends with a size check. `packages/viewer/dist/index.html` must stay at or under 307,200 bytes (300 KiB). The check prints the size, the margin and the gzip size, and it fails when the bundle contains the development sample report. CI runs the same check after the build.

```bash
pnpm run check:viewer-budget
```

Pass another limit in bytes after `node scripts/check-viewer-budget.mjs`, or set `VIEWER_BUDGET_BYTES`, to see the failure message.

## Measure screenshot comparisons

Run `pnpm --filter @ui-review-kit/core test visual-diff` to check decode counts, mask totals and alternate encodings. The [PNG specification](https://www.w3.org/TR/png/) describes the lossless filters that allow different files to represent the same pixels.

Run the benchmark on an idle machine. Use the same Node.js version and hardware for both revisions.

```bash
pnpm --filter @ui-review-kit/core build
node scripts/benchmark-visual.mjs
```

Each JSON line describes one case in a fresh process. The script checks changed pixels, mask totals and overlap ratios on every run. It times only `compareScreenshots` and reports the median of seven runs after one warmup. The white 1440 x 3000 control has 57,600 changed pixels before masks. The masks occupy the top of the page.

The two largest cases use 1440 x 10000 images and 500 masks. The first compares identical files. The second changes 40 rows and expects 51,200 changed pixels outside the masks. Allow at least 2 GiB of free memory. The peak resident memory figure includes fixture setup and the Node.js runtime. It excludes browser capture. Compare several runs before you draw conclusions about memory use.

## Change a guide

`docs/README.md` sets the order of the guides. Add a new guide to that list and to the table in `README.md`. Include the category and links to adjacent guides. To show the guide on the website too, add it to the menu in `scripts/guide.html`. The website leaves out the `Project` guides and links to them on GitHub. Keep the root README short because npm displays it on the package page. This test identifies broken links by file.

```bash
node --test scripts/docs.test.mjs
```

If you move a section, keep its original heading or anchor and link to its new location. Earlier npm releases still point to the old address.

## Verify a published version

The Verify published CLI workflow waits up to 15 minutes for the exact version and its tarball on npm. It checks every 30 seconds and retries temporary network failures. It runs installation and browser checks once after both resources are available.

If publication succeeds but verification fails, check the failed step. Rerun only Verify published CLI with the same version after the registry catches up. Investigate installation or browser errors before you retry. Keep the existing tag and published version.

## Contribute

Start with the [development guidelines](https://github.com/chaeho95/ui-review-kit/blob/main/AGENTS.md). Fork the repository, create a branch for one change and add a regression test for a bug fix. Use the [pull request template](https://github.com/chaeho95/ui-review-kit/blob/main/.github/pull_request_template.md) to explain what changed, how you tested it and which cases remain unverified.

Run these checks from the repository root after you install dependencies and Chromium.

```bash
pnpm peers check
pnpm run check
pnpm run build
pnpm run test:e2e
pnpm --filter ui-review-kit pack --dry-run
```

If one of these commands fails, check the [fresh checkout notes](#troubleshoot-a-fresh-checkout).

In a local Git checkout with Husky enabled, `pnpm install` sets up three Git hooks. The pre-commit hook runs ESLint and Prettier on staged files. The commit-msg hook checks the message format in the guidelines. The pre-push hook runs `pnpm run check`. If a hook does not run, restore the hook path with `node scripts/prepare.mjs`. `pnpm run check` reports a wrong hook path in a local checkout.

To [report a bug](https://github.com/chaeho95/ui-review-kit/issues/new), include the CLI version, operating system, Node.js version, a minimal reproduction and the expected and actual results. Replace private URLs and account data with test values. Keep authentication files, headers and private screenshots out of public issues. Review reports before you attach them.

[Previous: Upgrade notes](upgrading.md) | [All guides](README.md)
