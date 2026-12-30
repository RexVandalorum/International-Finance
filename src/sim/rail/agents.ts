import { agentRosterPortrait } from './npcPortraits';
import { priced } from './prices';
import { isGermany, isBritain, onEra, isJapan } from './era';
import { coin } from './money';
import type { RailGameState, RailNews } from './railGame';
import { noteIncome } from './yearbook';
import { hasTrait, TRAITS, type TraitId } from './traits';

// The men you keep on retainer outside the companies: a newspaper man to
// write what you pay for, a private detective to watch your back, and a
// manager who goes through your books each month (manager.ts). Each is
// paid by the month from your own pocket and leaves when you cannot pay him.
// The lobbyist, the broker and the bodyguards are hired where they always
// were; the Agents drawer shows them all together.

export type PressManId = 'hack' | 'daily' | 'editor';
export type DetectiveId = 'captain' | 'pinkerton' | 'informers';
export type WireId = 'courier' | 'clerk' | 'insider';
export type AttorneyId = 'nassau' | 'firm' | 'counsel';
export type ManagerId = 'bookkeeper' | 'business' | 'steward';
export type AgentKind = 'press' | 'detective' | 'wire' | 'attorney' | 'manager';

export interface Agents {
  press?: PressManId;
  detective?: DetectiveId;
  /** Who brings you the news before the papers have it. */
  wire?: WireId;
  /** Your own lawyer, to sue those who wrong you and defend you when you are sued. */
  attorney?: AttorneyId;
  /** Who goes through your books at each month's end and puts what matters on your Desk. */
  manager?: ManagerId;
}

export interface AgentSpec {
  label: string;
  /** Who he is, in the Railway Mania. */
  mania: string;
  blurb: string;
  salary: number;
  maniaSalary: number;
  /** Only a baron with one of these traits knows where to find him. */
  needs?: TraitId[];
}

export interface PressManSpec extends AgentSpec {
  /** Against the usual odds a story is traced to you. */
  exposure: number;
  /** Against the usual price of a story. */
  cost: number;
}

export interface DetectiveSpec extends AgentSpec {
  /** Against the usual odds that a scheme of yours is revealed. */
  legal: number;
  /** Added to your chance of winning a suit. */
  suits: number;
}

export const PRESS_MEN: Record<PressManId, PressManSpec> = {
  hack: {
    label: 'A penny-press hack', mania: 'A penny-a-liner', salary: 300, maniaSalary: 60, exposure: 1.5, cost: 1,
    blurb: 'Writes anything for anyone and drinks the proceeds. Cheap, and his stories are traced half again as often.',
  },
  daily: {
    label: 'A man on a great daily', mania: 'A man on a great daily', salary: 1_000, maniaSalary: 200, exposure: 1, cost: 1,
    blurb: 'A writer on the Tribune who will put your story in its columns, at the usual price and the usual risk.',
  },
  editor: {
    label: 'The editor of a paper of his own', mania: 'The editor of a railway journal', salary: 2_500, maniaSalary: 500, exposure: 0.5, cost: 0.75,
    blurb: 'He owns the press and the paper. Stories cost a quarter less and are traced half as often.',
    needs: ['showman', 'politician'],
  },
};

export const DETECTIVES: Record<DetectiveId, DetectiveSpec> = {
  captain: {
    label: 'A retired police captain', mania: 'A retired Bow Street runner', salary: 400, maniaSalary: 80, legal: 0.85, suits: 0.03,
    blurb: 'Knows the precinct men and the court clerks. Your schemes are revealed a little less often.',
  },
  pinkerton: {
    label: "Pinkerton's National Detective Agency", mania: 'A private inquiry office', salary: 2_000, maniaSalary: 400, legal: 0.6, suits: 0.1,
    blurb: 'Operatives in every city, who find the clerk who would talk before he does and the witness a suit needs. Your schemes are revealed far less often, and your suits go better.',
  },
  informers: {
    label: 'Informers on the Street', mania: 'Informers in Capel Court', salary: 800, maniaSalary: 160, legal: 0.75, suits: 0.05,
    blurb: 'Clerks and messengers in the brokers\' offices who tell you who is asking questions about you.',
    needs: ['speculator', 'ruthless'],
  },
};

/** What a source hears, and how risky he is to keep. */
export interface WireSpec extends AgentSpec {
  /** The historical events of next month, a month early. */
  events: boolean;
  /** The barons' operations on the Exchange, the month before they begin. */
  street: boolean;
  /** A panic, the month before it breaks. */
  panics: boolean;
  /** Monthly chance he is found out, before your detective. */
  caught: number;
}

