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
    const pngs = Object.keys(import.meta.glob('../../assets/events/*.png')).map(path => path.split('/').pop()!.slice(0, -4));
    expect([...pngs].sort()).toEqual([...pilots].sort());
  });
  it('renders every registered event with correct art treatment and proportions', () => {
    expect(Object.keys(POPS)).toHaveLength(35);
    expect(Object.values(POPS).filter(pop => pilots.includes(pop.scene))).toHaveLength(35);
    for (const [id, pop] of Object.entries(POPS)) {
      const markup = renderToStaticMarkup(createElement(PixelScene, { scene: pop.scene, label: pop.title }));
      const painted = pilots.includes(pop.scene);
      expect(markup, id).toContain(painted ? 'class="pixel-scene painted-scene"' : 'class="pixel-scene"');
      expect(markup, id).toContain(painted ? 'width="1152" height="672"' : 'width="96" height="56"');
      expect(markup, id).toContain('alt=');
      expect(markup, id).toContain('src=');
    }
  });
});
