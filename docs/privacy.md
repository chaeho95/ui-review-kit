[ui-review-kit](../README.md) / [Guides](README.md) / Reference

# Private data

For a first run, choose a route with test data. Exclude `.ui-review-kit/` and `.auth/` from version control. If you use `--out` or `--markdown-out` elsewhere, check those paths too.

The CLI works without a ui-review-kit account. It writes results locally and sends no usage data. The browser still contacts the services your app uses. If you [send a header](auth.md#send-a-header), check third-party requests before you run the command.

The [GitHub action](ci.md) uploads an artifact by default and tries to comment on pull requests. Turn off both options if you want only a job summary and logs.

## What a report contains

| Data                                                                          | In the results                                                            |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Page content                                                                  | Screenshots can include anything visible to the test account.             |
| Console messages                                                              | Recorded errors can include the values the app logs.                      |
| Addresses and query strings of your routes                                    | Yes                                                                       |
| Method, path and status of requests, and the top-level keys of JSON responses | Yes, without query strings and values                                     |
| Username and password in a target URL                                         | No                                                                        |
| Header values                                                                 | No separate field. Check the page and console for values the app repeats. |
| The contents of a storage state file                                          | No copy of the file. The signed-in page can contain private data.         |
| The value of a `fill` step                                                    | No separate field. The value may be visible in the screenshot.            |

## Keep credentials out of reports

For comparisons and `inspect`, the CLI strips the username and password from a target such as `http://USER:PASSWORD@HOST` when it records the address. The `audit` command rejects a URL with credentials.

The CLI doesn't add the headers or the storage state file to a report as separate fields. But if the app logs a header value with `console.error`, that value can appear in `inspect --json`. Check what the app renders and logs before sharing the output.

Keep secrets out of route query strings. The report includes those URLs.

A comparison embeds the screenshots in both `report.html` and `report.json`. Removing `images/` leaves those copies intact. If the capture contains private data, correct the test fixture and rerun in a fresh output folder before sharing.

## Before you share a report

1. Use a test account for pages behind a sign-in. Screenshots can include whatever that account sees.
2. Look through screenshots, console messages and URLs in every file you intend to send, including any JSON or Markdown summary.
3. Keep sign-in state files outside version control. Anyone who has such a file can use the session.
4. For a private page, prefer a local run. Before using GitHub Actions, review the URLs, query strings, route names and warnings that may appear in logs and the job summary.
5. Set `upload-artifact: 'false'` to skip the report upload and `comment: 'false'` to skip the PR comment. A generated job summary can still appear. Neither switch hides the workflow logs.

[`urk mcp-http`](mcp.md#share-a-read-only-report) shares one report with an MCP client. It listens on your own computer only and asks for a token.

[Previous: What the checks measure](checks.md) | [All guides](README.md) | [Next: Troubleshooting](troubleshooting.md)
