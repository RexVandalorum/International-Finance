import type { Fx } from './baronFx';
import type { PlayerProfile } from './player';

// How the baron was raised. Filled in with the upbringing choices.

export function upbringingFx(_p: Pick<PlayerProfile, 'upbringing'>): Fx[] { return []; }

export interface Upbringing { schooling?: string; family?: string }
