import type { ReactNode } from 'react';

export function Empty({ art, title, children, action }: { art?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="fv-empty">
      {art}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** "What happened and what to do", with Retry (DESIGN.md §12). */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Empty title="Couldn't load this" action={onRetry && <button type="button" className="fv-btn fv-btn--secondary" onClick={onRetry}>Retry</button>}>
      {message}
    </Empty>
  );
}
