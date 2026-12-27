[ui-review-kit](../README.md) / [Guides](README.md) / Automate

# Check design tokens and components

A screenshot cannot prove that a button is the shared button or that its color comes from the theme. For that, a reviewer or an agent needs the source. The source helper lists the design tokens and components on the changed lines, and the browser checks show what the page renders.

The [agent guide](agents.md#install-the-agent-guide) includes the source helper. For a pricing page, you might ask the agent to check the plan cards.

> Review the pricing page on mobile and desktop. Trace the plan cards' colors and spacing to theme tokens. Check whether the upgrade button uses the shared button component. For each finding, show the rule, file and line, screenshot and report path. List any states you could not check. After a fix, repeat the comparison and flag any visible differences.

## Run the source helper

Give the agent access to the matching source checkout and the running app. The [agent guide](https://github.com/chaeho95/ui-review-kit/blob/v0.12.6/SKILL.md#check-design-tokens-and-shared-components) explains how to trace styles and imports, then verify their effect in the browser. The CLI and MCP tools capture runtime evidence. The agent checks project conventions in the source.

Run the helper at the root of a trusted Git checkout with at least one commit. It reads your local changes, including staged edits and new files that Git hasn't ignored. It prints a JSON inventory to the terminal.

```bash
node .agents/skills/ui-review-kit/scripts/design-evidence.mjs HEAD
```

Check `files` first. If your edits are already committed, comparing with `HEAD` can give you an empty list. For a branch review, use the commit where the branch diverged from the target. Replace `origin/main` with a reference that exists locally.

```bash
base=$(git merge-base origin/main HEAD) &&
  node .agents/skills/ui-review-kit/scripts/design-evidence.mjs "$base"
```

Read `tokens` for CSS custom properties, `components` for static JSX references and `unverified` for files or imports that need a closer look. If a change replaces `var(--ink)` with a literal, search for `--ink` in the results. The helper can still list its remaining uses after an edit removes the reference.

### Why a small edit can list several tokens

- Editing one declaration can affect every token on the same line. Editing a selector or at-rule can affect its entire block. New files count in full.
- Changes to `@import`, `@layer` order or `@namespace` can affect every token in the file.
- Another stylesheet can use the same selector and property. The helper includes matching declarations and follows CSS aliases and nested `var()` fallbacks. For an edited definition, it lists aliases that depend on it and their uses.

These are candidates across themes. Check the computed value in the browser and trace the winning declaration before you report a mismatch. The helper compares selector text and property names. Review specificity, shorthand properties, source order, escaped CSS identifiers and generated styles yourself.

When you rename or remove a CSS token, check its remaining uses and aliases. The helper reads the old definition names from the comparison commit and lists locations in the current checkout. It searches `.css`, `.scss` and `.less` files for CSS custom properties. The helper does not follow Sass or Less variables, mixins or the indented `.sass` syntax. It does not list uses in CSS-in-JS or inline styles, so search the project for the old name as well. An empty `definitions` list can also mean that a dependency or a generated stylesheet supplies the value.

The helper prints JSON to stdout and reads the project's installed TypeScript parser for JSX. It works with TypeScript 5, 6 and 7. With TypeScript 7, the helper starts the native compiler that the package installs for the current platform, which needs Node.js 20.16 or later. If it cannot start, the helper still reports CSS tokens and lists each JS and TS file under `unverified`. It also lists skipped files and dynamic imports there. Use these limits to decide what you can report.

| Evidence                   | What to verify                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| CSS custom property        | Check the active theme, cascade, and computed value on the rendered element.                                                        |
| Static JSX import          | Trace any re-export or wrapper and confirm that the control appears on the tested route.                                            |
| Missing or uncertain match | Inspect dynamic imports, generated styles, and framework templates manually. Mark the result as unverified until you have evidence. |

## Source evidence helper scope and boundaries

The helper is a small static reader that points you to source lines. Its scope is fixed. It skips linked files and files larger than 1 MiB. Verify everything outside this scope in the browser with the CLI or MCP tools, or search the project yourself.

| Supported                                                                                         | Out of scope                                                                                  |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| CSS custom property (`--*`) definitions and uses in `.css`, `.scss` and `.less` files             | Sass and Less variables, mixins and functions, and the indented `.sass` syntax                |
| Tokens on edited or removed lines, with the same selector and property matched across stylesheets | Specificity, shorthand properties and source order in the cascade                             |
| Static JSX imports and uses, read with the project's TypeScript 5, 6 or 7                         | Vue, Svelte and other template formats                                                        |
| Relative named re-exports and an `export *` statement with one providing module                   | `tsconfig` path aliases, package aliases, bundler plugins and `export * as` namespace exports |
| Top-level `const` aliases and direct namespace exports such as `UI.Button`                        | Mutable aliases, wrappers, dynamic imports and CSS-in-JS or inline styles                     |

## Review procedure

Write a review table from `tokens` and `components` without asking the user to locate the files. Include one row per relevant token or control with its declaration or import, use sites, rendered evidence, verdict and recommended action. Group repeated uses. Keep the raw inventory local.

Check the full JSX name. A reference to `Button.Icon` cannot establish use of `Button` as the rendered control. Treat a JSX ID as uncertain if a later spread or dynamic ID can replace it. A final literal ID can identify a source candidate. Verify that the component forwards it to the expected element. For an edited token definition, follow the reported aliases to their uses in other stylesheets. For `currentColor`, compare the inherited text color with the element's own color. Confirm which branch the browser used before you recommend a change.

1. Read the project's design guidelines and the changed files. Locate the theme definitions, token aliases, shared component exports and relevant examples. Use the project's own conventions to decide which values and controls require reuse.
2. Trace each changed color, spacing value, radius and text style from the rendered element to the winning CSS rule and its token definition. Follow aliases through theme overrides, utility classes and CSS variables. Check fallbacks and inline styles. Record a literal as a violation only if a project rule applies and a matching semantic token exists.
3. Follow imports through re-exports and wrappers to the shared implementation. Compare the local control with the supported variants, accessible name, focus behavior and states. Document a justified exception if the shared component cannot meet the requirement.
4. Run the affected route at desktop and mobile widths. Use the same data and state in both builds. Read capture warnings and open the relevant image with `get_visual_diff`. Use browser inspection for computed values and interactive states when available. Record which themes, states and widths you checked.
5. Report each finding with the rule, source file and line, expected token or component, observed implementation, route, viewport and evidence path. Mark missing source, uncertain build identity and untested states as unverified.

After a fix, check the source again and repeat the same comparison in a fresh directory. Confirm that a reuse-only change preserves appearance and behavior. Give the reviewer both report paths and any unresolved exceptions.

## Check a design policy

This example assumes a React app with a `/settings` page and a shared `Button` component. Neither exists in the demo. Use a trusted Git project with at least one commit, the [CLI and Chromium](getting-started.md#install), TypeScript 5, 6 or 7 and the [matching agent guide](agents.md#install-the-agent-guide).

For example, suppose the edited file imports `Button` from `./ui`. That component must pass its ID to the rendered button.

```tsx
import { Button } from './ui';

export function Settings() {
  return <Button id="save">Save</Button>;
}
```

Adapt the JSX in the component that renders your settings page. If the page already has a save button, use that button instead of adding another one. If `component` is `unverified`, check that TypeScript is installed in the project, then check the import and ID. A matching color can still pass when the helper cannot read the JSX.

Start your app. Confirm that `/settings` renders a single visible `#save` with a computed text color that should match `--accent`. Substitute your actual URL, JSX ID, import path, export name and CSS variable. Save the following JSON as `policy.json` at the project root. Use the bare ID `save` in the JSON and `#save` when locating it in the browser. The policy opens a fresh browser session, so choose a page that works without saved credentials.

```json
{
  "url": "http://127.0.0.1:3000/settings",
  "rules": [
    {
      "id": "save",
      "source": "./ui",
      "imported": "Button",
      "property": "color",
      "token": "--accent"
    }
  ]
}
```

```bash
node .agents/skills/ui-review-kit/scripts/design-evidence.mjs HEAD --policy policy.json
```

For a match, look for `"component": "pass"`, `"color": "pass"` and `"status": "pass"` in `checks[0]`. Read `locations` to confirm which source file the helper matched. A rule can fail on the import and still pass on color.

Each rule joins a literal JSX ID to one visible DOM element. Use a unique ID across the checkout. An ID can use a quoted string, a template literal without substitutions, parentheses or TypeScript assertions such as `as const`, `satisfies` and a trailing `!`. A type annotation cannot turn a dynamic value into a fixed ID.

The helper checks the module and exported name, then compares the computed `color` or `background-color` with the custom property on that element. The color check uses the target element's color scheme for `light-dark()`. For `currentColor`, the helper compares text against the inherited color and backgrounds against the element's text color. A matching color alone cannot prove that the CSS used `var()`. Confirm the declaration in source.

The helper recognizes named imports, direct namespace exports such as `UI.Button` and top-level `const` aliases such as `const Save = Button` or `const Save = UI.Button`. It follows direct assignments in declaration order. Token names can include non-ASCII letters such as `--강조색`. A nested component such as `Button.Icon`, a dynamic ID, a duplicate match or an unresolved binding requires manual review.

The helper waits up to three seconds for all targets together. A missing, transparent or duplicate target stays `unverified`. A redirect to another origin, path or hash route (`#/` or `#!/`) stops the check. Verify the role in the live app if the sign-in screen uses the same address.

In source reports, `components[].reexports` lists each explicit named re-export with its file, line, module and original name. The helper follows relative imports with one matching JS or TS file or directory index. A `.js` or `.jsx` specifier also matches the TypeScript source with the same stem. A specifier of `.` or `..`, or one that ends with a slash, matches a directory index only. The list also has an `export *` statement when exactly one of the starred modules provides the name. If two or more provide it, the helper stops and names the file under `unverified`. Check package aliases, `tsconfig` path aliases and ambiguous paths manually. A cycle appears under `unverified`.

Policy rules compare the import path as written. If a barrel file re-exports a shared component, use the public import path in the policy and inspect the re-export. A local wrapper requires manual confirmation.

The policy command exits with 0 when all rules match, 1 for a mismatch, or 2 for an incomplete check or execution error. If one rule fails and another stays `unverified`, the command exits with 2. Check both results.

[Previous: MCP server](mcp.md) | [All guides](README.md) | [Next: Commands and options](cli.md)
