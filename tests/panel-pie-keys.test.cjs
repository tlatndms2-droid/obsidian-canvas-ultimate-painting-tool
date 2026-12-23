'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,key,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{MarkdownSession}=require('../markdown/md-session'),actions=require('../src/ui-actions');
const {upgrade}=require('../src/brush'),{upgradeWorkspaces}=require('../src/workspaces');

function setup(shortcuts={},prototype=CanvasSession.prototype){
 const q=upgrade({});upgradeWorkspaces(q);Object.assign(q.shortcuts,{pie:'Ctrl+Alt+Q',colorPie:'Ctrl+Alt+C',eraserPie:'Ctrl+Alt+E',...shortcuts});
 const s=session(prototype,q),calls=[],log=name=>()=>calls.push(name);
 s.view={file:'f'};s.file='f';s.isActive=()=>true;s.toolShift={down:()=>false};s.selection={};
 for(const name of ['toggle','brushButton','eraserButton','paperButton','colorButton','layers','colorPopup','panel'])s[name]=new El();
 s.editButtons={shape:new El(),rectangle:new El(),'move-layer':new El()};s.figures={panel:new El()};s.workspaceUI={footer:new El(),applyLayout(){}};
 s.colorUI={toggle:log('색상 파이'),togglePanel:log('색상 패널'),hints(){}};
 s.quickTools={button:new El(),panel:new El(),toggle:log('지정 파이'),togglePanel:log('지정 패널'),entries:()=>[],handleKey:()=>false};
 actions.install(s);
 return {s,calls,press:(...args)=>{s.keyDown(key(...args));return calls.splice(0);}};
}
for(const [name,prototype]of [['Canvas',CanvasSession.prototype],['Markdown',MarkdownSession.prototype]]){
 test(name+': 기본 키에서 패널 키는 패널만, 파이 키는 파이만 연다',()=>{
  const {press}=setup({},prototype);
  assert.deepEqual(press('Digit2','2'),['색상 패널']);assert.deepEqual(press('Digit4','4'),['지정 패널']);
  assert.deepEqual(press('KeyC','c',{ctrlKey:true,altKey:true}),['색상 파이']);assert.deepEqual(press('KeyQ','q',{ctrlKey:true,altKey:true}),['지정 파이']);
 });
 test(name+': 글자가 아닌 키로 바꿔도 같은 구분을 지킨다',()=>{
  const {press}=setup({color:'F6',quick:'Shift+F7',colorPie:'F8',pie:'F9'},prototype);
  assert.deepEqual(press('F6','F6'),['색상 패널']);assert.deepEqual(press('F7','F7',{shiftKey:true}),['지정 패널']);
  assert.deepEqual(press('F8','F8'),['색상 파이']);assert.deepEqual(press('F9','F9'),['지정 파이']);
 });
}
