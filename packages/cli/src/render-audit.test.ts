import { describe, expect, it, vi } from 'vitest';
import type { AuditReport } from './audit.js';
import { renderAudit, renderAuditSummary } from './render-audit.js';

function check(violations: number, incomplete: number, design: number, warning?: string) {
  return {
    viewport: { name: 'mobile', width: 375, height: 812 },
    accessibility: {
      violations: Array(violations).fill({}),
      incomplete: Array(incomplete).fill({}),
    },
    design: Array(design).fill({}),
    ...(warning ? { warning } : {}),
  };
}

describe('renderAuditSummary', () => {
  it('prints one line per viewport with a word that fits each count', () => {
    const report = {
      checks: [check(1, 1, 1, 'An image could not load.'), check(0, 2, 3)],
      reportHtmlPath: '/tmp/audit.html',
    } as unknown as AuditReport;
    expect(renderAuditSummary(report)).toBe(
      [
        'mobile | 1 violation, 1 incomplete rule, 1 design observation | An image could not load.',
        'mobile | 0 violations, 2 incomplete rules, 3 design observations',
        '/tmp/audit.html',
      ].join('\n'),
    );
  });
});

vi.mock('node:fs', () => ({ readFileSync: () => Buffer.from('screenshot') }));

describe('audit rule links', () => {
  function audit(id: string, helpUrl: string) {
    const rule = {
      id,
      helpUrl,
      help: 'Check this element',
      impact: 'serious' as const,
      affected: 1,
      targets: ['p'],
      criteria: [],
    };
    const report: AuditReport = {
      exitCode: 0,
      checks: [
        {
          viewport: { name: 'mobile', width: 375, height: 812 },
          screenshotPath: 'audit-1.png',
          design: [],
          accessibility: {
            engine: { name: 'axe-core', version: '4.14.1' },
            violations: [rule],
            incomplete: [],
            passed: 0,
            inapplicable: 0,
          },
        },
      ],
      manualChecks: [],
      reportHtmlPath: 'audit.html',
      reportJsonPath: 'audit.json',
    };
    const html = renderAudit(report, '.');
    expect(rule.helpUrl).toBe(helpUrl);
    return html;
  }

  it('links to the W3C criterion before the axe guide for color contrast', () => {
    const help = 'https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright';
    const html = audit('color-contrast', help);
    expect(html.match(/href="[^"]+"/g)).toEqual([
      'href="https://www.w3.org/TR/WCAG22/#contrast-minimum"',
      'href="' + help + '"',
    ]);
    expect(html).toContain('Deque University');
    expect(html).toContain('WCAG 2.2');
    expect(html).toContain('1.4.3');
    expect(html.match(/target="_blank" rel="noopener noreferrer"/g)).toHaveLength(2);
    expect(html.match(/opens in a new tab/g)).toHaveLength(2);
  });

  it('keeps other rules separate from the minimum contrast criterion', () => {
    const html = audit('image-alt', 'https://dequeuniversity.com/rules/axe/4.14/image-alt');
    expect(html).toContain('Deque University');
    expect(html).not.toContain('w3.org');
  });

  it('keeps the W3C criterion when the axe guide is unavailable', () => {
    const html = audit('color-contrast', '');
    expect(html).toContain('https://www.w3.org/TR/WCAG22/#contrast-minimum');
    expect(html).not.toContain('Deque University');
  });

  it.each([
    'invalid',
    'http://dequeuniversity.com/rules/image-alt',
    'https://dequeuniversity.com.example.org/rules/image-alt',
    'https://user@dequeuniversity.com/rules/image-alt',
    'https://dequeuniversity.com:8443/rules/image-alt',
    'https://dequeuniversity.com/rules-archive/image-alt',
    'https://dequeuniversity.com/rules/../other',
  ])('keeps the finding without linking to %s', (url) => {
    const html = audit('image-alt', url);
    expect(html).toContain('Check this element');
    expect(html).not.toContain('<a ');
  });
});
