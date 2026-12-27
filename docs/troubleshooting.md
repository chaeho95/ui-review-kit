[ui-review-kit](../README.md) / [Guides](README.md) / Reference

# Troubleshooting

## First run questions

Start with the command name and exit code. A comparison can finish with a useful report at exit 1. Exit 2 usually means the command stopped before it could produce a new result.

| Symptom                                              | First thing to check                                                                                                                            |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| The order total is off screen on my first run        | This is intentional in the [order example](../README.md#check-the-fix). Restart it with `--fixed`, then compare again in another output folder. |
| Both order example URLs refuse connections           | Start `node examples/preview.mjs` from the repository root. For your own URLs, check both servers in a browser before you run the CLI.          |
| `inspect` ran but no HTML appeared                   | Read the printed PNG path. [Compare two versions](getting-started.md#compare-two-running-versions) for `report.html`.                           |
| `doctor` exits 1 and Chromium starts                 | Read the warning. A missing optional agent guide alone does not block CLI comparisons.                                                          |
| The comparison exits 0 but the page looks wrong      | Check the heading in each screenshot. A dev server can serve `/` at `/pricing` with HTTP 200. Check `captureWarnings` for redirects and 404s.   |
| A comparison exits 1                                 | Open the failed check. The run completed and the selected policy failed.                                                                        |
| An audit exits 0 with violations                     | Add `--fail-on accessibility` if violations should fail an audit.                                                                               |
| A run exits 2                                        | Read the error. Do not use a report from an earlier run. For a scenario, inspect each role separately.                                          |
| The comparison produced a file but no browser window | Open the printed path. Check `open: false`, `--no-open` and CI mode.                                                                            |

[Exit codes by command](cli.md#exit-codes) separate these outcomes.

## Error codes

With `--json`, a comparison and `inspect` print an `error` object with a `code`, a `message` and a `hint`. The MCP tools return the same codes.

| Code                  | Cause                                                           | What to do                                                                                                           |
| --------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `BROWSER_MISSING`     | The Chromium build of this version is not installed.            | Run the command in `hint` on the computer that runs the check.                                                       |
| `INVALID_ARGS`        | An option is wrong or missing, or a sign-in state is damaged.   | Compare the option with [the reference](cli.md). Save a damaged [sign-in state](auth.md#save-a-sign-in-state) again. |
| `CONFIG_ERROR`        | The config file has a wrong key, a wrong value or invalid JSON. | Correct the key that the message names, or pass `--no-config`.                                                       |
| `SERVER_START_FAILED` | A server of `--base-ref` did not start.                         | See [A server does not start](#a-server-does-not-start).                                                             |
| `NAVIGATION_FAILED`   | A page did not open in time.                                    | Open the address in a browser. Raise `--timeout` if the page needs more than 15 seconds.                             |
| `RUNTIME_ERROR`       | Something else stopped the run.                                 | Read the message. For `Failed to capture`, see [A page cannot be captured](#a-page-cannot-be-captured).              |

For `audit --json` and `history`, read `error`. For a scenario, check `error` for a problem with the whole plan and `results[].error` for a problem with one role. For an audit, see [Recover from a failed audit](audit.md#recover-from-a-failed-audit).

## A server does not start

`--base-ref` starts your app twice, once from the temporary checkout and once from your project. The error contains the last output of the server.

| What the output says                                                           | Cause                                                              | Fix                                                                                                            |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `Found another Vite dev process`, `Another next dev server is already running` | Next.js 16 and Vite 8.4 allow one server for each project.         | Stop your dev server. With Vite you can add `--bypass-lock` to the command instead.                            |
| `EADDRINUSE`                                                                   | The command uses a fixed port.                                     | Use `{port}` or the `PORT` variable in `--serve-cmd`.                                                          |
| `Cannot find module` or `command not found`                                    | `main` needs other packages than your branch.                      | Add `--base-setup-cmd "pnpm install --frozen-lockfile"`.                                                       |
| `Timed out after 30000ms`                                                      | The server listens on another address or port, or it needs longer. | Let it listen on 127.0.0.1 at `{port}`. Raise `--ready-timeout`, or set `--ready-path` to a path that answers. |
| `Git ref "main" could not be resolved`                                         | The checkout does not have that branch.                            | Run `git fetch origin main` and use `origin/main`. In a workflow, set `fetch-depth: 0`.                        |

For a slow first build of the Next.js pricing page, use `--ready-path /pricing --ready-timeout 90000` with the Git comparison. Replace `/pricing` with a path both versions serve. The timeout is in milliseconds. If a failure happens after the page opens, check `--timeout` instead. A 404 can satisfy the readiness check, so verify the page title in each screenshot.

The [order example](../README.md#try-the-order-summary) and the [pricing demo](development.md#run-two-servers-manually) both use ports 4173 and 4174. If the page shows the wrong demo, stop the one you started before switching examples.

If Next.js 16 reports `unable to start FSEvent stream` on macOS, try this server command in a POSIX shell that restricts file watching. Use it only for that error.

```bash
pnpm exec urk --no-config --base-ref main \
  --serve-cmd "WATCHPACK_POLLING=true pnpm dev --webpack --hostname 127.0.0.1 --port {port}" \
  --routes / --viewports mobile --out .ui-review-kit/next-webpack
```

This runs the dev server with Webpack and polling. Check the page in both screenshots. If the problem only occurs with Turbopack, repeat the original command in an environment that supports file watching.

On Windows, a Next.js project always needs `--base-setup-cmd`. [Compare your working tree with Git](compare.md#compare-your-working-tree-with-git) describes the temporary checkout.

## A page cannot be captured

For `BROWSER_MISSING`, run the install command from the error and wait until it finishes. A completed Chromium download can be followed by a separate download for the headless shell. Run `pnpm exec urk doctor` from your app in the same shell and look for `Chromium starts.` If you set `PLAYWRIGHT_BROWSERS_PATH`, keep the same value for installation and capture.

If Chromium is installed but macOS logs `MachPortRendezvousServer: Permission denied (1100)`, the browser could not start in that process. Run `pnpm exec urk doctor` in a local terminal where browser launches are allowed. If that works, use the same terminal for the comparison. On a managed runner, ask the operator which browser jobs are available. Reinstalling the browser won't change the runner's permissions.

`Failed to capture` means that the page loaded and its screenshot did not finish. A web font request that never completes and a script that never ends both cause this. Open the page in a browser and look for them, or raise `--timeout`.

## A page looks signed out

- The session in the state file has ended. Save it again.
- The state was saved at another address. A cookie of `localhost` does not work at `127.0.0.1`, and a token in `localStorage` works only on its own port. A warning in `captureWarnings` names both cases.
- The app keeps its session in IndexedDB or in `sessionStorage`. [Use the state](auth.md#use-the-state) says what works for each.
- The account has no access to this page. Compare the screenshot with the [expected screen](auth.md#confirm-the-screen).

## Every run shows a difference

Compare one version with itself. If that comparison differs too, check the data, session state and capture timing.

- Cover clocks, advertisements and animated images with [`--mask`](compare.md#cover-content-that-changes-on-every-load).
- Look for the warning `Content changed between two captures`. It gives the position of content that still moves.
- Capture both versions on the same computer. Fonts and text rendering differ between operating systems.
- Raise `--visual-min-region-pixels` if small differences without a pattern remain.

## A change is missing

- The report counts a change from a certain size. A removed icon can be too small for it, and the [tested edits](checks.md#tested-edits) show where the limit is. Lower `--visual-min-region-pixels`.
- The changed pixels are there, but the run exits with 0. That is the default policy. Add `--fail-on visual`.
- The content appears after a scroll, a click or a delay. Use `--scroll-page` or a [scenario](scenarios.md) with a `visible` step. If another element covers the target, check the screenshot as well.
- The content scrolls inside a container. The screenshot shows only its visible part, and a warning says so.
- The page was not checked. Name it in `--routes`.

## The report is from an earlier run

A run that ends with exit code 2 leaves the earlier files in place. Check the exit code and the time in the report. Use a separate `--out` directory for each run that you want to keep.

An audit that stops with `Another audit is using this output directory` found the folder `.audit-in-progress`. If no audit is running, a stopped run has left it behind. Files in it whose names start with `old-` are earlier results. Move the ones that you need, then delete the folder.

## Get help

Building the repository? See [core imports, React test errors and viewer builds](development.md#troubleshoot-a-fresh-checkout).

To report a wrong result, [open an issue](https://github.com/chaeho95/ui-review-kit/issues/new) with your CLI version, operating system and the smallest page that reproduces it. Leave tokens and private screenshots out. For a security problem, follow the [private reporting instructions](https://github.com/chaeho95/ui-review-kit/security/policy) instead. The [development guide](development.md) explains how to run the demo and the tests. The code is under the [MIT license](https://github.com/chaeho95/ui-review-kit/blob/main/LICENSE).

[Previous: Private data](privacy.md) | [All guides](README.md) | [Next: Upgrade notes](upgrading.md)
