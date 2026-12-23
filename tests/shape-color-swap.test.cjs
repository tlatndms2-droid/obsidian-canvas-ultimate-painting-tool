'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {key,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),actions=require('../src/ui-actions');
for(const tool of ['shape','brush'])test(tool+' 도구에서 색 전환을 누를 때마다 메인색과 보조색이 번갈아 선택된다',()=>{
 const q={shortcuts:{swap:'Z'},presets:[],mainColor:'#111111',secondaryColor:'#222222',activeColor:'main',color:'#111111',shapeStyle:{color:'#333333'},shapeColors:{mainColor:'#333333',secondaryColor:'#444444',activeColor:'main'}};
 const s=session(CanvasSession.prototype,q);Object.assign(s,{tool,figures:{},colorUI:{sync(){}},refreshControls(){}});
 const seen=[];for(let i=0;i<4;i++){assert.equal(actions.handle(s,key('KeyZ','z')),true);seen.push(s.colorSettings().activeColor);}
 assert.deepEqual(seen,['secondary','main','secondary','main']);
});
