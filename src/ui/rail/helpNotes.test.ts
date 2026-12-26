import { describe, expect, it } from 'vitest';
import { HELP, noteIn, NOTES_OF, type HelpTopic } from './help';
import { JAPANESE_HELP } from './helpJapan';

describe('the notes behind the question marks', () => {
  it('tell a country its own history and leave out another\'s', () => {
    for (const topic of NOTES_OF.jp) expect(noteIn(topic, 'jp', JAPANESE_HELP).history, topic).toBeTruthy();
    expect(noteIn('syndicates', 'de', {}).history).toBe(HELP.syndicates.history);
    expect(noteIn('syndicates', 'jp', JAPANESE_HELP).history).toBeUndefined();
    expect(noteIn('schemes', 'jp', JAPANESE_HELP).history).toBeUndefined();
    expect(noteIn('schemes', 'us', {}).history).toBe(HELP.schemes.history);
    expect(noteIn('shares', 'jp', JAPANESE_HELP).history).toBe(JAPANESE_HELP.shares!.history);
  });

  it('are written in the game\'s own style', () => {
    for (const topic of ['earthquake', 'buses', 'bankPanic', 'familyHouse', 'warControls', 'warOrders', 'airRaids'] satisfies HelpTopic[]) {
      const n = noteIn(topic, 'jp', JAPANESE_HELP);
      expect([n.title, n.game, n.history, ...(n.points ?? [])].join(' '), topic).not.toMatch(/[:;—]/);
    }
  });
});
