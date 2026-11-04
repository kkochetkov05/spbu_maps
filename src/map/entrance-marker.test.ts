import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildings } from '../data/buildings.ts';
import { isEntrance, roomCenter, roomNumberSize } from '../domain/map.ts';
import { fitImage, mapPointOffset, viewportToMap } from './viewport.ts';

test('экранный маркер следует точке входа при сдвиге/масштабе независимо от размера значка', () => {
  for (const map of buildings.flatMap(b=>b.maps)) for(const entrance of map.places.filter(isEntrance)) {
    for(const viewport of [{width:390,height:650},{width:760,height:280}]) {
      const image=fitImage(map.floor.viewBox,viewport), point=roomCenter(entrance);
      const offset=mapPointOffset(point,image,map.floor.viewBox);
      for(const transform of [{x:0,y:0,scale:1},{x:170,y:-90,scale:2},{x:-300,y:200,scale:5}]) {
        // Те же translateX/Y передаются Animated; width/height области нажатия остаются 48 dp.
        const center={x:viewport.width/2+transform.x+transform.scale*offset.x,
          y:viewport.height/2+transform.y+transform.scale*offset.y};
        const recovered=viewportToMap(center,transform,image,viewport,map.floor.viewBox);
        assert.ok(Math.abs(recovered.x-point.x)<1e-8);
        assert.ok(Math.abs(recovered.y-point.y)<1e-8);
      }
    }
  }
});

test('номер социологии при общем виде сопоставим с философией и ограничен размером комнаты', () => {
  const philosophy=buildings[0].maps[1], sociology=buildings[1].maps[0];
  const viewport={width:390,height:650};
  const philRoom=philosophy.rooms.find(r=>r.number==='68')!;
  const socRoom=sociology.rooms.find(r=>r.number==='108')!;
  const philSize=roomNumberSize(philRoom,philosophy.numberLabelSize)*fitImage(philosophy.floor.viewBox,viewport).width/philosophy.floor.viewBox.width;
  const socSize=roomNumberSize(socRoom,sociology.numberLabelSize)*fitImage(sociology.floor.viewBox,viewport).width/sociology.floor.viewBox.width;
  assert.ok(socSize>=philSize*.9 && socSize<=philSize*1.4);
  for(const map of buildings[1].maps) for(const room of map.rooms) {
    assert.ok(roomNumberSize(room,map.numberLabelSize)>=roomNumberSize(room));
  }
  assert.ok(buildings[0].maps.every(map=>map.numberLabelSize===undefined));
});
