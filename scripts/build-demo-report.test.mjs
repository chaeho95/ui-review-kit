import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { checkAuditPage, checkDemoPage, checkScenarioPages } from './build-demo-report.mjs';

const image = 'data:image/png;base64,AAAA/home/AAAA/Users/AAAA';

function page({ note = '', status = 'fail' } = {}) {
  const result = (route, viewport, extra = {}) => ({
    route,
    viewport,
    screenshots: { changed: true, baseDataUrl: image },
    newLayoutIssues: [],
    newConsoleIssues: [],
    networkDiff: { statusChanged: [] },
    ...extra,
  });
  const report = {
    note,
    summary: { status },
    results: [
      result('/', 'desktop'),
      result('/', 'mobile'),
      result('/pricing', 'desktop', {
        newConsoleIssues: [{}],
        networkDiff: { statusChanged: [{}] },
      }),
      result('/pricing', 'mobile', {
        newLayoutIssues: [{ type: 'horizontal-overflow' }, { type: 'broken-image' }],
      }),
    ],
  };
  return (
    '<!doctype html><html><body><div id="root"></div><script>window.__UI_REVIEW_KIT_REPORT__=' +
    JSON.stringify(report) +
    ';</script></body></html>\n'
  );
}

test('accepts a report with every finding kind and ignores screenshot data', () => {
  assert.equal(checkDemoPage(page(), []).results.length, 4);
});

test('rejects local paths outside screenshot data', () => {
  for (const note of ['/Users/name/app', '/home/runner/work', 'C:\\Users\\name', '/srv/checkout']) {
    assert.throws(() => checkDemoPage(page({ note }), ['/srv/checkout']), /local path fragment/);
  }
});

test('rejects a page without report data or without the expected findings', () => {
  assert.throws(() => checkDemoPage('<!doctype html><div id="root"></div></html>', []), /embed/);
  assert.throws(() => checkDemoPage(page({ status: 'pass' }), []));
});

const auditPage = (extra = '') =>
  `<!doctype html><html><body><img src="${image}"><h3>Violations (1)</h3><p>color-contrast</p>` +
  `<code>.eyebrow-badge</code><a href="https://dequeuniversity.com/rules">Guide</a>${extra}</body></html>\n`;

test('accepts a page review with the contrast finding', () => {
  checkAuditPage(auditPage(), []);
});

test('rejects a page review without the finding, with a local path or with an outside file', () => {
  assert.throws(() => checkAuditPage(auditPage().replace('color-contrast', ''), []), /contrast/);
  assert.throws(() => checkAuditPage(auditPage('/srv/checkout'), ['/srv/checkout']), /local path/);
  for (const tag of [
    '<script src="https://example.com/a.js"></script>',
    '<link rel="stylesheet" href="a.css">',
    '<img src="images/a.png">',
  ])
    assert.throws(() => checkAuditPage(auditPage(tag), []), /another file/);
});

function scenario(change = () => undefined) {
  const results = [
    { role: 'guest', exitCode: 0 },
    {
      role: 'viewer',
      exitCode: 1,
      statusMismatches: [{ side: 'head', expected: 403, actual: 200 }],
    },
    {
      role: 'admin',
      exitCode: 1,
      review: { checks: [{ layout: { horizontalOverflow: { viewportWidth: 375 } } }] },
    },
  ];
  const pages = {
    'index.html':
      '<!doctype html><html>' +
      results.map(({ role }) => `<a href="./${role}/report.html">${role}</a>`).join('') +
      '</html>',
    ...Object.fromEntries(results.map(({ role }) => [`${role}/report.html`, page()])),
  };
  const run = { result: { exitCode: 1, results }, pages };
  change(run);
  return run;
}

test('accepts role results with one pass, one wrong status and one wide dialog', () => {
  const { result, pages } = scenario();
  checkScenarioPages(result, pages, []);
});

