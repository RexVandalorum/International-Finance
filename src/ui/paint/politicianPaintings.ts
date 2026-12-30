// Approved paintings of real politicians, named for the boss's id in
// bossData.ts (assets/portraits/politicians/tweed.webp). Add the file and he
// wears it. Until then he has a face from the catalog.
const PAINTINGS = import.meta.glob<string>('../../assets/portraits/politicians/*.webp', { eager: true, query: '?url', import: 'default' });

export function politicianPainting(bossId: string): string | undefined {
  return PAINTINGS[`../../assets/portraits/politicians/${bossId}.webp`];
}

// Lobbyist ids are reused by regional rosters. Match the historical name too.
const LOBBYIST_PAINTINGS = import.meta.glob<string>('../../assets/portraits/lobbyists/*.webp', { eager: true, query: '?url', import: 'default' });
export function lobbyistPainting(id: string, name: string): string | undefined {
  return id === 'weed' && name === 'Thurlow Weed' ? LOBBYIST_PAINTINGS['../../assets/portraits/lobbyists/weed.webp'] : undefined;
}
