[ui-review-kit](../README.md) / [Guides](README.md) / Check and compare

# Compare two versions

The CLI opens the same pages in the old version (`base`) and the new one (`head`). Both versions run during the comparison, so you don't need to save reference screenshots in advance.

| What you have                             | What to use                                                            |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| Changes in a Git checkout                 | [`--base-ref` with `--serve-cmd`](#compare-your-working-tree-with-git) |
| Two servers or deployed previews          | [`--base` with `--head`](#compare-two-running-servers)                 |
| One running app                           | [`inspect`](getting-started.md#check-one-page)                         |
| A page that looks different for each role | [`scenario`](scenarios.md)                                             |

## Compare your working tree with Git

Start in a Vite project with [the CLI installed](getting-started.md#install). Stop your dev server and check that `git rev-parse --verify main` resolves the commit you want. For a disposable project, [copy one of the sample apps](../examples/first-run/README.md).

```bash
pnpm exec urk --no-config --base-ref main \
  --serve-cmd "pnpm dev --host 127.0.0.1 --port {port} --strictPort" \
  --routes / --viewports mobile
```

Open `.ui-review-kit/report.html` and check the page title on both sides. Add `/pricing` to `--routes` only after you confirm that both versions show a pricing page at that path. [Get started](getting-started.md#compare-your-changes-with-main) has the command for Next.js. Git must be able to resolve `main` locally. A branch, a tag and a commit all work.

Check `git status --short` before and after a first run. Your package manager or dev script can create files in the working directory. For example, a package manager can add a missing lockfile, and Next.js can generate `AGENTS.md`. Review new files before you commit.

The CLI checks out the reference commit in a temporary worktree. It runs the same command there and in your current directory, so the head server sees uncommitted changes. Each server gets its own `PORT` and `{port}` value. After the comparison, the CLI stops the servers and removes the worktree.

### Packages of the base version

By default, the base worktree links to your installed packages from its own `node_modules` directories. This gives each server a separate cache. Links to workspace packages point to the version at the base ref. On macOS and Linux, the CLI copies Next.js into the worktree because Turbopack can't follow links outside the checkout. On Windows, use `--base-setup-cmd` to install Next.js in the base worktree.

When the two versions have different dependencies, use `--base-setup-cmd "pnpm install --frozen-lockfile"` with a pnpm lockfile in the base checkout. The setup command runs in the base package before either server starts. Use commands you trust.

If a workspace dependency needs a build, include it in the same command, for example `--base-setup-cmd "pnpm install --frozen-lockfile && pnpm --filter @acme/ui build"`. Replace `@acme/ui` with the package your app imports. Without setup, the base can reuse build output and other ignored files from your current dependencies. Look for a warning on each check if one of those packages changed.

For the app itself, use `--serve-cmd` to build and serve each version. For example, with Vite you can use `--serve-cmd "pnpm build && pnpm preview --port {port} --strictPort"`.

### Start of the servers

Stop a development server that already runs in the project. Next.js 16 and Vite 8.4 refuse to start a second one there. With Vite you can add `--bypass-lock` to the server command instead.

The readiness check accepts HTTP 200 through 499. A 404 can therefore count as ready. Set `--ready-path /health` to choose another path. The default `--ready-timeout` is 30000 ms. Setup has a separate limit of four times that timeout or 120 seconds, whichever is longer.

If a server does not start, see [Troubleshooting](troubleshooting.md#a-server-does-not-start).

## Compare two running servers

Open each page in your browser first. Both local servers or deployed previews must already be running. Try a single route with the [locally installed CLI](getting-started.md#install).

```bash
pnpm exec urk --no-config --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 --routes / --viewports mobile --out .ui-review-kit/first
```

The [order example](../README.md#try-the-order-summary) and the [pricing demo](development.md#run-two-servers-manually) use the same ports. Stop one before starting the other. In the order example `/` fails until you start the page with `--fixed`. In the pricing demo `/` has a color change and exits with `0` under the default policy.

For the repository demo, keep [both demo servers](development.md#run-two-servers-manually) running. Run this from the repository root after building the CLI. It checks the home page and the pricing page at both default sizes.

```bash
node packages/cli/dist/index.js \
  --base http://127.0.0.1:4173 \
  --head http://127.0.0.1:4174 \
  --routes /,/pricing
```

A check is one page at one screen size. The CLI prints the totals, then one line of counts and a sentence for each check. This is an excerpt from one demo capture. The counts cover four checks. Only two are shown below. Pixel counts depend on the capture environment.

```text
ui-review-kit summary: FAIL
Policy: regressions | Exit code: 1
Checks: 4 | Visual changes: 4 | Console errors: 6 | Layout issues: 3 | Network regressions: 2

Route checks:
  / [desktop] diff=45.72% layout=0 console=0 netReg=0
    1 region changed: 592,479 px at x=204, y=20, 1032x645. Main color change: #ffffff to #0f172a (138,751 px). 592,479 pixels differ (45.72%).
  /pricing [mobile] diff=79.57% layout=2 console=3 netReg=1
    2 regions changed. Largest: 201,969 px at x=0, y=244, 375x568. Head is 89px shorter and 157px wider than base. Main color change: #ffffff to #f1f5f9 (128,352 px). 381,395 pixels differ (79.57%).
```

`diff` is the share of changed pixels. `layout`, `console` and `netReg` count the new layout issues, console errors and failed requests.

## Verify the screen

Two identical sign-in pages can pass a comparison. Use `--expect-visible` to require an element unique to the intended page on both builds.

For the [local demo](development.md#run-two-servers-manually), leave both servers running and check the pricing page for `<main class="pricing-main">`.

```bash
pnpm dlx ui-review-kit@0.13.1 --no-config \
  --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 \
  --routes /pricing --viewports mobile --expect-visible 'main.pricing-main' \
  --out .ui-review-kit/pricing --no-open --json
```

Expect `checks[0].expectedVisibleConfirmed` to be true. The demo still exits with code 1 because the head build has deliberate regressions.

This option works with URL and Git comparisons. In GitHub Actions, set the [`expect-visible` input](ci.md#set-the-inputs-of-the-action). To check every run, save it as [`expectVisible` in the config file](configuration.md#keys). The key needs a CLI newer than 0.13.1 and applies to all routes of the run. `inspect` ignores it. Each route and viewport must match exactly one element on each build. Playwright waits for it to become visible within `--timeout` and checks it around each capture. A missing, hidden or ambiguous match stops the run with exit code 2, even with `--fail-on none`. Discard older reports in the output folder.

Choose a marker that appears only when the right screen is ready. A shared navigation bar can appear on the wrong screen, and a visible element can still be covered. If each role or route needs a different selector, use separate runs or [role scenarios](scenarios.md). Without a selector, check the screenshots and capture warnings yourself.

## Use a URL with a path

If you pass one URL to `inspect` or the same path on both builds to a comparison, omit `--routes` to check that page. `inspect http://127.0.0.1:3000/pricing` checks `/pricing`, and so does a comparison when both URLs name that page. If this overrides routes in your config file, the CLI prints a note on stderr.

With `--routes`, the CLI appends each route to the URL path. This command compares `/pr-1/pricing` with `/pr-2/pricing` on the same host.

```bash
pnpm exec urk \
  --base https://preview.example.com/pr-1/ \
  --head https://preview.example.com/pr-2/ \
  --routes /,/pricing --no-open
```

If the two URL paths differ, the CLI treats them as preview folders and resolves configured routes under each one. For a start page such as `/pr-1/index.html`, the folder is `/pr-1/`.

A route that already starts with the path is opened as it is. If your routes start at the root of the host, leave the path out of the URL.

## Choose the pages

`--routes /,/pricing` names the pages. Without it, a comparison of two URLs checks the page that they name, and a comparison with Git checks `/`.

Link discovery uses a 1440x900 desktop viewport even when the requested captures use `--viewports mobile`. List mobile-only links in `--routes`. Use a [scenario](scenarios.md) to open controls that require clicks.

`--crawl` also follows the links on these pages, up to 10 pages in total or the number in `--max-routes`. It stays on the same site and leaves out links such as `/logout`. [Requests and routes](checks.md#requests-and-routes) describes the rules.

Some pages load content only after a scroll. Add `--scroll-page` for them.

## Choose the screen sizes and the theme

A run uses two sizes by default, `desktop` with 1440x900 and `mobile` with 375x812. `--viewports mobile,1280x800,tablet:768x1024` checks these three. Give each viewport size a unique name. If two sizes share a name, the first size wins and the CLI writes a warning to stderr.

Pages render their light theme. `--color-scheme dark` asks for the dark one. To review both themes, run once for each with a separate `--out` directory.

## Cover content that changes on every load

A clock, an advertisement or an animated image differs in every run. `--mask ".clock,.ad"` covers these elements with a gray box in both screenshots, and the comparison ignores them. Layout checks still see them.

To find such content, compare one version with itself. If you see a difference, check the data, fonts, timing and session state before blaming a code change. Keep this control run in a separate `--out` folder.

## Choose what fails a run

| Option                               | The run exits with 1 for                              |
| ------------------------------------ | ----------------------------------------------------- |
| `--fail-on regressions`, the default | New layout issues, console errors and failed requests |
| `--fail-on visual`                   | The same, and changed pixels                          |
| `--fail-on none`                     | Nothing. Every finished run exits with 0              |

If only the colors change, you can see `WARN` with exit code `0`. Add `--fail-on visual` and the same `WARN` exits with `1` when the change meets the visual threshold. Use `visual` for a refactoring that must not change the look of a page. [Count a visual change](checks.md#count-a-visual-change) explains the thresholds.

[Previous: Get started](getting-started.md) | [All guides](README.md) | [Next: Read a report](reports.md)