export const WIRES: Record<WireId, WireSpec> = {
  courier: {
    label: 'Couriers and a private wire', mania: 'Expresses and a private telegraph', salary: 500, maniaSalary: 100, events: true, street: false, panics: false, caught: 0,
    blurb: 'Your own riders and a leased wire to Washington and the West. You hear of great events a month before the papers print them.',
  },
  clerk: {
    label: 'A telegraph clerk on the barons\' wires', mania: 'A clerk in the Electric Telegraph office', salary: 1_500, maniaSalary: 300, events: true, street: true, panics: false, caught: 0.015,
    blurb: 'He copies the barons\' messages to their brokers. You hear of their raids and corners the month before they start, of shares they are quietly buying, and of great events early. If he is caught, it is your name in the papers.',
  },
  insider: {
    label: 'A friend in the Treasury', mania: 'A friend at the Bank of England', salary: 4_000, maniaSalary: 800, events: true, street: true, panics: true, caught: 0.01,
    blurb: 'A man who knows what the Treasury will do with its gold before the Secretary has told the President. All the clerk hears, and a panic the month before it breaks.',
    needs: ['politician', 'speculator', 'banker'],
  },
};

/** Your own lawyer: how hard he presses a suit of yours, and how well he defends you. */
export interface AttorneySpec extends AgentSpec {
  /** His strength in a suit you bring, from nothing to one. */
  power: number;
  /** Added to your chance of winning a suit brought against you. */
  defence: number;
}

export const ATTORNEYS: Record<AttorneyId, AttorneySpec> = {
  nassau: {
    label: 'A young lawyer off Nassau Street', mania: 'A young attorney in Lincoln\'s Inn', salary: 300, maniaSalary: 60, power: 0.45, defence: 0.04,
    blurb: 'Keen and cheap, and he knows the clerks. He can bring a suit for you, though a good firm will run rings round him.',
  },
  firm: {
    label: 'A Wall Street law firm', mania: 'A firm of City solicitors', salary: 1_200, maniaSalary: 240, power: 0.6, defence: 0.08,
    blurb: 'Partners who have sued railroads and defended them. Your suits go well, and suits against you go better.',
  },
  counsel: {
    label: 'Counsel of the first rank', mania: 'A leader of the Parliamentary bar', salary: 3_000, maniaSalary: 600, power: 0.75, defence: 0.13,
    blurb: 'The man the barons send for. He wins more than he loses, judges listen to him, and with a road\'s own counsel beside him he is better still.',
    needs: ['politician', 'ruthless', 'banker'],
  },
};

/** What a manager looks at, and how much of it he brings you. */
export interface ManagerSpec extends AgentSpec {
  /** What he goes through: what goes wrong at the companies you run, what could go better there and with your own money, and what other people own. */
  sees: ('worries' | 'chances' | 'outside')[];
  /** The most new matters he brings in a month, and the most he leaves on your Desk at once. */
  fresh: number;
  most: number;
}

export const MANAGERS: Record<ManagerId, ManagerSpec> = {
  bookkeeper: {
    label: 'A head bookkeeper', mania: 'A head clerk from a counting house', salary: 300, maniaSalary: 60, sees: ['worries'], fresh: 2, most: 3,
    blurb: 'Thirty years on a high stool, and he has never lost a penny he did not go back for. He finds what goes wrong in the books of your own companies, and keeps his opinions to himself.',
  },
  business: {
    label: 'A man of business', mania: 'A City man of business', salary: 1_000, maniaSalary: 200, sees: ['worries', 'chances'], fresh: 3, most: 5,
    blurb: 'He has wound up two houses and built up a third. He finds what goes wrong, and also what your companies and your own money could be doing better.',
  },
  steward: {
    label: 'The manager of a great fortune', mania: 'A partner from a merchant bank', salary: 2_500, maniaSalary: 500, sees: ['worries', 'chances', 'outside'], fresh: 3, most: 7,
    blurb: 'He says no all day on behalf of a very rich man, and means to do the same for you. All the man of business sees, and he watches other people\'s railroads and sites for new works besides.',
    needs: ['railroader', 'builder', 'pennyPincher', 'banker'],
  },
};
export const MANAGER_ORDER = Object.keys(MANAGERS) as ManagerId[];

export const ATTORNEY_ORDER = Object.keys(ATTORNEYS) as AttorneyId[];

export const PRESS_ORDER = Object.keys(PRESS_MEN) as PressManId[];
export const DETECTIVE_ORDER = Object.keys(DETECTIVES) as DetectiveId[];
export const WIRE_ORDER = Object.keys(WIRES) as WireId[];

