import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startArtworkLayout } from './start-layout.ts';

test('герб и подпись помещаются в реальной области телефонов и в альбоме, без прокрутки', () => {
  for(const area of [{width:360,height:650},{width:390,height:700},{width:320,height:430},{width:844,height:240}]) {
    const insets={left:0,right:0,bottom:34};
    for(const fontScale of [1,1.5,2]) {
      const layout=startArtworkLayout(area,insets,fontScale);
      assert.ok(layout.logoWidth>0 && layout.logoWidth<=200);
      assert.ok(Math.abs(layout.logoWidth/layout.logoHeight-481/582)<1e-8);
      assert.ok(layout.top>=16);
      assert.ok(layout.top+layout.groupHeight<=area.height-insets.bottom-16+1e-8);
      assert.ok(layout.fontSize*11*.65<=area.width-64+1e-8);
    }
  }
});

test('на Android и iPhone пропорция герба согласована, подпись увеличивается с настройкой шрифта', () => {
  const insets={left:0,right:0,bottom:24};
  const android=startArtworkLayout({width:360,height:650},insets,1);
  const iphone=startArtworkLayout({width:390,height:700},insets,1);
  assert.ok(Math.abs(android.logoWidth/360-iphone.logoWidth/390)<.02);
  assert.ok(startArtworkLayout({width:390,height:700},insets,1.5).fontSize>iphone.fontSize);
  const empty=startArtworkLayout({width:0,height:0},insets,1);
  assert.equal(empty.logoWidth,0);
  assert.equal(empty.fontSize,0);
});
