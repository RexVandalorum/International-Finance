import type { Fx } from './baronFx';
import type { PlayerProfile } from './player';

// Where a background and a trait meet. Filled in with the pairings.

export type PairingId = string;
export interface Pairing { id: PairingId; label: string; fx: Fx }
export const PAIRINGS: Record<PairingId, Pairing> = {};
export function pairingsOf(_p: Pick<PlayerProfile, 'background' | 'traits'>): PairingId[] { return []; }
