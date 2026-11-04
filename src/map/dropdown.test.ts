import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropdownLayout } from './dropdown.ts';

test('меню открывается под кнопкой и учитывает безопасную область телефона', () => {
  assert.deepEqual(dropdownLayout({x:16,y:71,height:48},{width:390,height:844},{top:59,bottom:34,left:0,right:0}),
    {width:300,top:127,left:16,maxHeight:667});
});

test('узкий экран, поворот и высокая кнопка не выводят список за безопасные края', () => {
  for (const window of [{width:320,height:568},{width:844,height:390}]) {
    const insets={top:24,bottom:21,left:44,right:44};
    for(const anchor of [{x:window.width-70,y:40,height:48},{x:0,y:window.height-100,height:90}]) {
      const rect=dropdownLayout(anchor,window,insets);
      assert.ok(rect.left>=insets.left+16);
      assert.ok(rect.left+rect.width<=window.width-insets.right-16);
      assert.ok(rect.top>=insets.top+16);
      assert.ok(rect.top+rect.maxHeight<=window.height-insets.bottom-16);
      assert.ok(rect.maxHeight>=48);
    }
  }
});


test('локальная кнопка и меню одного корня разделены отступом независимо от системных панелей', () => {
  for(const top of [0,24,59]) {
    const anchor={x:16,y:top+12,height:48};
    const menu=dropdownLayout(anchor,{width:390,height:800},{top,bottom:24,left:0,right:0});
    assert.equal(menu.top,anchor.y+anchor.height+8);
    assert.ok(menu.top>anchor.y+anchor.height);
  }
});


test('если снизу мало места, список открывается выше кнопки, а не поверх неё', () => {
  const anchor={x:16,y:250,height:48};
  const menu=dropdownLayout(anchor,{width:390,height:330},{top:24,bottom:24,left:0,right:0});
  assert.ok(menu.top+menu.maxHeight<=anchor.y-8);
  assert.ok(menu.maxHeight>=48);
});