export function agentSpec(kind: AgentKind, id: string): AgentSpec | undefined {
  return kind === 'press' ? PRESS_MEN[id as PressManId] : kind === 'wire' ? WIRES[id as WireId] : kind === 'attorney' ? ATTORNEYS[id as AttorneyId]
    : kind === 'manager' ? MANAGERS[id as ManagerId] : DETECTIVES[id as DetectiveId];
}

// The same men in Germany, before there is a penny press, a Pinkerton or a telegraph for hire.
type Told = { label: string; blurb: string };
const GERMAN_AGENTS: Record<string, Told> = {
  hack: { label: 'A feuilleton hack', blurb: 'Writes theater notices for four papers and anything else for anyone. Cheap, and his stories are traced half again as often.' },
  daily: { label: 'A man on the Cologne Gazette', blurb: 'A writer on a great daily who will put your story in its columns, at the usual price and the usual risk. The censor reads it too, until 1848.' },
  editor: { label: 'The editor of a railroad journal', blurb: 'He owns the press and the paper, and has the concession for both. Stories cost a quarter less and are traced half as often.' },
  captain: { label: 'A pensioned police inspector', blurb: 'Thirty years at the Molkenmarkt, and he still drinks with the men who keep the files. Your schemes are revealed a little less often.' },
  pinkerton: { label: 'A former privy police counselor', blurb: 'He opened letters for three ministers and kept copies. His people find the clerk who would talk before he does, and the witness a suit needs. Your schemes are revealed far less often, and your suits go better.' },
  informers: { label: 'Informers on the Burgstrasse', blurb: 'Clerks and messengers in the brokers\' offices who tell you who is asking questions about you.' },
  courier: { label: 'Couriers and carrier pigeons', blurb: 'Your own riders to Vienna and Paris, and a loft of pigeons at Aachen for the closing prices. You hear of great events a month before the papers print them.' },
  clerk: { label: 'A clerk in the state telegraph office', blurb: 'He copies the barons\' messages to their brokers. You hear of their raids and corners the month before they start, of shares they are quietly buying, and of great events early. If he is caught, it is your name in the papers.' },
  insider: { label: 'A friend in the Finance Ministry', blurb: 'A privy counselor who sees the state\'s books before the minister does. All the clerk hears, and a panic the month before it breaks.' },
  nassau: { label: 'A young assessor', blurb: 'He has passed all three examinations and waits for a post without pay, as they all do. He can bring a suit for you, though a good firm will run rings round him.' },
  firm: { label: 'A Cologne advocate and his office', blurb: 'The Rhineland kept Napoleon\'s courts, with juries and speeches, and he learned his trade in them. Your suits go well, and suits against you go better.' },
  counsel: { label: 'A privy counselor of justice', blurb: 'The man the barons send for. The judges were his students, he wins more than he loses, and with a road\'s own counsel beside him he is better still.' },
  bookkeeper: { label: 'A head bookkeeper from Hamburg', blurb: 'He keeps his books in two colors of ink and his desk in none. He finds what goes wrong in the accounts of your own companies, and keeps his opinions to himself.' },
  business: { label: 'A Prokurist of a trading house', blurb: 'He has signed for a Bremen firm these fifteen years and never once in the wrong place. He finds what goes wrong, and also what your companies and your own money could be doing better.' },
  steward: { label: 'A partner of a Cologne banking house', blurb: 'He has said no to two princes and a bishop. All the Prokurist sees, and he watches other people\'s railroads and sites for new works besides.' },
};
// And in Japan, where the newspapers are ten years old and suspended about once a month.
const JAPANESE_AGENTS: Record<string, Told> = {
  hack: { label: 'A novelist by the yard', blurb: 'Writes a serial for one little newspaper and scandal for three others. Cheap, and his stories are traced half again as often.' },
  daily: { label: 'A man on the Tokyo Nichinichi', blurb: 'A writer on a great daily who will put your story in its columns, at the usual price and the usual risk. The Home Ministry reads it too.' },
  editor: { label: 'The owner of an economic journal', blurb: 'He was at Lombard Street for a year and has been explaining it since. He owns the press and the paper. Stories cost a quarter less and are traced half as often.' },
  captain: { label: 'A retired police inspector', blurb: 'A Satsuma man who came up with the first constables of Tokyo, and still drinks with the men who keep the files. Your schemes are revealed a little less often.' },
  pinkerton: { label: 'A former secret agent of the Home Ministry', blurb: 'He sat in the back row of every Liberal meeting for three years, taking notes. His people find the clerk who would talk before he does, and the witness a suit needs. Your schemes are revealed far less often, and your suits go better.' },
  informers: { label: 'Informers in Kabutocho', blurb: 'Errand boys and teahouse maids around the Tokyo Stock Exchange, who tell you who is asking questions about you.' },
  courier: { label: 'Signal flags and runners', blurb: 'The rice brokers of Osaka have sent their prices from hill to hill with flags and telescopes for a century, faster than the government\'s wire on a clear day. You hear of great events a month before the papers print them.' },
  clerk: { label: 'A clerk in the government telegraph', blurb: 'He copies the barons\' messages to their brokers. You hear of their raids and corners the month before they start, of shares they are quietly buying, and of great events early. If he is caught, it is your name in the papers.' },
  insider: { label: 'A friend in the Finance Ministry', blurb: 'A secretary who sees the state\'s books before the minister does. All the clerk hears, and a panic the month before it breaks.' },
  nassau: { label: 'A young advocate', blurb: 'He has passed the new examination and bought a frock coat for it. He can bring a suit for you, though a good firm will run rings round him.' },
  firm: { label: 'A Kanda law office', blurb: 'French law on one shelf, English on the other, and a school of law on the floor above to pay the rent. Your suits go well, and suits against you go better.' },
  counsel: { label: 'A barrister of the Middle Temple', blurb: 'He ate his dinners in London and is one of the few men in Tokyo who has argued before an English judge. He wins more than he loses, and with a road\'s own counsel beside him he is better still.' },
  bookkeeper: { label: 'A clerk from an Osaka rice house', blurb: 'He does the sum on the abacus while you are still asking the question. He finds what goes wrong in the books of your own companies, and keeps his opinions to himself.' },
  business: { label: 'A graduate of Mr. Fukuzawa\'s school', blurb: 'He learned double entry from an English textbook and has been correcting it since. He finds what goes wrong, and also what your companies and your own money could be doing better.' },
  steward: { label: 'The head clerk of a great merchant house', blurb: 'Such houses are run by their clerks, and the family is told at New Year. All the graduate sees, and he watches other people\'s railroads and sites for new works besides.' },
};
const ALL_AGENTS: Record<string, AgentSpec> = { ...PRESS_MEN, ...DETECTIVES, ...WIRES, ...ATTORNEYS, ...MANAGERS };
const AMERICAN_AGENTS: Record<string, Told> = Object.fromEntries(Object.entries(ALL_AGENTS).map(([k, a]) => [k, { label: a.label, blurb: a.blurb }]));
onEra((id) => {
  const told = isGermany(id) ? GERMAN_AGENTS : isJapan(id) ? JAPANESE_AGENTS : AMERICAN_AGENTS;
  for (const [k, a] of Object.entries(ALL_AGENTS)) Object.assign(a, told[k]);
});

