[ui-review-kit](../README.md) / [Guides](README.md) / Reference

# What the checks measure

For a comparison, start with the changes that are new on head. For example, a banner that grows from 375px to 520px on a 375px viewport can trigger two findings. The screenshots differ, and the page now scrolls sideways. The new overflow alone triggers exit 1 under the default policy.

| Area           | What the result lists                                                                             | Does it fail by default?                                          |
| -------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Screenshots    | Changed pixels and areas, recolored parts, content that moved, a page that grew or shrank         | No, add `--fail-on visual`                                        |
| Layout         | Content that runs past the edge of the screen, also inside a dialog, and images that did not load | Yes, for new issues or [increased overflow](#layout-and-console). |
| Console        | Errors, uncaught exceptions and hydration warnings                                                | Yes, for new errors                                               |
| Network        | Matching fetch and XHR responses that change from below 400 to 400 or higher                      | Yes                                                               |
| JSON responses | Top-level keys that an API added or removed                                                       | No                                                                |
| Accessibility  | Violations of the axe-core rules, and rules that a person has to check                            | No, add `--fail-on accessibility` to `audit`                      |
| Design         | Headings no larger than the text, tight line spacing, uneven lists                                | No. Only `audit` lists these observations.                        |

`inspect` counts fetch and XHR responses with HTTP status codes of 400 or higher. A comparison lists requests that appear only in `head` under added requests. Their status codes alone don't trigger a network regression. A new console error from the same request can still fail the check.

The report keeps console errors that also occurred on base. Those existing errors do not fail the comparison.

`audit` makes the last two checks. Its own guide, [Review accessibility and design](audit.md), describes them. This page covers the others.

## Screenshots

Chromium captures the full page at a device scale factor of 1. The default color scheme is light. The `mobile` preset is a 375x812 viewport in Chromium. Check touch behavior and device-specific rendering on the target device. The collector prepares the page in this order.

- It waits up to three seconds for network idle and for web fonts.
- It loads lazy images and waits up to three seconds for them to decode.
- It jumps animations and transitions to their end state and hides the text caret.
- It pauses each video on its first frame.

Content that a script adds when the page scrolls is missing by default. Add `--scroll-page` to scroll each page to the bottom and back before the capture. The option is off by default because it makes a page that scrolls without end longer. The collector stops after 60 screens and says so in a warning.

Pages render their light theme by default. Add `--color-scheme dark` to ask each page for its dark theme through `prefers-color-scheme`. Both sides of a comparison use the same scheme. The report names it next to the viewports. To review both themes, run once per scheme with a separate `--out` directory. A site that switches themes with a class or a stored preference needs that state set another way, such as `--storage-state`. The `audit` and `scenario` commands both accept `--color-scheme` and the `colorScheme` config key. In a scenario, supply login state per role. The design policy helper has no scheme option.

### Wait until the page is at rest

A comparison normally loads base and head in parallel. The CLI pairs captures by elapsed time since each page loaded. This helps when one server responds later. A clock can still show different times. Use `--mask` on a clock if it falls outside the review.

After the first capture, the CLI waits 250 ms and tries again. If the page changes, it continues looking for two consecutive matching captures for about three seconds. When both sides run together, it looks for a time when both pages were stable. A [scenario](scenarios.md) runs base first and then head, as does a comparison with `--concurrency 1`. Those runs check each side for stability independently.

If the page keeps moving, look for a warning that identifies the affected area. If a repeat capture fails, the earlier screenshot remains available. The CLI may also warn about incomplete link discovery or a JSON body it could not read. These warnings do not change the exit policy.

Content, console events and requests that arrive after the selected captures may be absent from the report. For a page that replaces a placeholder with data, [wait for a visible element](scenarios.md#verify-the-final-screen) that appears only after the data loads.

### Warnings about a capture

Each check includes any of the following warnings in `captureWarnings`.

| Warning                                                   | Meaning                                                                                                   |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Inner scroll container ... holds Npx`                    | The content scrolls inside a container, and only the visible part is captured.                            |
| `Content changed between two captures ...`                | Something in that rectangle still moves. Mask it.                                                         |
| `The page changed size between two captures ...`          | The page is still loading or moving.                                                                      |
| `Scrolling stopped after 60 screens ...`                  | The page extends past the scroll limit. Check for missing content below it.                               |
| `The page opened N native dialogs ...`                    | An `alert`, `confirm` or `prompt` was dismissed. A confirm or prompt received Cancel.                     |
| `The page opened N new tabs or windows ...`               | Only the original page is captured. Check the new page with its own route.                                |
| `Storage state has N expired cookies ...`                 | The saved sign-in state is stale for this site. Save it again if the page looks signed out.               |
| `Storage state has a sign-in token in localStorage ...`   | The token belongs to another port or name of this host. See [where a state works](auth.md#use-the-state). |
| `Storage state has no cookie or localStorage ...`         | Nothing in the state belongs to this address. Sign in at the host that the check opens.                   |
| `An open dialog (...) extends Npx below the viewport ...` | A fixed dialog is cut off and cannot be scrolled. Check its lowest controls.                              |
| `The main document returned HTTP 404 ...`                 | The address is wrong or the server failed. Both builds can show the same error page, so the check passes. |
| `Requests from the page returned HTTP 401 or 403 ...`     | The page may show a signed-out shell. Check the sign-in state and role.                                   |

A warning that only one side raised starts with `Head only:` or `Base only:`. The terminal summary, the Markdown summary and the report show the same warnings.

A page with a web font request that never completes, or a script that never yields, stops the run with a `Failed to capture` error that names the page. Fonts and text rendering differ between operating systems, so capture base and head on the same machine.

### Count a visual change

For a comparison, read `checks[].visual` in the `--json` output or `results[].screenshots` in the saved `report.json`. For example, `visual.summary` contains a plain sentence such as `1 region changed: 10,000 px at x=600, y=4000, 100x100.` The terminal summary, the Markdown summary, the `--json` output, MCP results and the Visual tab all show that sentence, so a person and an agent read the same explanation.

The base and head images are saved at their own sizes. The diff image covers the shared canvas, which is the larger width and the larger height. Pixelmatch compares only the area both screenshots cover, with a threshold of `0.1`, and excludes pixels it identifies as anti-aliased. It judges each pixel on its own, so a small step in color passes however large the area is. A separate rule detects [faint color changes](#faint-color-changes). A pixel outside that area counts as changed if exactly one screenshot covers it and no mask hides it. Compare `overlapDiffRatio` with `paddingDiffPixels` to tell whether the shared area changed or the page grew.

The CLI counts a visual change when `diffRatio` exceeds `0.001` (0.1%), or when one dense changed region or the size change covers at least 100 pixels. The second rule catches a broken button on a very tall page. `visual.changeReasons` lists the rules that applied (`ratio`, `region` or `size`). For the default region rule, a 16x16 tile needs at least six changed pixels to count as dense. Scattered changes can still exceed the ratio threshold. `visual.regions` lists up to 50 changed regions in canvas pixels. When most of the difference comes from content that moved up or down, `visual.verticalShift` reports where the moved content starts, the offset, and how little differs after realignment. The shift check excludes masked columns from the pixel count and the ratio. Overlapping masks exclude a column once.

### Faint color changes

A page background from `#ffffff` to `#f3f4f6` or a border that moves by one step of a palette changes many pixels by too little for the threshold. The comparison counts such a change when at least 100 pixels turn from the same color into the same other color, each next to another pixel of that change. A photo that was saved again does not qualify. Some of its color pairs repeat as well, but most of the differences around them do not. The two colors must differ by more than `0.01` on the scale that Pixelmatch uses, and by at least three of 255 levels in one channel, so rounding does not count. The soft edges of a recolored letter and the parts of a gradient where no color repeats count together with the area next to them.

`visual.colorChanges` lists up to five changes, largest first. The list includes both weak and strong colors.

```json
[{ "base": "#2563eb", "head": "#1d4ed8", "pixels": 27982 }]
```

Search the styles for the `head` color to find the edit. Content that only moved is not listed, because its colors swap in both directions or go on next to the change. Where moved content is the largest change, the list names recolored areas such as a button, and leaves out lines and text, because the edges of moved letters look the same. When pixels differ but none of them counts, `visual.summary` says so and gives their number.

### Tested edits

The default thresholds can miss visible edits. In this test on macOS on 2026-12-25, each desktop capture showed a single edit to a billing page with eight cards and a table.

| Edit                                            | Changed pixels | Counted |
| ----------------------------------------------- | -------------- | ------- |
| Page background from `#ffffff` to `#fafafa`     | 1,452,236      | Yes     |
| Text color from `#111827` to `#1f2937`          | 34,441         | Yes     |
| All borders from `#e5e7eb` to `#d1d5db`         | 26,688         | Yes     |
| Soft shadow of eight cards removed              | 7,630          | Yes     |
| One button from `#2563eb` to `#1d4ed8`          | 3,602          | Yes     |
| Border of one card removed                      | 972            | Yes     |
| One badge from `#dcfce7` to `#bbf7d0`           | 793            | Yes     |
| One button moved by 1 pixel                     | 151            | Yes     |
| One letter of a sentence replaced               | 64             | No      |
| Star icon of 16 pixels removed                  | 62             | No      |
| Status dot of 8 pixels removed                  | 36             | No      |
| Chevron icon of 24 pixels removed               | 16             | No      |
| Corner radius of eight cards from 8 to 4 pixels | 0              | No      |

Lower `--visual-min-region-pixels` when a small edit has to count. With 50, the run also counted the letter and the star, and with 10 the dot and the chevron. The corner radius stayed out at both values, because its 1,464 pixels differ by less than the color threshold. A lower limit also counts smaller unintended differences, so compare the same build with itself first. A value of 0 turns the region rule and the rule for faint colors off.

### Masks

A `--mask` selector hides its elements with a gray box in both screenshots. The comparison ignores the masked rectangles of both sides, so an element that exists on only one side does not count as a change. A selector that is not valid CSS stops the run with an error. `visual.ignoredPixels` reports how many pixels the masks excluded. Masked pixels are left out of `diffRatio` and `overlapDiffRatio`, so a large mask does not dilute a change in the rest of the page.

When both PNG files contain identical bytes, the comparison decodes the image once and produces a transparent diff. The report still counts masked pixels. If the files differ, the comparison checks the pixels. Two encodings of the same image can produce a zero diff.

## Layout and console

A page overflows when the document scroll width exceeds the viewport width. Each build samples up to ten overflowing elements, prioritizing distinct selectors. If a fix brings an existing overflow into the sample, the comparison checks its previous width before calling it new. A dialog can add findings outside this sample. A warning means a change outside both samples can still go unnoticed.

If a banner already extends 5px past the viewport and now extends 145px, the comparison counts one regression and reports both measurements. If both samples include the banner, an unchanged or smaller overflow stays in the existing issues. A difference of 1px on an edge counts as unchanged, because the measurements are rounded to whole pixels. If the same banner overflows by the same amount in both builds but appears in only one sample, the report leaves it out.

The comparison matches an element by its ID. Without one, it takes the tag and the first two classes and looks for the same place among all such elements, for example the second of three `div.card`. It counts them below the nearest ancestor with an ID, or in the whole page without one. A banner with other classes above the card does not change that place. If the number of these elements differs between the builds, or one of the first two classes changed, the position decides: the path of siblings with the same tag from the same ancestor, or from the document root. A class change alone does not create a new issue. An element without an ID can still count as new if its place and its position both changed, for example when another card is inserted before it. The comparison uses each element's own edges, so a wider neighbor does not make every overflow worse.

In the Layout tab, compare the two measurements under **Overflow by element**. For CLI `--json` or MCP, read `checks[].layout.overflowChanges`. In the saved `report.json`, read `results[].overflowChanges`. Each entry records its matching method and the observed sides. The status can be `new`, `worsened`, `improved`, `unchanged`, `resolved` or `uncertain`. A missing side means the collector saw no corresponding overflow on that build. It does not prove the element was visible or exactly 0px past the edge. Inspect both screenshots when the match is uncertain.

An open dialog is usually fixed and does not widen the document, so the collector also checks `dialog[open]`, `role="dialog"`, `role="alertdialog"` and `aria-modal="true"` elements. It reports dialog content that runs past the right or the left edge of the viewport, unless a box inside the dialog clips or scrolls it. A panel that waits wholly off screen is not reported. A fixed dialog that extends below the viewport with nothing to scroll adds a capture warning, because the report has no layout type for it and the exit code stays the same. It flags a completed image with zero natural width as broken. The finding names the image address without its query string or fragment, so a signed or cache-busting address matches between the two builds. An inline `data:` image is named by its media type.

Console comparisons use normalized message fingerprints. A query string, a line number and [the address of the build itself](#addresses-in-findings) do not count. New errors, uncaught page exceptions and hydration warnings count toward failure. A warning that becomes an error counts as a new error. Ordinary warnings remain available in the report.

### Addresses in findings

Base and head run at two addresses, and pages often write their own address into a message, an image or a request. The comparison leaves that address out, so a known finding matches between the two builds. It covers the host and port of the target URL, the host that a redirect led to, and the folder of a preview such as `/pr-1/`.

The address of any other server counts. If the page of head also fails to reach `127.0.0.1:6379`, that is a new error even when base reports the same error for `127.0.0.1:5432`. Each build can have an API of its own, though. A message with a full URL, such as `http://localhost:4001/users`, therefore matches one message that only base has and that differs in nothing but the server.

## Requests and routes

The collector groups fetch and XHR responses by method and pathname, ignoring the preview folder and query string. For example, `GET /api/plans?page=1` and `GET /api/plans?page=2` share a group. Within a group, an HTTP error takes precedence over a success. If head returns 500 and then 200, the group still shows 500. A network regression requires a matching group that returned a status below 400 on base and 400 or above on head.

JSON comparisons cover top-level object keys. They skip nested fields and top-level arrays. The collector waits up to three seconds per JSON body for those keys. It compares keys only when every response in the group on both sides yields a JSON object. An empty object has zero keys. If a body takes longer, the collector skips the key comparison for that group and still compares HTTP status codes.

The crawler finds links at 1440x900, even for a mobile-only capture. Use explicit routes for links visible only on narrow screens. It follows rendered links on the same origin, removes queries and fragments, and skips common static assets. When you list routes, or when base and head have different paths, it stays in the folder that the target names. It never follows a link whose path has a segment such as `logout`, `sign-out`, `delete`, `remove`, `destroy` or `unsubscribe`. Other URLs can still change state. Review allowed routes and use a disposable test account. To check such a page, name it in `--routes`. For a screen that requires clicking a button or submitting a form, [write a scenario](scenarios.md#choose-the-steps).

## Speed

Comparing two pages of the [demo app](development.md) at two screen sizes takes 2.8 seconds on an Apple M3 Pro (median of six runs on 2026-12-25). Version 0.11.0 needed 4.4 seconds for the same pages. The HTML report of this run is 1,350 KiB.

## Limits

Check the content of each route. On a Vite app that only serves the home page, both `/` and `/pricing` can return the same HTML with HTTP 200. The comparison can pass at both paths without testing a pricing page.

- The checks run in Chromium only. Firefox and Safari can render the same page in another way.
- Both versions have to run during the comparison. The tool keeps no approved screenshots from earlier runs.
- Content that never comes to rest, such as an animated image or a canvas, can differ in every run. Cover it with `--mask`.
- JSON responses are compared by their top-level keys. Changes in nested fields are not reported.
- A saved storage state has cookies and `localStorage`, but no `sessionStorage`. If your app depends on `sessionStorage`, check whether it accepts [another sign-in method](auth.md) before running the review.
- On Windows, a comparison of a Next.js project with a branch needs `--base-setup-cmd`.

[Previous: Config file](configuration.md) | [All guides](README.md) | [Next: Private data](privacy.md)
