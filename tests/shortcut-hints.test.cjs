'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),actions=require('../src/ui-actions');

function setup(shortcuts){
 const s=session(CanvasSession.prototype,{shortcuts,presets:[]});
 Object.assign(s,{brushButton:new El(),eraserButton:new El()});
 return s;
}
test('브러시와 지우개 버튼 설명은 현재 키가 파이 메뉴를 연다고 알린다',()=>{
 const shortcuts={brush:'B',eraser:'E'},s=setup(shortcuts);
 actions.labels(s);assert.equal(s.brushButton.title,'브러시 도구 · B: 파이 메뉴');assert.equal(s.eraserButton.title,'지우개 도구 · E: 파이 메뉴');
 shortcuts.brush='F2';shortcuts.eraser='';actions.labels(s);
 assert.equal(s.brushButton.title,'브러시 도구 · F2: 파이 메뉴');assert.equal(s.eraserButton.title,'지우개 도구 · 파이 메뉴: 지정 안 함');
 assert.equal(s.brushButton.getAttribute('aria-label'),s.brushButton.title);
});
