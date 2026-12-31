[ui-review-kit](../README.md) / [Guides](README.md) / Automate

# GitHub Actions and CI

## Compare a pull request with its base branch

Use this workflow for a trusted Vite project that serves `/` with `pnpm dev`. Check that both revisions have a `dev` script and a `pnpm-lock.yaml` file. Pin pnpm in the `packageManager` field of `package.json`.

The example runs on pull requests targeting `main`. It compares the fetched `origin/main` with the checkout that GitHub Actions builds for the pull request. To target another branch, change both `branches` and `baseRef`. Use a specific base commit if you need an exact revision.

Use test data. The workflow installs dependencies and runs code from the checkout. It leaves PR comments and artifact uploads off. The job summary and logs can still contain URLs and warnings. Leave this check optional while you evaluate it.

Save this file as `ui-review-kit.config.json` at the project root. Use a path available on both builds.

```json
{
  "baseRef": "origin/main",
  "serveCmd": "pnpm dev --host 127.0.0.1 --port {port} --strictPort",
  "baseSetupCmd": "pnpm install --frozen-lockfile",
  "routes": ["/"],
  "viewports": ["mobile"]
}
```

Save this workflow in `.github/workflows/ui-review.yml`.

```yaml
name: UI review
on:
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  ui-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - uses: chaeho95/ui-review-kit@v0.13
        id: review
        with:
          config: ui-review-kit.config.json
          fail-on: none
          comment: 'false'
          upload-artifact: 'false'
```

### Check the first run

Open the workflow run and read the job summary. For the config above, look for one check on `/` at mobile width. Expect no PR comment or downloadable artifact. The action writes `.ui-review-kit/report.html` on the runner. To see the screenshots, [repeat the comparison locally](compare.md#compare-your-working-tree-with-git) or enable an artifact after you review the [data it contains](privacy.md).

The report can say `fail` while the job passes. The example sets `fail-on: none` in CI so you can review findings first. Execution errors still fail the job. To block merges on new regressions, set `fail-on: regressions` and make the check required. This override leaves your local config unchanged.

If setup fails, check these settings first.

- `fetch-depth: 0` fetches the history the CLI needs to resolve `origin/main` in the temporary worktree.
- `pnpm/action-setup` reads the pnpm version from `package.json`. Update the lockfile if a frozen install fails because it no longer matches the manifest.
- `baseSetupCmd` installs the base revision's dependencies. Without it, the base can use packages from the current checkout. Keep it when a PR changes dependencies.

### Publish the results

To post a summary on the PR, set `comment: 'true'`. Grant `pull-requests: write` only to a trusted workflow. Enable `upload-artifact: 'true'` separately after checking [the report contents](privacy.md). A later step can read `steps.review.outputs.status` because the action has `id: review`. The other outputs are `exit-code`, `report-html`, `report-json` and `summary-markdown`.

## Compare two running servers

Use this step when the runner can open both `/` and `/pricing` at the addresses below. For two deployed previews, replace the URLs. With explicit URLs and no local config, you can skip checkout. Use a runner with Node.js and npx available. The example enforces the default regression policy.

```yaml
- uses: chaeho95/ui-review-kit@v0.13
  with:
    base-url: http://127.0.0.1:4173
    head-url: http://127.0.0.1:4174
    routes: /,/pricing
    fail-on: regressions
    comment: 'false'
    upload-artifact: 'false'
```

## Set the inputs of the action

An input that you set wins over a [config file](configuration.md). If you omit `fail-on`, the action uses `failOn` from the config or defaults to `regressions`. The action installs the Chromium build that its CLI version needs, even if your project uses another version of Playwright. If the CLI cannot be installed or started, `status` is `error` and `exit-code` is `2`.

Set `expect-visible` to a CSS selector for an element unique to the intended page, such as `expect-visible: '#pricing'`. The action then ends with code 2 if a build shows a sign-in page or an error page instead. The selector must match one visible element on every route, so list routes that share it or use a separate step for each page. The input needs CLI 0.13.0 or later. If you leave it empty, the action uses `expectVisible` from the config file, which needs a CLI newer than 0.13.1. Read [how the CLI verifies the screen](compare.md#verify-the-screen).

Set `color-scheme: dark` to capture the dark theme of pages that follow `prefers-color-scheme`. Set `light` explicitly to request it. An empty input follows `colorScheme` in the config, then defaults to light. Unsupported values end the run with code 2. The action passes `--no-open`, its own `--out` and `--markdown-out`, even when the config sets those keys.

The default artifact, `ui-review-kit-report`, includes the reports, Markdown summary and PNGs. If a fork's read-only token prevents a comment, the action warns you and preserves the CLI exit code.

The [action definition](https://github.com/chaeho95/ui-review-kit/blob/main/action.yml) lists all inputs and outputs on `main`. The action revision and the CLI package version are separate. Set `version` to choose a published CLI or `cli-path` to test a local build.

## Decide what fails CI

| Exit code | Meaning                                 | Next step                                                                                            |
| --------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `0`       | The run met the selected policy.        | Check visual changes if the task affects appearance.                                                 |
| `1`       | The run completed and broke the policy. | Read the results, fix the affected route and repeat the check.                                       |
| `2`       | The CLI could not complete the run.     | Read `error.code`, `error.message` and `error.hint` in JSON mode. Discard results from earlier runs. |

The default policy, `--fail-on regressions`, fails on new layout issues, counted console errors or network regressions. Inspect evaluates the current page on its own. Compare also accepts `--fail-on visual`, which adds pixel changes to those failure conditions. With `--fail-on none`, a completed run exits 0 even when the report shows failures. Execution errors still exit 2.

The report badge describes the checks. The Failed filter follows the policy for that run. For example, a visual change alone produces WARN. With `--fail-on visual`, that check appears under Failed and the CLI exits 1. The Issues tab counts all listed changes, even warnings that pass the policy.

The other options of a comparison, such as the [screen sizes and the theme](compare.md#choose-the-screen-sizes-and-the-theme), work the same way through the config file.

[Previous: Compare screens by role](scenarios.md) | [All guides](README.md) | [Next: Review with an AI agent](agents.md)
