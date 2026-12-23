'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,fire,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{BrushUI}=require('../src/brush-ui'),{Figures}=require('../src/figures'),{upgrade}=require('../src/brush'),{upgradeWorkspaces}=require('../src/workspaces');

function brush(){
 const q=upgrade({});upgradeWorkspaces(q);
 const s=session(CanvasSession.prototype,q);let refreshed=0;
 s.panel=new El();s.updateCursor=()=>refreshed++;
 const ui=s.brushUI=Object.assign(Object.create(BrushUI.prototype),{s,plugin:s.plugin,modals:new Set(),previews:[],groupsByTool:{}});
 const row=ui.field(new El(),'spacing'),[range,number]=row.descendants().filter(el=>el.tag==='input');
 return {s,ui,range,number,refreshed:()=>refreshed};
}
function drag(input,values){for(const value of values){input.value=String(value);fire(input,'input');}}

test('브러시 막대는 끄는 동안 바로 반영하고 놓을 때 한 번 저장한다',()=>{
 const {s,ui,range,number,refreshed}=brush();
 drag(range,[20,30,40]);assert.equal(s.saves.length,0);assert.equal(ui.p.spacing,.4);assert.equal(number.value,40);assert.equal(refreshed(),3);
 fire(range,'change');assert.equal(s.saves.length,1);assert.equal(s.saves[0].presets.find(p=>p.id===ui.p.id).spacing,.4);
});
test('숫자 입력칸은 입력을 마치면 저장한다',()=>{
 const {s,ui,number}=brush();drag(number,[7,75]);assert.equal(s.saves.length,0);fire(number,'change');
 assert.equal(s.saves.length,1);assert.equal(ui.p.spacing,.75);
});
test('놓기 전에 창을 떠나거나 그리기를 끝내도 값이 한 번 저장된다',()=>{
 for(const leave of ['settle','setMode']){
  const {s,range}=brush();drag(range,[55]);
  try{s[leave](false);}catch(error){assert.ok(s.saves.length,error.message);}
  assert.equal(s.saves.length,1);assert.equal(s.saves[0].presets.find(p=>p.id===range.dataset.preset).spacing,.55);
 }
});
test('놓기 전에 브러시 패널이 다시 그려져도 값이 저장된다',()=>{
 const {s,ui,range}=brush();drag(range,[65]);
 try{ui.render();}catch(error){assert.ok(s.saves.length,error.message);}
 assert.equal(s.saves.length,1);
});
test('도형 막대도 놓을 때 한 번 저장한다',()=>{
 const q=upgrade({});upgradeWorkspaces(q);
 const s=session(CanvasSession.prototype,q),panel=new El();
 const f=s.figures=Object.assign(Object.create(Figures.prototype),{s,panel:new El()});
 f.properties(panel);const range=panel.descendants().find(el=>el.type==='range');
 drag(range,[5,9,12]);assert.equal(s.saves.length,0);assert.equal(q.shapeStyle.width,12);
 fire(range,'change');assert.equal(s.saves.length,1);assert.equal(s.saves[0].shapeTools.find(t=>t.id===q.selectedShape).style.width,12);
});
