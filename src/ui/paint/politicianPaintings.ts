// Approved paintings of real politicians, named for the boss's id in
// bossData.ts (assets/portraits/politicians/tweed.webp). Add the file and he
// wears it. Until then he has a face from the catalog.
const PAINTINGS = import.meta.glob<string>('../../assets/portraits/politicians/*.webp', { eager: true, query: '?url', import: 'default' });

export function politicianPainting(bossId: string): string | undefined {
  return PAINTINGS[`../../assets/portraits/politicians/${bossId}.webp`];
}
