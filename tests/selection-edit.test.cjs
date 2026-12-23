'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,event,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{DrawingSelection}=require('../src/selection'),R=require('../src/raster-edit');

function setup(){
 const s=session(CanvasSession.prototype,{}),calls=[],box={left:0,top:0,right:100,bottom:100};
 s.tool='rectangle';s.point=e=>[e.clientX,e.clientY];s.finishStroke=()=>{};s.scheduleRender=()=>{};s.engine={overrides:null};s.record={data:{revision:1,layers:[],selectedLayers:[]}};
 const x=Object.create(DrawingSelection.prototype);Object.assign(x,{s,make:()=>new El('canvas'),matrix:R.identity(),parts:[{id:'a'}],regions:[{op:'add',points:R.corners(box)}],box,dirty:false,revision:1,valid:()=>true});
 x.confirm=keep=>{calls.push(['확정',keep]);x.dirty=false;};x.preview=()=>{x.dirty=true;};
 const down=(clientX,clientY,extra={})=>x.down(event('pointerdown',{clientX,clientY,...extra}));
 return {s,x,calls,down};
}
for(const [name,change]of [['옮긴',x=>{x.matrix=R.translation(10,0);x.preview();}],['반전한',x=>x.flip(-1,1)],['돌린',x=>x.rotate()],['늘린',x=>{x.matrix=[2,0,0,2,0,0];x.preview();}]])
 test(name+' 뒤 빈 곳을 누르면 확정되고 그대로 새 선택을 시작한다',()=>{
  const {x,calls,down}=setup();change(x);down(500,500);
  assert.deepEqual(calls,[['확정',false]]);assert.equal(x.regions,null);assert.equal(x.box,null);assert.equal(x.drag.kind,'select');assert.deepEqual(x.drag.start,[500,500]);
 });
test('바꾼 것이 없으면 빈 곳을 눌러도 선택만 풀린다',()=>{
 const {x,calls,down}=setup();down(500,500);assert.deepEqual(calls,[]);assert.equal(x.regions,null);
});
test('선택 안쪽을 누르면 확정하지 않고 이어서 옮긴다',()=>{
 const {x,calls,down}=setup();x.dirty=true;down(50,50);assert.deepEqual(calls,[]);assert.equal(x.drag.kind,'move');
});
test('Shift·Alt 선택은 전처럼 확정한 뒤 선택을 유지한다',()=>{
 for(const [extra,op]of [[{shiftKey:true},'add'],[{altKey:true},'subtract']]){const {x,calls,down}=setup();x.dirty=true;down(500,500,extra);assert.deepEqual(calls,[['확정',true]]);assert.equal(x.drag.op,op);assert.equal(x.drag.prior.length,1);}
});
