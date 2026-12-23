'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,fire,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{MarkdownSession}=require('../markdown/md-session'),{floating}=require('../src/panel-layout');
const {importWorkspaces}=require('../src/workspaces');

function setup(settings={layerWidth:300}){
 const s=session(CanvasSession.prototype,settings);
 s.size={width:1200,height:800};
 s.host.getBoundingClientRect=()=>({left:0,top:0,right:s.size.width,bottom:s.size.height,...s.size});
 s.layers=new El('aside');s.layers.hidden=true;
 s.workspaceUI={applyLayout:()=>{s.layers.hidden=!!settings.layersCollapsed;s.positionLayers();}};
 floating(s,s.layers,'layers');
 s.edges=s.host.children.filter(el=>el.dataset.side);
 s.open=(x,y)=>{s.layerPointer={x,y};s.toggleLayerPanel();};
 s.move=(dx,dy)=>drag(s,s.layers,{closest:v=>v.includes('.cdt-panel-heading')?{}:null},dx,dy);
 s.place=()=>{const r=s.layers.getBoundingClientRect();return [r.left,r.top,r.width,r.height];};
 return s;
}
function drag(s,el,target,dx,dy){
 fire(el,'pointerdown',{target,clientX:500,clientY:300});
 if(dx||dy)fire(el,'pointermove',{target,clientX:500+dx,clientY:300+dy});
 const end={target,clientX:500+dx,clientY:300+dy};fire(s.win,'pointerup',end);fire(el,'pointerup',end);
}

test('레이어 패널은 옮긴 자리를 도구 변경과 다시 열기 뒤에도 지킨다',()=>{
 const s=setup();s.open(400,200);assert.deepEqual(s.place().slice(0,2),[414,200]);
 s.move(200,100);s.positionLayers();assert.deepEqual(s.place(),[614,300,300,400]);
 s.toggleLayerPanel();s.open(50,50);assert.deepEqual(s.place(),[614,300,300,400]);
});
test('레이어 패널은 바꾼 크기를 지킨다',()=>{
 const s=setup();s.open(400,200);
 const corner=s.edges.find(el=>el.dataset.side==='se');drag(s,corner,corner,120,-100);
 s.positionLayers();assert.deepEqual(s.place(),[414,200,420,300]);
});
test('CSS 크기 손잡이로 바꾼 크기도 지킨다',()=>{
 const s=setup();s.open(400,200);const target={closest:()=>null};
 fire(s.layers,'pointerdown',{target});Object.assign(s.layers.style,{width:'380px',height:'260px'});fire(s.win,'pointerup',{target});fire(s.layers,'pointerup',{target});
 s.positionLayers();assert.deepEqual(s.place(),[414,200,380,260]);
});
test('패널을 누르기만 하면 다음에도 포인터 근처에 열린다',()=>{
 const s=setup();s.open(400,200);s.move(0,0);
 s.toggleLayerPanel();s.open(100,150);assert.deepEqual(s.place().slice(0,2),[114,150]);
});
test('창이 좁아지면 화면 안에 남고 넓어지면 옮긴 자리로 돌아온다',()=>{
 const s=setup();s.open(400,200);s.move(300,100);
 s.size={width:600,height:500};s.positionLayers();
 const [x,y,w,h]=s.place();assert.ok(x>=0&&x+w<=600&&y>=0&&y+h<=500);
 s.size={width:1200,height:800};s.positionLayers();assert.deepEqual(s.place().slice(0,2),[714,300]);
});
test('작업환경을 가져와도 직접 옮긴 자리 표시가 남는다',()=>{
 const layers={x:10,y:20,width:300,height:400,moved:true,resized:false};
 const state={presets:[{name:'펜',tool:'brush'}],panelPositions:{layers}};
 const result=importWorkspaces({format:'canvas-drawing-workspace',version:1,workspace:{name:'w',state}});
 assert.deepEqual(result.workspaces[0].state.panelPositions.layers,layers);
});
test('Markdown 배치도 옮긴 레이어 패널을 되돌리지 않는다',()=>{
 const settings={panelPositions:{layers:{x:500,y:220,width:340,height:260,moved:true,resized:true}}};
 const s=session(MarkdownSession.prototype,settings);
 s.host.classList.add('mdt-host');Object.assign(s.host,{clientWidth:1200,clientHeight:800});s.host.getBoundingClientRect=()=>({left:0,top:0,width:1200,height:800});
 Object.assign(s,{cm:{},mdPanel:'layers',tools:new El(),toolbar:new El(),toggle:new El(),panel:new El(),layers:new El(),figures:{panel:new El()},workspaceUI:{footer:new El()},colorUI:{},editButtons:{},quickTools:{panel:new El(),button:new El()}});
 s.applyMdLayout();const r=s.layers.getBoundingClientRect();
 assert.equal(s.layers.hidden,false);assert.deepEqual([r.left,r.top,r.width,r.height],[500,220,340,260]);
});
test('버튼으로 연 레이어 패널은 넓은 창과 좁은 창에서 도구막대를 가리지 않는다',()=>{
 for(const width of [1200,420]){
  const s=setup();s.size.width=width;s.toolbar=new El();Object.assign(s.toolbar.style,{left:'12px',top:'12px',width:'42px'});
  const toolbarRight=s.toolbar.getBoundingClientRect().right;
  s.toggleLayerPanel({x:toolbarRight,y:300,besideToolbar:true});
  const [x,,w]=s.place();assert.ok(x>toolbarRight,width+': '+x);assert.ok(x+w<=width);
 }
});
test('Markdown에서 단축키로 열었던 레이어 패널을 버튼으로 다시 열면 기본 자리에 열린다',()=>{
 const s=session(MarkdownSession.prototype,{panelPositions:{}});
 s.host.classList.add('mdt-host');Object.assign(s.host,{clientWidth:1200,clientHeight:800});s.host.getBoundingClientRect=()=>({left:0,top:0,width:1200,height:800});
 Object.assign(s,{cm:{},mdPanel:null,tools:new El(),toolbar:new El(),toggle:new El(),panel:new El(),layers:new El(),figures:{panel:new El()},workspaceUI:{footer:new El(),applyLayout(){}},colorUI:{close(){}},editButtons:{},quickTools:{panel:new El(),button:new El(),close(){}}});
 s.layers.hidden=true;s.layerPointer={x:600,y:300};s.toggleLayerPanel();assert.equal(s.layers.style.left,'614px');
 s.mdPanel='brush';s.applyMdLayout();assert.equal(s.layers.hidden,true);
 s.openMdPanel('layers');assert.equal(s.layers.hidden,false);assert.deepEqual([s.layers.style.left,s.layers.style.top],['58px','58px']);
});
