[ui-review-kit](../README.md) / [Guides](README.md) / Check and compare

# Review accessibility and design

Run `audit` on a single URL to find accessibility violations with axe-core and review the design. For changes between two builds, [compare the pages](compare.md).

## Audit your app

[Install the CLI and Chromium](getting-started.md#install) and start your app. Open the page in a browser and copy its final URL. Replace the URL below with yours.

```bash
pnpm exec urk audit http://localhost:3000/pricing \
  --viewports desktop,mobile --out .ui-review-kit/audit --json
```

Open `.ui-review-kit/audit/audit.html` in a browser. Check the page and account in **each screenshot** before counting findings. The same folder contains `audit.json` and the PNGs in `images/`. Keep them private if the page displays account data.

| Exit code | How to read it                                                                                        |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `0`       | The audit finished. By default this includes pages with violations.                                   |
| `1`       | You set `--fail-on accessibility` and at least one viewport has a violation. The report is available. |
| `2`       | The run failed. Read `error` in the JSON output. A report in the folder may belong to an earlier run. |

`--json` prints the results to stdout. The CLI writes the report files even if you leave the flag out. In a completed run, read `checks[].warning` when present, then `checks[].accessibility.violations` and `checks[].accessibility.incomplete`.

## Try the demo

[Open the sample audit](https://chaeho95.github.io/ui-review-kit/audit/) or [start both demo servers](development.md#run-two-servers-manually) after building the repository. To audit only the new version locally, run this from the repository root in a separate terminal.

```bash
node packages/cli/dist/index.js audit http://127.0.0.1:4174/pricing \
  --viewports desktop,mobile --out .ui-review-kit/demo-audit --json
```

Open `.ui-review-kit/demo-audit/audit.html`. Look for the color contrast finding on `.eyebrow-badge`. The same badge appears on desktop and mobile. The image that failed to load has a separate warning.

The white text on the orange `#ea580c` badge has a contrast ratio of about 3.56:1. At 12px, it needs at least 4.5:1 under [WCAG 2.2, criterion 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum). Try changing the background to `#c2410c` in your local example and run the audit again. The ratio rises to about 5.18:1.

The W3C link opens the standard. [Deque University](https://dequeuniversity.com/rules/axe/4.14/color-contrast) explains the check that axe-core ran. You can review the finding offline. Open either link to read more online.

![The page review of the demo pricing page shows the screenshot next to one color contrast violation, with the rule, its WCAG tags and the selector of the orange badge.](assets/audit-report.png)

## Keep or replace an audit

Use a different `--out` folder for each run you want to keep. A successful rerun replaces the reports and removes surplus images from the previous audit. If a viewport fails, the old reports and images stay in place.

Concurrent runs need separate folders. A second audit exits 2 if the first still owns the folder. After an interruption, use a new folder. Before removing a leftover `.audit-in-progress` directory, check for active runs and preserve any earlier files you need.

On Windows, the audit waits up to two seconds for a file another program has open. If it cannot save the new files, it tries to restore the previous ones. If restoration fails, the error names the folder holding the previous files.

An agent with an MCP connection can call [`audit_url`](mcp.md#choose-a-tool) for the same review and see each capture with `get_visual_diff` and `kind: "audit"`.

## Navigate the offline report

Press Tab to focus a screenshot and Page Down to scroll through a long page. Focus a rule and press Enter to expand its affected elements. External links name their source and open in a new tab. Screenshots, findings and the checklist work offline. Press Space on a checklist item to mark it for the current session.

## Choose a page state

The command opens a fresh Chromium context per viewport and waits up to three seconds after load for network idle, fonts and image decoding. The audit requests lazy images already in the document, even below the viewport. A failed image produces a warning. Pages that add content only after a scroll still require a manual check. If the wait expires, check the screenshot and the viewport warning before you rely on the findings. Content can still change later. The audit stops on an HTTP error, a redirect to a different origin or path, or a script that never yields. A change to a hash route such as `#/sign-in` adds a warning. A sign-in page can still appear at the same address. Verify the expected account and content in the screenshot.

For a [test account](auth.md), pass `--storage-state .auth/member.json` explicitly. The audit ignores `storageState` and `headers` from a comparison config. A state file that is unreadable, empty, cut off or not a saved browser state stops the audit before the browser starts. The `error` text says which of these applies and does not name the file. A valid state with empty `cookies` and `origins` arrays can still run. Check `warning` for a missing session or expired cookies, even on exit 0. Give each role a separate output directory. The defaults are desktop and mobile. Use `--viewports tablet:800x900` to check a custom size.

Add `--header "Name:Value"` for a page that needs a token or a preview header, and repeat the flag for more headers. The browser sends each header with every request of the page, including requests to other origins, so use a short-lived test token. Check the screenshot for content the page displayed. Your shell history can also include a token you typed directly.

Add `--color-scheme dark` to audit the dark theme of a page that follows `prefers-color-scheme`. The axe rules, including color contrast, and the design observations then read the dark styles. Use a separate `--out` directory for each scheme. The audit also reads `colorScheme` from `ui-review-kit.config.json` in the working directory, and the flag overrides the file. `audit.json` records `colorScheme` when you set one. The command ignores every other config key, comparison settings and interaction plans.

## Recover from a failed audit

Run `pnpm exec urk audit --help` to check the options. For exit 2, use the error from this run.

- If Chromium is missing, run the versioned installation command in the message. If it is installed but cannot start, run `pnpm exec urk doctor` in the same shell. Check [browser startup](troubleshooting.md#a-page-cannot-be-captured) before reinstalling.
- For an HTTP error or redirect, check the final URL and account. A saved session can expire.
- For a viewport or output error, try `--viewports mobile` and a fresh, writable `--out` folder.

## Read the accessibility results

The command runs the default [axe-core rules](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md) on each page. Each result records the engine version, rule ID, impact, guidance link, available WCAG tags, affected count and up to ten sample targets per finding. Attribute values in selectors may be masked.

- Fix confirmed violations and repeat the command.
- Review incomplete rules in the browser. Record the result for each affected element.
- Count passed and inapplicable rules separately. Neither count establishes WCAG conformance.

Incomplete rules and design observations never trigger a policy failure.

## Review design decisions

| Observation           | When to inspect the screenshot                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Heading scale         | The first visible H1 is at most the font size of the first visible paragraph with at least 80 rendered characters.                         |
| Line spacing          | A paragraph of at least 80 rendered characters has text on at least two lines and has a numeric line height below 1.3 times its font size. |
| Alignment and spacing | Four or more visible list items form a vertical stack and their leading edges or vertical gaps vary by at least 8 CSS pixels.              |

Treat each observation as a prompt. Compare the primary action, visual hierarchy, rhythm and grouping with the design brief and shared components. Record the viewport, evidence, expected result and decision. An intentional indent can explain a difference. The report lists up to 20 observations per viewport and gives no aesthetic score.

## Finish the review in the live app

1. Complete the main task with Tab, Shift+Tab, Enter, Space and Escape. Check focus visibility, dialog focus and focus return.
2. Use a screen reader. Record the browser, device and assistive technology versions. Check names, landmarks, reading order, announcements and error recovery.
3. Check text at 200% zoom, reflow at 320 CSS pixels, touch targets, motion preferences and the meaning of image descriptions.
4. Repeat for each role and for empty, loading, error and expanded states. Save notes separately. The offline checklist has no persistent storage.

Use the [W3C evaluation guidance](https://www.w3.org/WAI/test-evaluate/tools/selecting/) to plan manual tests beyond the automated scan.

[Previous: Read a report](reports.md) | [All guides](README.md) | [Next: Check pages behind a sign-in](auth.md)
