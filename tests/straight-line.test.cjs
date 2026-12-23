'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,event,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{upgrade}=require('../src/brush');

function setup(tool){
 const q=upgrade({}),s=session(CanvasSession.prototype,q),layer={id:'l',type:'layer',visible:true,locked:false},data={id:'d',version:8,revision:1,layers:[layer],selectedLayers:['l'],strokes:[],assets:{}};
 for(const p of q.presets)Object.assign(p,{sizePressure:true,opacityPressure:true,densityPressure:true,mix:false});
 s.tool=tool;s.isActive=()=>true;s.file='f';s.view={file:'f'};s.host.contains=()=>true;s.doc.activeElement=null;s.cursor=new El();
 s.record={data,history:{push(){}}};s.canvas={data:{canvasDrawing:{id:'d'}}};s.figures={};s.anchors=null;s.selection={regions:null};s.colorUI={up:()=>false};s.layerUI={};
 s.acceptCursorInput=()=>true;s.pointGeometry=()=>({rect:{left:0,top:0},scale:1});s.finishFigure=()=>{};s.selection.safe=()=>false;s.figures.up=()=>false;
 Object.assign(s.plugin,{store:{changed(){}},repaint(){},queueSave(){}});
 const pen=(type,clientX,clientY,pressure,extra={})=>event(type,{pointerType:'pen',clientX,clientY,pressure,buttons:1,timeStamp:clientX,...extra});
 return {q,data,
  snapLine(x,y,X,Y,pressure){q.brushSnapEnabled=true;q.brushSnapAngle=45;s.pointerDown(pen('pointerdown',x,y,pressure));s.snapBrush(pen('pointermove',X,Y,pressure));s.finishStroke();return data.strokes.at(-1);},
  line(x,y,pressure,extra){s.pointerDown(pen('pointerdown',x,y,pressure,extra));s.finishStroke();return data.strokes.at(-1);}};
}
for(const tool of ['brush','eraser'])test((tool==='brush'?'브러시':'지우개')+' Shift 직선은 필압이 0에 가까워도 프리셋 값으로 일정하다',()=>{
 const {line}=setup(tool);
 const free=line(10,10,.01);assert.ok(free.points[0].slice(2,5).every(v=>v<1),'자유 획의 필압은 그대로다');
 const first=line(100,10,.01,{shiftKey:true});assert.equal(first.tool,tool);
 assert.deepEqual(first.points.map(p=>p.slice(0,5)),[[10,10,1,1,1],[100,10,1,1,1]]);
 const next=line(100,80,.02,{shiftKey:true});assert.deepEqual(next.points.map(p=>p.slice(0,5)),[[100,10,1,1,1],[100,80,1,1,1]]);
 assert.ok(line(200,200,.01).points[0].slice(2,5).every(v=>v<1),'직선 뒤의 자유 획도 필압을 쓴다');
});
test('각도 맞춤 직선도 필압이 0에 가까워도 프리셋 값으로 일정하다',()=>{
 const {snapLine}=setup('brush'),stroke=snapLine(10,10,110,14,.01);
 assert.deepEqual(stroke.points.map(p=>p.slice(2,5)),[[1,1,1],[1,1,1]]);assert.ok(Math.abs(stroke.points[1][1]-10)<1e-9,'각도는 그대로 맞춘다');
});
