import type { LayoutIssue, OverflowChange } from '@ui-review-kit/core/types';
import { LayoutIssueCard } from './IssueCards';

type LayoutTabProps = {
  overflowChanges?: OverflowChange[] | undefined;
  newLayoutIssues: LayoutIssue[];
  existingLayoutIssues: LayoutIssue[];
};

function measure(side: OverflowChange['base']) {
  if (!side) return 'no overflow observed';
  const { selector, left, right } = side;
  return `${selector} (left ${left === undefined ? 'unknown' : left + 'px'}, right ${right === undefined ? 'unknown' : right + 'px'})`;
}

export function LayoutTab({
  newLayoutIssues,
  existingLayoutIssues,
  overflowChanges,
}: LayoutTabProps) {
  return (
    <section className="panel" aria-label="Layout checks">
      <div className="panel-section">
        <h3>New layout issues ({newLayoutIssues.length})</h3>
        {newLayoutIssues.length === 0 ? (
          <p className="empty-state">No new layout regressions detected on this route.</p>
        ) : (
          <div className="issue-list">
            {newLayoutIssues.map((issue, index) => (
              <LayoutIssueCard key={`${issue.type}:${issue.selector}:${index}`} issue={issue} />
            ))}
          </div>
        )}
      </div>

      {overflowChanges && overflowChanges.length > 0 && (
        <div className="panel-section">
          <h3>Overflow by element</h3>
          <ul className="issue-list">
            {overflowChanges.map(({ status, base, head }, index) => (
              <li className="issue-detail" key={index}>
                <strong>{status}</strong>
                {` from ${measure(base)} to ${measure(head)}`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {existingLayoutIssues.length > 0 && (
        <details className="collapsible-section">
          <summary>Existing layout issues from base ({existingLayoutIssues.length})</summary>
          <div className="issue-list">
            {existingLayoutIssues.map((issue, index) => (
              <LayoutIssueCard
                key={`${issue.type}:${issue.selector}:existing:${index}`}
                issue={issue}
                muted
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
