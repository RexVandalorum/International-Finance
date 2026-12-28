import { describe, expect, it } from 'vitest';
import { officeBandWidth, officeCenter, officeNames, type OfficeTown, type OfficeRect } from './officeMapReadability';

const town = (id: string, x: number, y: number, size: number, population = 100, priority = false): OfficeTown =>
  ({ id, name: id, at: [x,y], size, population, priority });
const overlaps = (a: OfficeRect, b: OfficeRect) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

describe('M5B Office plate readability', () => {
  it('keeps the most important visible town first, with a hovered route endpoint taking priority', () => {
    const towns = [town('Minor', 100,100,1), town('Hub',100,100,20), town('Capital',100,100,20,1000)];
    expect(officeNames(towns,400,220,1)[0]?.id).toBe('Capital');
    expect(officeNames([...towns, town('Hovered',100,100,0,10,true)],400,220,1)[0]?.id).toBe('Hovered');
    expect(officeNames(towns,400,220,1)).toHaveLength(1);
  });
  it('does not let names or markers collide or escape the frame', () => {
    const towns = Array.from({length:40},(_,i)=>town('Station '+i, 40+(i%8)*25, 35+Math.floor(i/8)*30,40-i));
    const names = officeNames(towns,300,200,3);
    expect(names.length).toBeGreaterThan(2);
    const boxes = names.flatMap(n=>[n.box, [n.at[0]-5,n.at[1]-5,n.at[0]+5,n.at[1]+5] as OfficeRect]);
    for (const [i,box] of boxes.entries()) {
      expect(box[0]).toBeGreaterThanOrEqual(3); expect(box[1]).toBeGreaterThanOrEqual(3);
      expect(box[2]).toBeLessThanOrEqual(297); expect(box[3]).toBeLessThanOrEqual(197);
      expect(boxes.slice(i+1).every(b=>!overlaps(box,b))).toBe(true);
    }
  });
  it('admits more minor stations at a closer zoom if room allows', () => {
    const towns = Array.from({length:18},(_,i)=>town('T'+i,50+(i%6)*100,40+Math.floor(i/6)*80,18-i));
    expect(officeNames(towns,650,300,3).length).toBeGreaterThan(officeNames(towns,650,300,1).length);
    expect(officeNames([town('Offscreen',-20,-10,999), ...towns],650,300,1).some(t=>t.id==='Offscreen')).toBe(false);
  });
  it('caps the widths on a common linear scale, including the legend', () => {
    for (const [width,height] of [[390,220],[760,420]] as const) {
      const max = officeBandWidth(100,100,width,height);
      expect(max).toBeLessThanOrEqual(13);
      expect(officeBandWidth(50,100,width,height)).toBeCloseTo(max * 0.5);
      expect(officeBandWidth(0,100,width,height)).toBe(0);
      expect(officeBandWidth(0.01,100,width,height)).toBe(1.2);
    }
    expect(officeBandWidth(100,100,390,220)).toBeLessThan(officeBandWidth(100,100,760,420));
  });
  it('clamps the pan center to the full map with exact reset', () => {
    expect(officeCenter([0,1],2)).toEqual([0.25,0.75]);
    expect(officeCenter([0.1,0.9],1)).toEqual([0.5,0.5]);
  });
});
