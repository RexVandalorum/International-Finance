import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PixelScene, type SceneId } from './PixelScenes';
import { POPS } from './EventPopup';

const pilots: SceneId[] = ["charter","opened","strike","fortune","birth","won","lost","election","defected","margin","panic","richest","wedding","mansion","court","warrant","jail","hearing","papers","bribe","fraud","absconded","wreck","mine","pinkertons","shot"];
const webps = Object.keys(import.meta.glob('../../assets/events/*.webp')).map(path => path.split('/').pop()!.slice(0, -5));

describe('G4 painted event pictures', () => {
  it('contains exactly the twenty-six approved and G4 images', () => {
    expect([...webps].sort()).toEqual([...pilots].sort());
    // The old pixel pictures are gone for good.
    expect(Object.keys(import.meta.glob('../../assets/{events,spending}/*.png'))).toEqual([]);
  });
  it('renders every registered event with correct art treatment and proportions', () => {
    expect(Object.keys(POPS)).toHaveLength(58);
    expect(Object.values(POPS).filter(pop => pilots.includes(pop.scene))).toHaveLength(58);
    for (const [id, pop] of Object.entries(POPS)) {
      const markup = renderToStaticMarkup(createElement(PixelScene, { scene: pop.scene, label: pop.title }));
      expect(markup, id).toContain('class="pixel-scene painted-scene"');
      expect(markup, id).toContain('width="1152" height="672"');
      expect(markup, id).toContain('alt=');
      expect(markup, id).toContain('src=');
    }
  });
});
