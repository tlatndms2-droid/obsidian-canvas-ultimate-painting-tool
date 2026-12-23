'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{ColorUI}=require('../src/color-ui'),actions=require('../src/ui-actions'),{allSessions}=require('../src/tool-shortcuts');

function setup(shortcuts){
 const s=session(CanvasSession.prototype,{shortcuts,presets:[]});
 s.main=new El();s.main.dataset.colorSlot='main';s.transparent=new El();
 const box=new El();box.querySelectorAll=()=>[s.main];box.querySelector=()=>s.transparent;
 s.colorUI=Object.assign(Object.create(ColorUI.prototype),{s,box,hint:new El()});
 Object.assign(s,{brushButton:new El(),eraserButton:new El(),colorButton:new El(),quickTools:{button:new El()}});
 return s;
}
test('브러시와 지우개 버튼 설명은 현재 키가 파이 메뉴를 연다고 알린다',()=>{
 const shortcuts={brush:'B',eraser:'E'},s=setup(shortcuts);
 actions.labels(s);assert.equal(s.brushButton.title,'브러시 도구 · B: 파이 메뉴');assert.equal(s.eraserButton.title,'지우개 도구 · E: 파이 메뉴');
 shortcuts.brush='F2';shortcuts.eraser='';actions.labels(s);
 assert.equal(s.brushButton.title,'브러시 도구 · F2: 파이 메뉴');assert.equal(s.eraserButton.title,'지우개 도구 · 파이 메뉴: 지정 안 함');
 assert.equal(s.brushButton.getAttribute('aria-label'),s.brushButton.title);
});
test('도형과 레이어 버튼 설명도 현재 키가 파이 메뉴를 연다고 알린다',()=>{
 const shortcuts={shape:'A',layers:'3'},s=setup(shortcuts);s.editButtons={shape:new El()};s.layerToggle=new El();
 actions.labels(s);assert.equal(s.editButtons.shape.title,'도형 도구 · A: 파이 메뉴');assert.equal(s.layerToggle.title,'레이어 · 3: 파이 메뉴');
 shortcuts.shape='F2';shortcuts.layers='';actions.labels(s);assert.equal(s.editButtons.shape.title,'도형 도구 · F2: 파이 메뉴');assert.equal(s.layerToggle.title,'레이어 · 파이 메뉴: 지정 안 함');
});
test('선택 도구 버튼 설명은 방식과 현재 전환 키를 함께 알린다',()=>{
 const shortcuts={selection:'W'},s=setup(shortcuts),b=new El();s.editButtons={rectangle:b};
 s.panel=new El();s.quickTools.render=()=>{};s.tool='rectangle';s.refreshControls();assert.equal(b.title,'선택 영역 · 사각형 · W: 전환');
 shortcuts.selection='F6';actions.labels(s);assert.equal(b.title,'선택 영역 · 사각형 · F6: 전환');
 shortcuts.selection='';s.tool='lasso';s.refreshControls();assert.equal(b.title,'선택 영역 · 올가미 · 전환: 지정 안 함');
});
test('색상 패널 안내는 바꾼 단축키를 따르고 없는 키는 지정 안 함으로 적는다',()=>{
 const shortcuts={swap:'Z',mix:'X',transparent:'C',color:'2'},s=setup(shortcuts);
 actions.labels(s);assert.match(s.colorUI.hint.textContent,/^Z: 메인 \/ 보조 전환 · X: 혼합 · C: 투명색\n2: 패널 열기 \/ 닫기/);
 assert.equal(s.main.title,'메인색 선택 · Z: 전환');assert.equal(s.transparent.getAttribute('aria-label'),'투명색 (C)');
 Object.assign(shortcuts,{swap:'F3',transparent:'',color:'F4'});actions.labels(s);
 assert.match(s.colorUI.hint.textContent,/^F3: 메인 \/ 보조 전환 · X: 혼합 · 투명색: 지정 안 함\nF4: 패널 열기/);
 assert.equal(s.main.title,'메인색 선택 · F3: 전환');assert.equal(s.transparent.getAttribute('aria-label'),'투명색 (지정 안 함)');
});
test('Canvas에서 바꾼 단축키는 열려 있는 Markdown 안내에도 전달된다',()=>{
 const canvas={},note={},plugin={sessions:new Map([[1,canvas]]),markdown:{sessions:new Map([[2,note]])}};
 assert.deepEqual([...allSessions(plugin)],[canvas,note]);
});
