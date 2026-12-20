import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PixelScene, type SceneId } from './PixelScenes';
import { POPS } from './EventPopup';

const pilots: SceneId[] = ['charter', 'opened', 'strike', 'fortune', 'birth'];
const webps = Object.keys(import.meta.glob('../../assets/events/*.webp')).map(path => path.split('/').pop()!.slice(0, -5));

describe('G1 painted event pictures', () => {
  it('contains exactly the five pilot images', () => {
    expect([...webps].sort()).toEqual([...pilots].sort());
  });
  it('renders every registered event with correct art treatment and proportions', () => {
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
