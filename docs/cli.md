[ui-review-kit](../README.md) / [Guides](README.md) / Reference

# Commands and options

After a [local install](getting-started.md#install), run `pnpm exec urk` in your project. In an npm project, use `npx urk` after installing `ui-review-kit`. For a one-time run, use the full package name, for example `pnpm dlx ui-review-kit@0.13.2 --help`.

The table uses `urk` for brevity. Replace `URL`, `REF` and the other uppercase arguments with your values. Quote server commands that contain spaces.

| Command                                | Use                                                    | Guide                                              |
| -------------------------------------- | ------------------------------------------------------ | -------------------------------------------------- |
| `urk --base-ref REF --serve-cmd CMD`   | Compare your working tree with a branch, tag or commit | [Compare two versions](compare.md)                 |
| `urk --base URL --head URL`            | Compare two running servers                            | [Compare two versions](compare.md)                 |
| `urk inspect URL`                      | Check one running app                                  | [Get started](getting-started.md)                  |
| `urk audit URL`                        | Review the accessibility and design of one page        | [Review accessibility and design](audit.md)        |
| `urk scenario PLAN.json --out DIR`     | Compare what each role sees after clicks and input     | [Compare screens by role](scenarios.md)            |
| `urk history OLD.json NEW.json`        | Count what changed between saved reports               | [Read a report](reports.md#compare-report-history) |
| `urk init` and `urk doctor`            | Set up a project and check the setup                   | [Set up a project](#set-up-a-project)              |
| `urk mcp`                              | Start the MCP server for an AI agent                   | [MCP server](mcp.md)                               |
| `urk mcp-http REPORT.json --port PORT` | Let an MCP client read one saved report                | [Share a report](mcp.md#share-a-read-only-report)  |

## Set up a project

For CLI comparisons, `pnpm exec urk init --config` creates a starter config. You can also run a comparison without any setup files.

Run the following commands from your app's root if you also want the agent guide and an MCP client entry.

```bash
pnpm exec urk init
pnpm exec urk doctor
```

`init` creates `ui-review-kit.config.json`, copies the [agent guide](agents.md#install-the-agent-guide) to `.agents/skills/ui-review-kit/` and prints an MCP client entry. To register the server, follow the [setup instructions for your CLI](mcp.md#connect-a-client). To run only selected steps, pass `--config`, `--skill` or `--mcp`. Existing files with different content are marked `skipped`. Review local edits before using `--force` to replace files. `init` skips symbolic links even with `--force`.

The generated URLs point to ports 4173 and 4174. Replace them with your own running servers, or switch to a [Git comparison](configuration.md#compare-your-working-tree-with-a-branch). `doctor` checks Node.js, launches Chromium once and validates the config and guide. It doesn't start your app or test those URLs.

| Exit code | `doctor`                                                        | `init`                                              |
| --------- | --------------------------------------------------------------- | --------------------------------------------------- |
| `0`       | All setup checks passed.                                        | Finished. A skipped file does not change the code.  |
| `1`       | The optional agent guide is missing, unreadable or out of date. | Not used.                                           |
| `2`       | Check Node.js, Chromium, the config and the flags.              | A wrong option or a file that could not be written. |

A missing config is fine. If the only warning concerns the agent guide, you can still run comparisons. In a shell that stops on nonzero exits, run `doctor` separately. Both commands accept `--json`. For `doctor`, read `checks[].status`, `message` and `fix`.

## Exit codes

| Command                 | `0`                         | `1`                                                                            | `2`                                                           |
| ----------------------- | --------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| A comparison, `inspect` | The selected policy passed. | The selected policy failed.                                                    | The run did not finish.                                       |
| `audit`                 | The audit finished.         | It found a violation and `--fail-on accessibility` is set.                     | The audit did not finish.                                     |
| `scenario`              | Every role passed.          | A role has a counted visual change, a regression or an unexpected HTTP status. | At least one role was not verified, or the plan is not valid. |
| `history`               | The reports were compared.  | Not used.                                                                      | A report is missing or not valid.                             |

[Set up a project](#set-up-a-project) has the codes of `init` and `doctor`. A run that you stop with Ctrl+C ends with 130.

For a comparison, `--fail-on none` can return 0 even when the report lists a regression. `--fail-on visual` adds counted visual changes to the default failures. With `--json`, use `exitCode` for the decision. The saved `report.json` contains the full results. See [how to read a report](reports.md).

## Options of a check

Use the table that matches your command. A flag from another mode can stop the run with code 2.

| Mode             | Options specific to this mode                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `inspect`        | A positional URL or `--url`. Use `--fail-on regressions` or `--fail-on none`.                                    |
| URL comparison   | `--base` and `--head`                                                                                            |
| Git comparison   | `--base-ref`, `--serve-cmd`, `--base-setup-cmd`, `--ready-path` and `--ready-timeout`                            |
| Both comparisons | `--open`, `--no-open`, `--markdown-out`, `--visual-min-region-pixels`, `--fail-on visual` and `--expect-visible` |

`inspect --fail-on visual` is invalid. When a shared config sets `failOn` to `visual`, `inspect` uses `regressions` instead. Only inspections and comparisons accept `--no-config`. [Other commands](#options-of-the-other-commands) have separate option lists.

The tables below give defaults and details. A [config file](configuration.md) can set most of them.

### What to open

| Option                                  | Default                                       | What it does                                                                                                  |
| --------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `--base`, `--head`                      | None                                          | The URLs of two servers to compare                                                                            |
| `--base-ref`, `--serve-cmd`             | None                                          | A branch, tag or commit to compare with the working tree, and the command that starts each version            |
| `--base-setup-cmd`                      | None                                          | A command that prepares the temporary checkout before its server starts                                       |
| `--ready-path`, `--ready-timeout`       | `/`, 30000 ms                                 | Startup probe path and time limit. Any HTTP 2xx to 4xx response counts, including 404                         |
| `--url`                                 | None                                          | The page for `inspect`, if you do not write it after the command                                              |
| `--routes`                              | The page of the URL, or `/` with `--base-ref` | Comma-separated paths below the [path of the URL](compare.md#use-a-url-with-a-path)                           |
| `--crawl`, `--no-crawl`, `--max-routes` | Off, 10 pages                                 | Follow links on the same site from the target or head page                                                    |
| `--viewports`                           | `desktop,mobile`                              | `desktop` (1440x900), `mobile` (375x812), a size such as `1280x800` or a named size such as `tablet:768x1024` |
| `--storage-state`                       | Signed out                                    | A Playwright storage state file with a [saved sign-in](auth.md)                                               |
| `--header`                              | None                                          | An extra header for each request, such as `--header "X-Preview:staging"`. Repeat it for more headers          |

### How to capture

| Option                              | Default  | What it does                                                                                                       |
| ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `--color-scheme`                    | `light`  | Ask each page for its `light` or `dark` theme                                                                      |
| `--scroll-page`, `--no-scroll-page` | Off      | Scroll down and back to trigger lazy loading, up to 60 screens                                                     |
| `--expect-visible`                  | Off      | [Require one visible match](compare.md#verify-the-screen) on both builds. For URL and Git comparisons only.        |
| `--mask`                            | None     | Cover comma-separated CSS selectors in screenshots. Layout checks still see those elements                         |
| `--timeout`                         | 15000 ms | The limit for each navigation and each screenshot                                                                  |
| `--concurrency`                     | 2        | The number of checks at the same time. A comparison loads base and head together. Use 1 to load one page at a time |

### What to do with the result

| Option                          | Default                           | What it does                                                                                                               |
| ------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `--fail-on`                     | `regressions`                     | `regressions`, `none` or, for comparisons, `visual`. See [Choose what fails a run](compare.md#choose-what-fails-a-run)     |
| `--visual-min-region-pixels`    | 100                               | Minimum pixels for a dense region, a size change or repeated faint colors. 0 counts by `diffRatio` alone. Comparisons only |
| `--out`                         | `.ui-review-kit`                  | Output folder. Comparisons write `report.html` and `report.json`. `inspect` saves PNGs only                                |
| `--markdown-out`                | None                              | A Markdown summary for a pull request. Comparisons only                                                                    |
| `--open`, `--no-open`           | On in a local terminal, off in CI | Open the report in the browser. Comparisons only                                                                           |
| `--json`                        | Off                               | Print one JSON object with the result or the error                                                                         |
| `--config`, `-c`, `--no-config` | `ui-review-kit.config.json`       | Use another config file or none                                                                                            |

`--help` or `-h` shows the usage, and `--version` or `-v` shows the versions of the CLI and the report schema.

## Options of the other commands

| Command    | Options                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audit`    | `--out`, `--viewports`, `--storage-state`, `--header`, `--color-scheme` and `--json` as above, and `--fail-on none` (the default) or `--fail-on accessibility` |
| `scenario` | `--out`, which is required, and `--color-scheme`. It always prints JSON                                                                                        |
| `history`  | None. It takes two or more `report.json` files and always prints JSON                                                                                          |
| `mcp-http` | `--port`, which is required. The token comes from the variable `UI_REVIEW_KIT_MCP_TOKEN`                                                                       |
| `mcp`      | None. The variable `UI_REVIEW_KIT_MCP_MAX_IMAGE_FRAME_BYTES` sets the [limit for one image](mcp.md#handle-large-screenshots)                                   |
| `init`     | `--config`, `--skill` and `--mcp` select single steps. `--force` replaces existing files, and `--json` prints JSON                                             |
| `doctor`   | `--json`                                                                                                                                                       |

Relative paths start at the working directory. A path inside a config file or a scenario plan starts at the folder of that file.

[Previous: Check design tokens and components](design-evidence.md) | [All guides](README.md) | [Next: Config file](configuration.md)
