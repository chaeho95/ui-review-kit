# Try the demo app

The demo serves two versions of the same app. The home page changes color in `head`. On `/pricing`, the banner is too wide, a badge is missing and the request for plans fails. [Open the mobile report](https://chaeho95.github.io/ui-review-kit/demo/#check=4&tab=issues) to see all three problems without building the app.

Want a single failure you can fix in one step? Try the [order example](../../README.md#try-the-order-summary). Stop it before running this demo because they share ports 4173 and 4174.

## Build all three reports

Use Node.js 22 and pnpm 12.11.2. Follow the [repository setup instructions](../../docs/development.md#generate-the-reports) through `pnpm run build`. Run the command below once from the repository root. If you already ran all the setup commands, go straight to the files in the table.

```bash
pnpm run build:demo-report
```

| Open in `.demo-pages/` | What to check                                | Expected result                                                    |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------ |
| `demo/index.html`      | Select `/`, then `/pricing` at mobile width. | The home page has visual changes only. The pricing page fails.     |
| `audit/index.html`     | Find `color-contrast` on `.eyebrow-badge`.   | The default audit reports a violation without failing the process. |
| `roles/index.html`     | Compare guest, viewer and admin.             | A status mismatch can fail a check even if both screenshots match. |

## Review the pricing page with an agent

The report build stops both servers when it finishes. [Start them manually](../../docs/development.md#run-two-servers-manually), then use the [pricing prompt](../../docs/agents.md#ask-for-a-review) in [Codex CLI, Claude Code or Antigravity CLI](../../docs/mcp.md#connect-a-client). Check that the agent found both the 157px overflow and the failed request to `/api/plans`.

## Fix the banner

Follow the [CSS exercise](../../docs/development.md#change-one-rule-and-check-again) with the two dev servers running. On a 375px viewport the banner starts 12px from the left edge. Its 520px width puts its right edge at 532px. After the edit, check `Layout` for the remaining broken image. The command still exits with code 1.

## Find each change

- [The page](src/main.ts) adds a pricing banner and badge in `head`. [The stylesheet](src/styles.css) sets both `width` and `min-width` to 520px. [Change those two declarations](../../docs/development.md#change-one-rule-and-check-again) and compare the mobile page again.
- [The dev server](vite.config.ts) returns 500 for `/api/plans` on head and 404 for the missing badge. The [page script](src/main.ts) also logs `Pricing tier sync failed` in the changed version.
- [The role plan](roles/roles.json) checks `/workspace` at mobile width. Guests see a sign-in form. For viewers, `head` returns HTTP 200 where the plan expects 403. When an admin opens Settings, the dialog extends beyond the viewport.
- [Viewer state](roles/viewer.json) and [admin state](roles/admin.json) contain test cookies for `127.0.0.1`. Keep real sessions outside the repository.

## Adapt the example

[Compare two preview URLs](../../docs/getting-started.md#compare-two-running-versions) or [compare your changes with a Git reference](../../docs/getting-started.md#compare-your-changes-with-main). Use your app's paths, selectors and expected HTTP responses. If you edited the demo, restore its original CSS before running the tests. They check for the overflow.
