[ui-review-kit](../README.md) / [Guides](README.md) / Check and compare

# Check pages behind a sign-in

Check one page with a test account before you compare two builds. A comparison can pass when both pages redirect to sign-in. Find a heading or button that only the expected role can see.

The examples use a [local installation](getting-started.md#install) and an app running at `http://127.0.0.1:3000`. Replace the URLs and paths with yours. To compare what each role sees after clicks and input, use [a scenario](scenarios.md).

## Save a sign-in state

Add these entries to your project's `.gitignore` before you save a session.

```gitignore
.auth/
.ui-review-kit/
```

Run these commands from the project root. In the browser that opens, sign in with a test account. Wait until the signed-in page loads, then close the window. Playwright saves the cookies and `localStorage` to `.auth/member.json`.

```bash
mkdir -p .auth
pnpm dlx playwright@1.66.1 open --save-storage=.auth/member.json http://127.0.0.1:3000/sign-in
```

Anyone with this file can use the session until it ends. The [Playwright documentation](https://playwright.dev/docs/auth) shows how a script can save the same file.

## Use the state

```bash
pnpm exec urk inspect http://127.0.0.1:3000 --no-config \
  --routes /workspace --viewports mobile --storage-state .auth/member.json \
  --out .ui-review-kit/member-state --json
```

Open the PNG at `checks[0].screenshotPath` and check for the member's heading or button. Read `checks[0].captureWarnings` if present. The `--no-config` flag keeps credentials and routes in the project config out of this check.

A comparison uses the same state file for both versions. If you need a different file for each one, inspect the pages separately. Check where your app stores the session before you change hosts or ports.

| The app keeps the session in | The state works                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| a cookie                     | across ports if the cookie applies to the host, path and scheme. `localhost` and `127.0.0.1` are different hosts. |
| `localStorage`               | only at the address where you signed in, with its port.                                                           |
| IndexedDB, as Firebase does  | only at that address, and only if a script saved it with `context.storageState({ path, indexedDB: true })`.       |
| `sessionStorage`             | nowhere, because a state file does not contain it.                                                                |

`--base-ref` opens both versions at `127.0.0.1` on free ports. A cookie for `127.0.0.1` can work across those ports if its other conditions match. A `localStorage` token saved on port 3000 won't transfer to a different port. For such an app, start both versions yourself, sign in at both addresses in the same browser window, and compare them with `--base` and `--head`. A header can replace the sign-in if the server reads it.

If the state holds nothing for the address of a page, or a token in `localStorage` for another port of the same host, the check lists a warning. Without a valid sign-in, both versions may show the same sign-in screen and pass the comparison.

A file with no bytes, incomplete JSON or an invalid state stops the run with `INVALID_ARGS` before the browser starts. An MCP tool returns the same code with a hint to save the state again. The `audit` and `scenario` commands report the same reason in their `error` text without the file path.

A valid file with empty `cookies` and `origins` arrays can load with a warning even though it won't sign you in. A state with expired cookies still loads, and each check lists a warning with the number of expired cookies that apply to the target site. Session cookies and cookies for another site, path or scheme do not count. The warning names no cookie. Look at the screen as well, because an expired cookie does not always sign the page out.

## Send a header

Use this option only if the app accepts a token and you trust every destination the page contacts. Requests to third-party origins can carry the header too. This POSIX example expects a short-lived test token in `TEST_TOKEN`.

```bash
pnpm exec urk inspect http://127.0.0.1:3000 --no-config \
  --routes /workspace --viewports mobile \
  --header "Authorization: Bearer ${TEST_TOKEN:?Set TEST_TOKEN first}" \
  --out .ui-review-kit/member-header --json
```

The shell expands the token in the command arguments. Avoid command tracing and shared logs. Repeat `--header` for more headers. Inspect [screenshots and console messages](privacy.md) before sharing the result. Your app may display or log a header value.

## Confirm the screen

Check `captureWarnings` and the screenshot even when the policy passes. Two identical sign-in screens can pass a comparison, and a warning alone does not change the exit code.

- A page can return HTTP 200 even when one of its requests gets a 401 or 403. Check the warning before you assume the session still works.
- A redirect to another origin or path lists a warning. Hash routes that start with `#/` or `#!/` count as paths, so a move from `#/workspace` to `#/sign-in` triggers it. Ordinary anchors, query strings and a trailing slash do not.
- An HTTP 401 or 403 on the main document also triggers a warning, including after a scenario click. This check ignores iframe documents. A scenario can [expect a refusal](scenarios.md#expect-a-refusal).

If you see `Head only` for a member after a click, compare that member's screenshots and check the destination in the new build. A guest who sees the expected screen cannot confirm member access.

## Check one role at a time

A guest might see a sign-in screen, a member an access notice and an administrator a dashboard. Use your project's rules to decide which result is correct, and choose a visible landmark for each expected screen. Then run the check for each role with a folder of its own. Replace the two preview addresses below. A state saved on port 3000 may not work on 4173 and 4174. For the repository demo, use its [included role plan](scenarios.md#try-the-included-roles) instead.

```bash
pnpm exec urk inspect http://127.0.0.1:4174 --no-config \
  --routes /workspace --viewports mobile --out .ui-review-kit/guest/first --json

pnpm exec urk --base http://127.0.0.1:4173 --head http://127.0.0.1:4174 \
  --no-config --routes /workspace --viewports mobile,desktop \
  --storage-state .auth/member.json --out .ui-review-kit/member/first --no-open --json
```

`--no-config` keeps a state or header from your config file out of the guest run. Keep role-specific reports private.

## Sections that moved

Links from earlier versions lead here.

- <a id="compare-roles-and-interactions"></a>[Compare screens by role](scenarios.md)
- <a id="expect-a-refusal"></a>[Expect a refusal](scenarios.md#expect-a-refusal)
- <a id="verify-the-final-screen"></a>[Verify the final screen](scenarios.md#verify-the-final-screen)
- <a id="keep-credentials-out-of-reports"></a>[Keep credentials out of reports](privacy.md#keep-credentials-out-of-reports)

[Previous: Review accessibility and design](audit.md) | [All guides](README.md) | [Next: Compare screens by role](scenarios.md)