export const agentName = (state: Pick<RailGameState, 'scenarioId'>, a: AgentSpec) => (isBritain(state.scenarioId) ? a.mania : a.label);
export const agentSalary = (state: Pick<RailGameState, 'scenarioId' | 'priceDrift'>, a: AgentSpec) => priced(state, isBritain(state.scenarioId) ? a.maniaSalary : isGermany(state.scenarioId) ? Math.round(a.salary / 2) : isJapan(state.scenarioId) ? Math.round((a.salary * 0.35) / 10) * 10 : a.salary);

/** Why this man cannot be hired, or null. */
export function agentProblem(state: RailGameState, kind: AgentKind, id: string): string | null {
  if (state.finished) return 'The game is over.';
  const a = agentSpec(kind, id);
  if (!a) return 'No such man.';
  if (state.agents?.[kind] === id) return 'He is already in your pay.';
  if (a.needs && !a.needs.some((t) => hasTrait(state, t))) return `Only a baron with the ${a.needs.map((t) => TRAITS[t].label).join(' or ')} trait knows where to find him.`;
  if (state.cash < agentSalary(state, a)) return `He wants ${coin(agentSalary(state, a))} a month, paid in advance.`;
  return null;
}

/** Hire him, paying his first month, or let the man of this kind go. Mutates the state. */
export function hireAgent(state: RailGameState, kind: AgentKind, id: string | null, news: RailNews[]): void {
  const agents = (state.agents ??= {});
  const before = agents[kind] ? agentSpec(kind, agents[kind]!) : undefined;
  if (!id) {
    delete agents[kind];
    if (before) news.push({ kind: 'personal', text: `You let ${agentName(state, before).replace(/^A /, 'a ').replace(/^The /, 'the ')} go.` });
    return;
  }
  const a = agentSpec(kind, id)!;
  state.cash -= agentSalary(state, a);
  noteIncome(state, `agent:${kind}:${id}`, -agentSalary(state, a));
  if (kind === 'press') agents.press = id as PressManId;
  else if (kind === 'wire') agents.wire = id as WireId;
  else if (kind === 'attorney') agents.attorney = id as AttorneyId;
  else if (kind === 'manager') agents.manager = id as ManagerId;
  else agents.detective = id as DetectiveId;
  news.push({ kind: 'personal', text: `You take ${agentName(state, a).replace(/^A /, 'a ').replace(/^The /, 'the ')} into your pay, at ${coin(agentSalary(state, a))} a month.` });
}

