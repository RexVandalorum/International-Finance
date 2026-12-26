import { useEffect, useState } from 'react';

/** Put text on the clipboard, by the old way where the page is not let use the new one. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement('textarea');
    const last = document.activeElement as HTMLElement | null;
    box.value = text;
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.append(box);
    box.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch { /* Neither way is open. */ }
    box.remove();
    last?.focus?.();
    return done;
  }
}

/** Copies the table under it, for a spreadsheet. */
export function CopyTable({ text }: { text: () => string }) {
  const [said, setSaid] = useState<'' | 'Copied' | 'The browser refused'>('');
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(''), 2500);
    return () => clearTimeout(t);
  }, [said]);
  return (
    <button type="button" className="small office-copy" data-tip="Copies every line of the table, ready to paste into a spreadsheet" onClick={() => void copyText(text()).then((ok) => setSaid(ok ? 'Copied' : 'The browser refused'))}>
      <span aria-live="polite">{said || 'Copy table'}</span>
    </button>
  );
}
