import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Marked, Renderer } from 'marked';

const project = 'https://github.com/chaeho95/ui-review-kit';
const home = 'https://chaeho95.github.io/ui-review-kit/';
const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const escape = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_ -]/gu, '')
    .replaceAll(' ', '-');
const special = new Map([
  ['overview', 'README.md'],
  ['index', 'docs/README.md'],
  ['skill', 'SKILL.md'],
  ['frameworks', 'examples/first-run/README.md'],
  ['demo', 'examples/demo-app/README.md'],
]);

function image(file, alt) {
  if (!/^docs\/assets\/[a-z0-9-]+\.png$/.test(file)) throw Error('Unexpected guide image: ' + file);
  const png = readFileSync(new URL(file, root));
  return (
    '<img loading="lazy" width="' +
    png.readUInt32BE(16) +
    '" height="' +
    png.readUInt32BE(20) +
    '" alt="' +
    escape(alt) +
    '" src="data:image/png;base64,' +
    png.toString('base64') +
    '">'
  );
}

function orderComparison() {
  return (
    '<div class="orders">' +
    [
      ['before', 'Before the fix', 'Order summary with the total outside the mobile viewport'],
      ['after', 'After the fix', 'Order summary with the $24.00 total in view'],
    ]
      .map(
        ([state, caption, alt]) =>
          '<figure style="margin:0"><figcaption>' +
          caption +
          '</figcaption><div class="crop">' +
          image('docs/assets/order-' + state + '.png', alt) +
          '</div></figure>',
      )
      .join('') +
    '</div>'
  );
}

function resolve(file, url, pages) {
  const [link, anchor] = url.split('#');
  if (link === home && !anchor) return '#overview';
  if (link === home && anchor && !anchor.includes('=')) return '#' + anchor;
  const prefix = project + '/blob/main/';
  let target;
  if (link.startsWith(prefix)) target = link.slice(prefix.length);
  else if (/^https:\/\//.test(url)) return url;
  else if (/^http:\/\/(?:localhost|127\.0\.0\.1)(?:[:/]|$)/.test(url)) return url;
  else if (/^[a-z][a-z0-9+.-]*:|^\/|\\/i.test(link)) throw Error('Unexpected guide link: ' + link);
  else target = link ? path.posix.join(path.posix.dirname(file), link) : file;
  if (pages.has(target)) return '#' + pages.get(target) + (anchor ? '--' + anchor : '');
  // Files that the site leaves out open on GitHub.
  if (existsSync(new URL(target, root))) return prefix + target + (anchor ? '#' + anchor : '');
  throw Error('Missing target for ' + file + ': ' + url);
}

// The site leaves out the pages about the project itself, so it also drops them from its lists.
const withoutProject = (md) =>
  md
    .replace(/^\| Project +\|.*\n/m, '')
    .replace(/^## Project\n[\s\S]*$/m, '')
    .replace(/ \| \[Next: Upgrade notes\]\(upgrading\.md\)/, '');

function render(id, file, pages) {
  const renderer = new Renderer();
  const ids = new Set();
  renderer.heading = function ({ tokens, text, depth }) {
    const name = id + '--' + slug(text);
    if (ids.has(name)) throw Error('Duplicate guide heading: ' + name);
    ids.add(name);
    const heading =
      '<h' + depth + ' id="' + name + '">' + this.parser.parseInline(tokens) + '</h' + depth + '>';
    return name === 'overview--check-the-fix' ? heading + orderComparison() : heading;
  };
  renderer.html = ({ text }) => escape(text);
  renderer.link = function ({ tokens, href }) {
    const label = this.parser.parseInline(tokens);
    const target = resolve(file, href, pages);
    return '<a href="' + escape(target) + '">' + label + '</a>';
  };
  renderer.image = ({ href, text }) => image(path.posix.join(path.posix.dirname(file), href), text);
  renderer.table = function (token) {
    return (
      '<div class="grid" tabindex="0" role="region" aria-label="Scrollable table">' +
      Renderer.prototype.table.call(this, token) +
      '</div>'
    );
  };
  renderer.code = ({ text, lang }) =>
    '<pre class="' + escape(lang || 'text') + '"><code>' + escape(text) + '</code></pre>';
  const md = withoutProject(read(file))
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^\[!\[.+$/gm, '')
    .replace(/^<\/?details>|^<summary>.*<\/summary>$/gm, '');
  return new Marked({ renderer }).parse(md);
}

export function buildGuide() {
  const html = read('scripts/guide.html');
  const order = Array.from(html.matchAll(/data-doc="([a-z-]+)"/g), (m) => m[1]);
  const pages = new Map(order.map((id) => [special.get(id) ?? 'docs/' + id + '.md', id]));
  const articles = Array.from(pages, ([file, id]) => {
    const body = render(id, file, pages);
    return (
      '<article id="' +
      id +
      '" data-path="' +
      file +
      '" tabindex="-1">' +
      body +
      '<footer><a href="#' +
      id +
      '">Top of this guide</a><span>' +
      file +
      '</span></footer></article>'
    );
  });
  const output = html.replace('<!-- GUIDE_CONTENT -->', () => articles.join('\n'));
  const ids = new Set(Array.from(output.matchAll(/ id="([^"]+)"/g), (m) => m[1]));
  for (const [, anchor] of output.matchAll(/ href="#([^"]+)"/g)) {
    if (!ids.has(anchor)) throw Error('Missing guide anchor: ' + anchor);
  }
  return output;
}
