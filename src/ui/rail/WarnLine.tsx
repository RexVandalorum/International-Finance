import type { ReactNode } from 'react';

/**
 * A warning under a form that keeps its line whether or not there is anything to say, so the menu around it
 * does not grow and shrink as the player changes things.
 */
export function WarnLine({ children, as: Tag = 'p', className = '' }: { children?: ReactNode; as?: 'p' | 'span'; className?: string }) {
  const shown = children !== null && children !== undefined && children !== false && children !== '';
  return <Tag className={`small down warn-line ${className}`.trim()} role="status" aria-hidden={shown ? undefined : true}>{shown ? children : null}</Tag>;
}
