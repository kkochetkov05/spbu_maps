import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapLabelSize, placeNameSize } from './map.ts';
import { chemistryMaps } from '../data/chemistry-peterhof.ts';
import { decabristovMaps } from '../data/decabristov16.ts';

test('размер текста учитывает смещённый центр и выемку между углами подписи', () => {
  const geometry=[{x:0,y:0},{x:14,y:0},{x:14,y:14},{x:16,y:14},{x:16,y:0},{x:30,y:0},{x:30,y:30},{x:0,y:30}];
  const size=mapLabelSize({geometry,labelPoint:{x:15,y:16}},'123456',6);
  assert.ok(size>0 && size<=2);
  const rectangle=[{x:0,y:0},{x:30,y:0},{x:30,y:20},{x:0,y:20}];
  assert.equal(mapLabelSize({geometry:rectangle,labelPoint:{x:15,y:10}},'1234',6),6);
  assert.ok(mapLabelSize({geometry:rectangle,labelPoint:{x:4,y:10}},'1234',6)<3);
});

test('названия учитывают размер схемы, подписи раздевалок химии идут вдоль помещения', () => {
  const map = decabristovMaps[1];
  const workspace = map.places.find(p => p.name === 'Рабочее пространство')!;
  assert.equal(placeNameSize(workspace), 5.5);
  assert.ok(placeNameSize(workspace, map.numberLabelSize) > 10);
  for (const place of chemistryMaps[0].places.filter(p => p.name.startsWith('Раздевалка'))) {
    assert.equal(place.labelRotation, -90);
    assert.ok(placeNameSize(place, chemistryMaps[0].numberLabelSize) >= 5);
  }
});
