[ui-review-kit](../README.md) / [Guides](README.md) / Check and compare

# Compare screens by role

Use `scenario` when a page changes with the account or after an interaction. The CLI runs the steps on the base build, then repeats them on head. A click or form submission can change shared data. Use test accounts and reversible actions.

## Try the included roles

[Open the example results](https://chaeho95.github.io/ui-review-kit/roles/) or [build the reports in one terminal](development.md#run-the-repository-demo). The demo uses test cookies on `127.0.0.1`. It never needs your own session.

The one-terminal demo stops the servers when it finishes. To run the plan yourself, build the repository and keep [both demo servers](development.md#run-two-servers-manually) running on ports 4173 and 4174. Run this command from the repository root.

```bash
node packages/cli/dist/index.js scenario examples/demo-app/roles/roles.json --out .ui-review-kit/roles
```

Open `.ui-review-kit/roles/index.html`. Expect exit code 1 for this plan. It includes two deliberate failures.

| Role     | Role exit code | Evidence                                                                       |
| -------- | -------------- | ------------------------------------------------------------------------------ |
| `guest`  | 0              | The sign-in form is visible on both builds.                                    |
| `viewer` | 1              | The access notice looks the same. Head returns 200 where the plan expects 403. |
| `admin`  | 1              | After Settings opens, the dialog extends past the mobile viewport.             |

A scenario uses the visual policy. A counted pixel change alone can fail a role. The ordinary comparison defaults to `regressions`.

## Write a plan

[Install the CLI and Chromium](getting-started.md#install) in your own project and start both builds. Save this template as `scenario.json` at the root. Replace the URLs, route and selectors with your own. The demo uses different roles and selectors.

For a first run, keep only the `guest` entry in `roles`. Once both screenshots show the sign-in form, [save a test session](auth.md#save-a-sign-in-state) and add the `member` entry. Check that the state works on both builds.

```json
{
  "base": "http://127.0.0.1:4173",
  "head": "http://127.0.0.1:4174",
  "route": "/workspace",
  "viewport": "mobile",
  "roles": [
    { "name": "guest", "steps": [{ "action": "visible", "selector": "#sign-in" }] },
    {
      "name": "member",
      "storageState": ".auth/member.json",
      "steps": [
        { "action": "visible", "selector": "#workspace" },
        { "action": "click", "selector": "#open-settings" },
        { "action": "visible", "selector": "#member-settings[open]" }
      ]
    }
  ]
}
```

```bash
pnpm exec urk scenario scenario.json --out .ui-review-kit/roles
```

Open `.ui-review-kit/roles/index.html` and follow each role's link. Change `--out` before the next run if you want to keep this one.

Give each role a unique name starting with a lowercase letter. Use up to 48 lowercase letters, digits, hyphens or underscores. The CLI resolves `storageState` relative to the plan file. Omit it to start without a saved session. A plan allows up to 20 roles and 20 ordered steps per role.

If the app needs an authorization header, [use an environment variable](#sign-in-with-a-header).

## Choose the steps

Give each step a CSS selector that matches one element. The steps on one page share a timeout. If a later step times out, check how long the earlier steps took.

| Step      | Fields              | What it does                                                                                         |
| --------- | ------------------- | ---------------------------------------------------------------------------------------------------- |
| `visible` | `selector`          | Waits until the element is visible.                                                                  |
| `hidden`  | `selector`          | Waits until the element is hidden or absent.                                                         |
| `click`   | `selector`          | Clicks the element.                                                                                  |
| `hover`   | `selector`          | Moves the pointer over the element, for a tooltip or a menu.                                         |
| `fill`    | `selector`, `value` | Sets a field value in one operation. It does not simulate individual keystrokes.                     |
| `press`   | `key`, `selector`   | Presses a key such as `Escape` or `Enter`. Without a selector, the focused element receives the key. |

To check a dialog, open it with `click`, confirm it with `visible`, then capture it open. To check that it closes, add `press` with `Escape` and a `hidden` step for the dialog. Use `hidden` for a control that a role must not see, such as an administrator button on a member screen. A `visible` step can pass even when an overlay covers the element. A `click` or `hover` can time out if the overlay intercepts pointer events. Close it in an earlier step.

Keep real passwords out of a plan. A `fill` value is stored in the scenario file as plain text.

## Cover several pages and screen sizes

The defaults are `/` and `desktop`. Use `route` and `viewport` (`desktop` or `mobile`) for one screen. For a single custom size, use `"viewports": ["tablet:768x1024"]`. For several screens, replace `route` with `routes` and `viewport` with `viewports`. Keep `base`, `head` and `roles`. If you leave both forms of a key in the plan, the command exits with code 2.

```json
{
  "routes": ["/workspace", "/workspace/billing"],
  "viewports": ["mobile", "tablet:768x1024"]
}
```

A plan accepts up to 20 unique routes and up to 10 viewports with unique names. Each role runs its steps from the start on every route and viewport, one check at a time, so the steps must fit all of them. Put a route that needs other steps in a separate plan. The role still has one folder and one report, with a check for each combination. If one check cannot run, the role exits with code 2 and saves no new report. Its `failure` object names the `route` and `viewport`.

## Sign in with a header

Replace only the member entry inside `roles` with this object. Check every destination before passing a token. The browser also sends the header on requests to other origins.

```json
{
  "name": "member",
  "headerEnv": { "Authorization": "MEMBER_AUTH" },
  "steps": [{ "action": "visible", "selector": "#workspace" }]
}
```

Set `TEST_TOKEN` to a short-lived test token in the current shell. The shell checks for an empty token before adding the `Bearer` prefix.

```bash
MEMBER_AUTH="Bearer ${TEST_TOKEN:?Set TEST_TOKEN first}" pnpm exec urk scenario scenario.json --out .ui-review-kit/roles
```

The plan contains the name of the variable, never the value. A plain `headers` field is not accepted. If the variable is unset or empty, or its value is not a valid header, the role exits with code 2 before the browser starts, and the error gives the name of the variable. A page can still display or log the value. The browser sends the header with every request of that role, including requests to other origins, so use a short-lived test token. A plan can name any variable that the process can read. Review a plan from someone else before you run it, and check `base`, `head` and `headerEnv`. For `run_scenario`, set the variable in the environment of the MCP server.

## Read the results

Open `indexHtmlPath` from the JSON output. It points to `index.html` in the output folder. The index lists each role, failed checks, warning counts and HTTP status mismatches. If another tool owns an existing `index.html`, the CLI keeps it and returns `indexWarning`. Try a new output folder.

| Code | What to inspect                                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `0`  | Every role passed. Read any capture warnings before accepting the screenshots.                                                         |
| `1`  | Open the affected report. Check for a counted visual change, a regression or an entry in `results[].statusMismatches`.                 |
| `2`  | Read `error` for plan errors or `results[].error` and `results[].failure` for role errors. Another role may still have a valid report. |

Check each role's `exitCode`. A run error takes precedence over a policy failure. The `member` report in the template is `.ui-review-kit/roles/member/report.html`. To share the offline index, [review the contents](privacy.md) and keep the directory together so the relative links work.

Add `--color-scheme dark` after the output directory to compare every role in dark mode. The command reads `colorScheme` from the default project config and ignores every other key.

![The scenario results page lists a guest that passed, a viewer that failed because the head build answered with HTTP 200 where 403 was expected, and an admin that failed because the settings dialog overflows the viewport.](assets/scenario-index.png)

The [demo plan and two state files](https://github.com/chaeho95/ui-review-kit/tree/main/examples/demo-app/roles) produce the results above. A role that cannot finish its steps appears as "Not verified" with no new report to open.

An invalid plan stops before Chromium starts. Read the file or syntax error first. For a validation error, follow the field path. For example, `roles[1].expectedStatus` points to the second role. The CLI lists up to three problems without repeating values from the plan.

An agent with an MCP connection can call [`run_scenario`](mcp.md#choose-a-tool) with the path of the plan.

## Expect a refusal

Set `expectedStatus` when a role should receive a specific HTTP response. In this example, a member who opens an administrator page should receive 403.

```json
{
  "name": "member",
  "storageState": ".auth/member.json",
  "expectedStatus": 403,
  "steps": [{ "action": "visible", "selector": "#access-notice" }]
}
```

The command compares this value with the main document on both builds, after redirects and steps. A match removes the HTTP 401 or 403 warning. A different status exits with code 1, even if both screenshots are equal, and `results[].statusMismatches` lists the route, viewport, side, expected and actual status. The saved report marks that check and the whole report as `FAIL`, shows "Policy failed" and names both statuses next to the check. The `summary` in `report.json` still counts the comparison only. Use a value from 200 to 299 or from 400 to 599. The value applies to every route of the plan. It does not see a refusal that the app draws itself on an HTTP 200 page, so keep the `visible` step. An error response without a body cannot be captured and exits with code 2.

## Verify the final screen

End each role with a `visible` step for an element unique to the expected screen. A `hidden` step may follow it. Include a `visible` step after the last `click`, `hover`, `fill` or `press`. Without this confirmation, the run can finish with a capture warning. Verify the screenshots before trusting that role. Check the starting screen before a click and the result after it. For example, a guest might see a sign-in form, a restricted member an access notice and an administrator a workspace. Use your app's own selectors.

| Result                                   | What to check                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Exit 0 or 1 with no final `visible` step | Read `review.checks[].captureWarnings` and compare both screenshots. Add the missing step and rerun the role. |
| Exit 0 or 1 with a final `visible` step  | Check that the element identifies the expected role. A shared navigation bar can appear on several screens.   |
| Exit 2                                   | Mark this attempt as unverified. Skip any report left by a previous run.                                      |

After capture, the CLI rechecks the `visible` and `hidden` steps that follow the last action. It checks them in order and stops at the first state it cannot confirm, adding a warning. For example, a dialog can disappear or a hidden button can reappear. Check both screenshots before you accept the result. A page can change between the screenshot and the check, and the CLI cannot infer the role from a selector.

If Chromium is missing, the affected roles include the install command in `results[].error`. Run it once in the CLI environment before you retry the plan.

When a step fails, read the role's `failure` object. It gives the build (`side`), one-based `step`, `action`, `reason`, `route`, `viewport` and a recovery `hint`. A timeout can mean that the session expired or the page has changed. Verify a role-specific landmark before the first click. The response omits the selector and browser error text.

For example, a member can reach settings on the base build but return to sign-in on the head build after a click. If step 3 waits for the member settings panel, check for `side: head` and `step: 3`. Confirm the session and selector before you retry. Read the administrator and guest results separately. The plan keeps exit code 2 even if the later roles pass.

[Previous: Check pages behind a sign-in](auth.md) | [All guides](README.md) | [Next: GitHub Actions and CI](ci.md)
