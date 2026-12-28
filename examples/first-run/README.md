# Catch a mobile layout bug with Vite or Next.js

Make a page 145px too wide, see which element caused the overflow, then fix it. You'll work in a temporary Git repository and compare your edits with a clean commit on `main`. Both apps use the published CLI, so you can skip the repository build.

Use Bash or Zsh on macOS or Linux with Git 2.28 or later. These examples were tested with Node.js 22.23.4 and pnpm 12.11.2. Start in the root of the `ui-review-kit` checkout. Choose one app, then follow all three checks in the same terminal.

| App     | Route and text to look for     | File to edit in the temporary copy                                    |
| ------- | ------------------------------ | --------------------------------------------------------------------- |
| Vite    | `/` shows "Your order details" | [index.html](vite/index.html)                                         |
| Next.js | `/pricing` shows "Pricing"     | [app/pricing/pricing.module.css](next/app/pricing/pricing.module.css) |

## Copy one app

Leave `app=vite` for Vite or change it to `app=next` for Next.js. The copy gets its own `package.json` and local commit. The commands print the temporary path so you can open that folder in your editor.

```bash
app=vite
work=$(mktemp -d) &&
  cp -R "examples/first-run/$app" "$work/app" &&
  cd "$work/app" &&
  mv package.json.example package.json &&
  pwd
```

Check that you're in the new `app` folder before continuing. The Git identity below applies only to the sample commit.

```bash
cd "$work/app" &&
  printf 'node_modules/\n.next/\n.ui-review-kit/\n' > .gitignore &&
  pnpm install &&
  git init -b main &&
  git add . &&
  git -c user.name=Example -c user.email=example@localhost.invalid \
    commit -m "Keep the page within the viewport"
```

If Chromium isn't installed for Playwright, run this once. If the CLI asks for a different browser build later, use the install command it prints.

```bash
pnpm dlx playwright@1.66.1 install chromium
```

## Check the original page

```bash
pnpm exec urk --out .ui-review-kit/base
```

Expect `PASS` and exit code `0`. Open `.ui-review-kit/base/report.html` and look for the text in the table above on both sides.

The [Vite settings](vite/ui-review-kit.config.json) and [Next.js settings](next/ui-review-kit.config.json) tell the CLI how to start both servers. Leave `{port}` as written. The CLI picks two ports and stops both servers when the comparison ends.

For Next.js, the CLI waits up to 90 seconds for `/pricing` to respond. The first compilation can take longer than the usual 30 seconds. This example uses webpack with polling for file watching. Next.js may create an `AGENTS.md` in your copy. Leave it uncommitted.

## Introduce an overflow

In the temporary copy, change `width: 100%;` to `width: 520px;` in the file for your app. Save it and leave it uncommitted.

```bash
pnpm exec urk --out .ui-review-kit/wide
```

**Expect `FAIL` and exit code `1`.** Open `.ui-review-kit/wide/report.html`. In `Issues`, find the horizontal overflow on the `<main>` element. Both examples have zero body margin, so a 520px element extends 145px beyond the 375px mobile viewport. Switch to `Visual` to see the extra width.

### Ask an agent to read the report

The temporary servers have already stopped. Open the temporary app folder in [Codex CLI, Claude Code or Antigravity CLI](../../docs/mcp.md#connect-a-client) and try this prompt. The agent only needs read access to the saved report.

> Read `.ui-review-kit/wide/report.json`. Which route and element overflowed on mobile? Give the viewport width and the overflow in pixels. Leave the files unchanged.

## Verify the fix

Change just that width back to `100%` and save the file.

```bash
pnpm exec urk --out .ui-review-kit/reset
```

Expect `PASS` and exit code `0`. Open `.ui-review-kit/reset/report.html` and check that the overflow is gone. Exit code `2` at any step means the run stopped. Read the terminal error and [check the setup](../../docs/troubleshooting.md).

Copy any reports you want to keep before deleting the temporary folder. To try the other app, go back to the repository root and start with a fresh copy. To use your own app, [compare your changes with main](../../docs/getting-started.md#compare-your-changes-with-main).
