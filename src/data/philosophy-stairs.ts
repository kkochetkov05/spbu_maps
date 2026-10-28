import type { StairLink } from '../domain/building-routing.ts';

// Четыре пары по углам — прямое указание автора; доступность и реальные двери ещё не обследованы.
export const stairLinks: readonly StairLink[] = [
  ['nw', 'верхняя левая лестница'], ['ne', 'верхняя правая лестница'],
  ['sw', 'нижняя левая лестница'], ['se', 'нижняя правая лестница'],
].map(([corner, label]) => ({
  id: `stairs-2-3-${corner}`, label,
  from: { floorId: 'floor-2', stairId: `phil-f2-stairs-${corner}` },
  to: { floorId: 'floor-3', stairId: `phil-f3-stairs-${corner}` },
  // Условный одинаковый вес перехода, не метры и не время подъёма.
  cost: 30, enabled: true,
}));


// Первый этаж разнесён на листе; соответствие углов — рабочее допущение для схемы переходов.
export const firstFloorStairLinks: readonly StairLink[] = ['nw', 'ne', 'sw', 'se'].map((corner, i) => ({
  id: `stairs-1-2-${corner}`, label: stairLinks[i].label,
  from: { floorId: 'floor-1', stairId: `phil-f1-stairs-${corner}` },
  to: { floorId: 'floor-2', stairId: `phil-f2-stairs-${corner}` }, cost: 30, enabled: true,
}));
export const buildingStairLinks = [...firstFloorStairLinks, ...stairLinks];