/** What your agents cost you each month. */
export function agentsCost(state: RailGameState): number {
  let n = 0;
  if (state.agents?.press) n += agentSalary(state, PRESS_MEN[state.agents.press]);
  if (state.agents?.detective) n += agentSalary(state, DETECTIVES[state.agents.detective]);
  if (state.agents?.wire) n += agentSalary(state, WIRES[state.agents.wire]);
  if (state.agents?.attorney) n += agentSalary(state, ATTORNEYS[state.agents.attorney]);
  if (state.agents?.manager) n += agentSalary(state, MANAGERS[state.agents.manager]);
  return n;
}

/** The men in your pay, most costly first: the order their wages are paid in, so the cash goes to the men who matter most. */
export function payOrder(state: RailGameState): AgentKind[] {
  const kinds = (['press', 'detective', 'wire', 'attorney', 'manager'] as AgentKind[]).filter((k) => state.agents?.[k]);
  const pay = (k: AgentKind) => { const spec = agentSpec(k, state.agents![k]!); return spec ? agentSalary(state, spec) : 0; };
  return kinds.sort((x, y) => pay(y) - pay(x));
}

/** The month's wages, most costly man first. A man who goes unpaid leaves. Mutates the state. */
export function agentsMonth(state: RailGameState, news: RailNews[]): void {
  const a = state.agents;
  if (!a) return;
  for (const kind of payOrder(state)) {
    const id = a[kind]!;
    const spec = agentSpec(kind, id);
    if (!spec) {
      delete a[kind];
      continue;
    }
    const pay = agentSalary(state, spec);
    if (state.cash >= pay) {
      state.cash -= pay;
      noteIncome(state, `agent:${kind}:${id}`, -pay);
    } else {
      delete a[kind];
      news.push({ kind: 'personal', from: kind, reporterPortrait:agentRosterPortrait(state,kind,id), text: `${agentName(state, spec)} goes unpaid this month, and leaves your service.` });
    }
  }
}

/** Your newspaper man's terms against the usual: how often his stories are traced, and what they cost. */
export function pressTerms(state: Pick<RailGameState, 'agents'>): { exposure: number; cost: number } | null {
  const id = state.agents?.press;
  return id && PRESS_MEN[id] ? { exposure: PRESS_MEN[id].exposure, cost: PRESS_MEN[id].cost } : null;
}

/** How much less often schemes come out while your detective sweeps your offices. */
export const SWEEP_LEGAL = 0.7;

/** Against the usual odds that a scheme of yours is revealed. */
export function detectiveLegal(state: Pick<RailGameState, 'agents'> & Partial<Pick<RailGameState, 'agentJobs'>>): number {
  const id = state.agents?.detective;
  if (!id || !DETECTIVES[id]) return 1;
  return DETECTIVES[id].legal * (state.agentJobs?.some((j) => j.job === 'sweep') ? SWEEP_LEGAL : 1);
}

/** Added to your chance of winning a suit. */
export function detectiveSuits(state: Pick<RailGameState, 'agents'>): number {
  const id = state.agents?.detective;
  return id && DETECTIVES[id] ? DETECTIVES[id].suits : 0;
}

/** Your attorney, if you keep one. */
export function attorneyOf(state: Pick<RailGameState, 'agents'>): AttorneySpec | undefined {
  const id = state.agents?.attorney;
  return id ? ATTORNEYS[id] : undefined;
}

/** The man who goes through your books, if you keep one. */
export function managerOf(state: Pick<RailGameState, 'agents'>): ManagerSpec | undefined {
  const id = state.agents?.manager;
  return id ? MANAGERS[id] : undefined;
}

/** Added to your chance of winning a suit brought against you. */
export function attorneyDefence(state: Pick<RailGameState, 'agents'>): number {
  return attorneyOf(state)?.defence ?? 0;
}