test('rejects role results with another outcome, a broken link or a local path', () => {
  for (const [change, message] of [
    [({ result }) => (result.results[0].exitCode = 1), /guest/],
    [({ result }) => (result.results[1].statusMismatches = []), /viewer/],
    [({ result }) => (result.results[2].review.checks = []), /admin/],
    [({ pages }) => delete pages['admin/report.html'], /admin\/report\.html/],
    [({ pages }) => (pages['viewer/report.html'] = page({ note: '/home/runner' })), /local path/],
  ]) {
    const { result, pages } = scenario(change);
    assert.throws(() => checkScenarioPages(result, pages, []), message);
  }
});

test('the pricing previews restore the width but leave the missing status indicator for review', async () => {
  const { pricingPreviews } = await import('./build-demo-report.mjs');
  const pages = pricingPreviews();
  const base = pages['try/base/index.html'];
  const head = pages['try/head/index.html'];
  const fixed = pages['try/fixed/index.html'];
  assert.match(base, /<main id="pricing">/);
  assert.match(base, /width: 380px/);
  assert.match(base, /width: 8px;\s+height: 8px;/);
  assert.doesNotMatch(base, /<script|\s(?:href|src)=|url\(/i);
  assert.notEqual(head, fixed);
  assert.equal(head.replace('width: 520px', 'width: 380px'), fixed);
  assert.notEqual(base, fixed);
  assert.equal(base.replace('background: #00775b;', 'background: transparent;'), fixed);
});

test('the Pages workflow starts only from main or by hand', () => {
  const workflow = readFileSync('.github/workflows/pages.yml', 'utf8');
  const triggers = workflow.slice(workflow.indexOf('\non:\n'), workflow.indexOf('\npermissions:'));
  // A release made with the workflow token starts no workflow, and the Pages environment
  // accepts the default branch only. A release trigger would never deploy.
  assert.deepEqual(
    [...triggers.matchAll(/^ {2}(\w+):/gm)].map((match) => match[1]),
    ['workflow_dispatch', 'push'],
  );
  assert.match(triggers, /branches:\n\s+- main\n/);
});

test('the guide includes the current documentation, examples and demo links', async () => {
  const { buildGuide } = await import('./build-guide.mjs');
  const html = buildGuide();
  const attrs = (pattern) => Array.from(html.matchAll(pattern), (m) => m[1]);
  const ids = attrs(/ id="([^"]+)"/g);
  const links = attrs(/ href="#([^"]+)"/g);
  assert.equal(new Set(ids).size, ids.length);
  for (const anchor of links) assert.ok(ids.includes(anchor), anchor);
  const articles = attrs(/<article id="([^"]+)"/g);
  assert.deepEqual(articles, attrs(/data-doc="([^"]+)"/g));
  assert.ok(articles.includes('frameworks'));
  const inRepository = ['upgrading', 'development'];
  for (const [, name] of readFileSync('docs/README.md', 'utf8').matchAll(/\]\(([a-z-]+)\.md\)/g))
    assert.equal(articles.includes(name), !inRepository.includes(name), name);
  // The pages about the project itself stay in the repository only.
  assert.doesNotMatch(html, /Upgrade notes|upgrading\.md/);
  assert.doesNotMatch(
    html,
    />Project<|Example files|Upgrade notes|(?:href|id)="#?(?:development|source)/,
  );
  const source = 'https://github.com/chaeho95/ui-review-kit/blob/main/';
  for (const file of ['docs/development.md#run-two-servers-manually', 'examples/preview.mjs'])
    assert.ok(html.includes('href="' + source + file + '"'), file);
  const linked = new Set(
    attrs(/ href="https:\/\/github\.com\/chaeho95\/ui-review-kit\/blob\/main\/([^"#]+)/g),
  );
  for (const file of linked) assert.ok(existsSync(file), file);
  assert.ok(
    html.includes('href="https://chaeho95.github.io/ui-review-kit/demo/#check=4&amp;tab=issues"'),
  );
  assert.ok(html.includes('id="overview--compare-one-page"'));
  assert.equal(html.match(/<script>/g).length, 2);
  assert.doesNotMatch(html, /<!-- GUIDE_CONTENT -->|<input type="search"|<img [^>]*src="https?:/);
});
