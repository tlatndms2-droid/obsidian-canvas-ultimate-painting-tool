'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,session,icons}=require('./session-stub.cjs');
const {CanvasVisibility}=require('../src/canvas-visibility'),{MdVisibility}=require('../markdown/md-visibility');
test('Canvas와 Markdown 숨기기 버튼은 등록한 선 아이콘을 상태에 맞게 쓴다',()=>{
 const run=(View,setup,hide)=>{const s=session({},{});s.drawing=false;setup(s);const b=new View(s),shown=[b.button.icon];hide(s);b.apply();return [...shown,b.button.icon,b.button.title];};
 assert.ok(icons.has('cdt-ink')&&icons.has('cdt-ink-off'));
 for(const svg of icons.values()){assert.match(svg,/stroke="currentColor"/);assert.match(svg,/fill="none"/);}
 assert.deepEqual(run(CanvasVisibility,s=>{s.record={data:{id:'a'}};s.host.querySelector=()=>new El();},s=>{s.plugin.settings.hiddenCanvasDrawings={a:true};}),['cdt-ink','cdt-ink-off','드로잉 표시']);
 assert.deepEqual(run(MdVisibility,s=>{s.file={path:'n'};s.mdUi=new El();s.owner={data:{notes:{n:{}}}};},s=>{s.owner.data.notes.n.inkHidden=true;}),['cdt-ink','cdt-ink-off','MD 필기 표시']);
});
