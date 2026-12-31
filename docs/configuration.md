[ui-review-kit](../README.md) / [Guides](README.md) / Reference

# Config file

Save one of the examples below as `ui-review-kit.config.json` in your app's root. After a [local install](getting-started.md#install), `pnpm exec urk` reads the file from the current directory. The [GitHub action](ci.md) can read it too.

If you already ran `pnpm exec urk init --config`, edit the generated file. It compares two URLs and sets `open` to `false`. To compare with a branch, remove `base` and `head` before adding `baseRef` and `serveCmd`. Combining the two modes in one file causes exit 2.

## Compare your working tree with a branch

This example starts two Vite servers. Stop any dev server in your checkout first. Make sure `git rev-parse --verify origin/main` resolves the revision you want. Use a local branch or commit if you have no remote.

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

Keep `{port}` in the command. The CLI chooses a free port for each build. For Next.js, see the [Next.js server command and Windows setup](getting-started.md#nextjs). Only use a config and Git revision you trust. Both `serveCmd` and `baseSetupCmd` run shell commands.

Change `/pricing` to a route in your app. Remove `mask` if you want to compare every pixel. The optional `$schema` URL helps editors suggest and check keys.

## Compare two servers

Start both servers yourself. Replace the sample URLs and routes with pages you can open on both versions. For the repository demo, [keep both servers running](development.md#run-two-servers-manually).

```json
{
  "$schema": "https://raw.githubusercontent.com/chaeho95/ui-review-kit/main/packages/cli/ui-review-kit.schema.json",
  "base": "http://127.0.0.1:4173",
  "head": "http://127.0.0.1:4174",
  "routes": ["/", "/pricing"],
  "viewports": ["desktop", "mobile", "tablet:768x1024"],
  "mask": [".timestamp"],
  "out": ".ui-review-kit",
  "markdownOut": ".ui-review-kit/summary.md",
  "failOn": "regressions",
  "open": false
}
```

## Test the config on one page

From the directory containing the config, run this command with either example. It overrides the route and viewport for one run.

```bash
pnpm exec urk --routes / --viewports mobile --out .ui-review-kit/first --no-open
```

Open `.ui-review-kit/first/report.html`. Check that both screenshots show your home page at 375px. The HTML contains one check. To use all routes and sizes from either example, run `pnpm exec urk` again. Expect six checks for two routes and three sizes. Confirm both routes actually render different pages.

If the file only contains shared settings such as `viewports`, pass the targets on the command line. To read another file, use `pnpm exec urk --config review.json`.

## How the values combine

1. Command-line options override the file. Unset options use their defaults. Use `--no-crawl`, `--no-scroll-page` or `--no-open` to turn off a saved option. A saved `expectVisible` has no such flag. To compare a page without that element, pass another selector with `--expect-visible` or use `--no-config`.
2. The CLI merges headers. For an identical header name, the command-line value wins. Use consistent capitalization. Check saved headers and sign-in state before targeting another server.
3. If both command-line URLs name the same non-root path, query and fragment, the CLI skips the saved routes and prints a notice on stderr. The same applies to a specific page passed to `inspect`. Pass `--routes` explicitly to choose the pages.

Relative paths for `out`, `markdownOut` and `storageState` in the file start at its directory. Command-line paths start at the working directory. Overriding `--out` leaves a configured `markdownOut` unchanged. Pass `--markdown-out` too if you want to keep an earlier summary.

`inspect` still needs a target URL. `audit` and `scenario` use only `colorScheme` from the default file. MCP tools take explicit inputs. For comparison and inspection, an unknown key, an invalid value or malformed JSON leads to exit 2.

### Check the paths

Suppose your config lists `routes: ["/about"]` and you pass two URLs on the command line without `--routes`.

| Base and head URL paths   | Pages opened                    |
| ------------------------- | ------------------------------- |
| `/` and `/`               | `/about` on each server         |
| `/pricing` and `/pricing` | `/pricing` on each server       |
| `/pr-1/` and `/pr-2/`     | `/pr-1/about` and `/pr-2/about` |

If you save both URLs and the routes in the same file, the CLI uses them together. For example, two saved URLs ending in `/app` and a saved route of `/about` open `/app/about`. For a comparison or inspection without saved headers, routes or policy, use `--no-config`.

## Keys

| Key                     | Flag                         | Default                     | Value                                                                                                                                  |
| ----------------------- | ---------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `$schema`               | None                         | None                        | The address of the JSON Schema, for editors                                                                                            |
| `base`                  | `--base`                     | None                        | The URL of the old version                                                                                                             |
| `head`                  | `--head`                     | None                        | The URL of the new version                                                                                                             |
| `baseRef`               | `--base-ref`                 | None                        | The branch, tag or commit to compare with the working tree                                                                             |
| `serveCmd`              | `--serve-cmd`                | None                        | The command that starts each version, with `{port}` or the `PORT` variable                                                             |
| `baseSetupCmd`          | `--base-setup-cmd`           | None                        | A command that runs in the temporary checkout before its server starts                                                                 |
| `readyPath`             | `--ready-path`               | `"/"`                       | The path that must answer before the check starts                                                                                      |
| `readyTimeout`          | `--ready-timeout`            | `30000`                     | How long to wait for the servers, in milliseconds                                                                                      |
| `routes`                | `--routes`                   | The page of the URL, or `/` | A list of paths, such as `["/", "/pricing"]`                                                                                           |
| `crawl`                 | `--crawl`                    | `false`                     | `true` follows links on the same site                                                                                                  |
| `maxRoutes`             | `--max-routes`               | `10`                        | The highest number of pages with `crawl`                                                                                               |
| `viewports`             | `--viewports`                | `["desktop", "mobile"]`     | A list of `desktop`, `mobile`, sizes such as `1280x800` and named sizes such as `tablet:768x1024`                                      |
| `colorScheme`           | `--color-scheme`             | `"light"`                   | `"light"` or `"dark"`                                                                                                                  |
| `scrollPage`            | `--scroll-page`              | `false`                     | `true` scrolls each page before the capture                                                                                            |
| `expectVisible`         | `--expect-visible`           | None                        | A CSS selector that must match [one visible element](compare.md#verify-the-screen) on every route in both builds. Comparisons only     |
| `mask`                  | `--mask`                     | None                        | A list of CSS selectors to cover in the screenshots                                                                                    |
| `storageState`          | `--storage-state`            | None                        | The path of a saved [sign-in state](auth.md)                                                                                           |
| `headers`               | `--header`                   | None                        | An object with header names and values. Keep secrets out of a file that you commit                                                     |
| `timeout`               | `--timeout`                  | `15000`                     | The limit for each navigation and each screenshot, in milliseconds                                                                     |
| `concurrency`           | `--concurrency`              | `2`                         | The number of checks at the same time                                                                                                  |
| `failOn`                | `--fail-on`                  | `"regressions"`             | `"regressions"`, `"visual"` or `"none"`. For `inspect`, `"visual"` counts as `"regressions"`                                           |
| `visualMinRegionPixels` | `--visual-min-region-pixels` | `100`                       | Minimum pixels for a dense region, size change or [faint color change](checks.md#faint-color-changes). `0` counts by `diffRatio` alone |
| `out`                   | `--out`                      | `".ui-review-kit"`          | The folder for the reports and images                                                                                                  |
| `markdownOut`           | `--markdown-out`             | None                        | The path of a Markdown summary                                                                                                         |
| `open`                  | `--open`                     | On in a local terminal      | `true` or `false` for opening the report in the browser                                                                                |

[Previous: Commands and options](cli.md) | [All guides](README.md) | [Next: What the checks measure](checks.md)
