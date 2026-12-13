// The photographs of men no history names: the plungers on the Street wear
// them, and so do the barons a sandbox makes up, from the far end of the list.

const files = import.meta.glob<string>('../../assets/portraits/plungers/*.jpg', { eager: true, query: '?inline', import: 'default' });
/** Every plunger photograph by its file name. */
export const PLUNGER_FILES: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -4), src]));

/** The strangers, in a fixed order. */
export const STRANGERS: string[] = Object.keys(PLUNGER_FILES).filter((k) => k.startsWith('stranger-')).sort().map((k) => PLUNGER_FILES[k]!);

/** The face of the n-th baron a sandbox makes up (1 and up), taken from the end of the strangers so the plungers keep theirs as long as they can. */
export function madeBaronPhoto(id: string): string | undefined {
  const m = /^rival-(\d+)$/.exec(id);
  if (!m || !STRANGERS.length) return undefined;
  return STRANGERS[STRANGERS.length - 1 - ((Number(m[1]) - 1) % STRANGERS.length)];
}
