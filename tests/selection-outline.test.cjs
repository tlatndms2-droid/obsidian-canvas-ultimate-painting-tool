'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {El,session}=require('./session-stub.cjs');
const {outline}=require('../src/selection-outline'),{CanvasSession}=require('../src/main'),{DrawingSelection}=require('../src/selection'),R=require('../src/raster-edit');
const box=(l,t,r,b,op='add')=>({op,points:[[l,t],[r,t],[r,b],[l,b]]});
const corners=path=>new Set(path.map(String)).size;

test('겹쳐 더한 선택은 합쳐진 바깥선 하나만 남긴다',()=>{
 const paths=outline([box(0,0,10,10),box(5,5,15,15)]);assert.equal(paths.length,1);assert.equal(corners(paths[0]),8);
 assert.ok(!paths[0].some(([x,y])=>x===5&&y===5||x===10&&y===10),'겹친 안쪽 모서리는 없어야 한다');
});
test('안쪽을 빼면 구멍의 선도 남고, 전부 빼면 선이 없다',()=>{
 assert.equal(outline([box(0,0,10,10),box(3,3,6,6,'subtract')]).length,2);assert.deepEqual(outline([box(0,0,10,10),box(-1,-1,11,11,'subtract')]),[]);
});
test('맞닿은 상자의 경계와 똑같은 상자를 두 번 더한 선은 겹쳐 보이지 않는다',()=>{
 const joined=outline([box(0,0,10,10),box(10,0,20,10)]);assert.equal(joined.length,1);assert.ok(!joined[0].some((p,i)=>p[0]===10&&joined[0][i+1]?.[0]===10));
 assert.equal(outline([box(0,0,10,10),box(0,0,10,10)]).length,1);
});
test('더하고 뺀 무작위 모양에서 선 안쪽이 실제 선택과 같다',()=>{
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const wind=(pts,x,y)=>pts.reduce((w,a,i)=>{const b=pts[(i+1)%pts.length];if((a[1]<=y)===(b[1]<=y))return w;const side=(b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]);return b[1]>a[1]?w+(side>0):w-(side<0);},0);
 for(let n=0;n<120;n++){
  const regions=Array.from({length:1+Math.floor(rnd()*4)},(_,k)=>({op:k&&rnd()<.4?'subtract':'add',points:Array.from({length:3+Math.floor(rnd()*9)},()=>[Math.round(rnd()*20)*10,Math.round(rnd()*200)])})),paths=outline(regions);
  for(const p of paths)assert.equal(String(p[0]),String(p.at(-1)),'선이 끊기지 않아야 한다');
  for(let i=0;i<40;i++){const x=rnd()*200+.013,y=rnd()*200+.017,inside=regions.reduce((v,r)=>wind(r.points,x,y)?r.op!=='subtract':v,false);assert.equal(paths.reduce((w,p)=>w+wind(p.slice(0,-1),x,y),0)!==0,inside);}
 }
});
function setup(){
 const s=session(CanvasSession.prototype,{});s.drawing=true;s.doc.createElementNS=(_,tag)=>new El(tag);s.tool='rectangle';s.finishStroke=()=>{};s.scheduleRender=()=>{};
 const rect={left:0,top:0,width:1000,height:1000};s.canvas={canvasEl:{offsetWidth:1000,getBoundingClientRect:()=>rect}};s.host.getBoundingClientRect=()=>rect;s.record={data:{revision:1,layers:[],selectedLayers:[]}};
 const x=Object.create(DrawingSelection.prototype);Object.assign(x,{s,matrix:R.identity(),parts:[],svg:new El('svg'),bar:new El(),caption:new El()});
 x.guides=x.shape('g');x.ants=['cdt-ants-back','cdt-ants'].map(name=>x.shape('path',{class:name,d:''}));x.handles=x.shape('g');
 x.regions=[box(100,100,200,200)];x.edge=outline(x.regions);x.box={left:100,top:100,right:200,bottom:200};return {s,x};
}
test('점선은 선택을 마친 뒤와 다른 도구에서도 보이고 옮기면 같은 요소가 따라간다',()=>{
 const {s,x}=setup();s.tool='brush';x.render();const [back,front]=x.ants,first=front.getAttribute('d');
 assert.match(first,/^M100\.0 100\.0L200\.0 100\.0/);assert.equal(back.getAttribute('d'),first);
 x.matrix=R.translation(30,0);x.render();assert.equal(x.ants[1],front);assert.match(front.getAttribute('d'),/^M130\.0 100\.0/);
 s.drawing=false;x.render();assert.equal(front.getAttribute('d'),'');
});
test('선택하는 동안에도 끌고 있는 모양에 점선을 그린다',()=>{
 const {x}=setup();x.regions=null;x.box=null;x.polygon=[[0,0],[50,0],[50,50]];x.drag={kind:'select'};x.render();assert.equal(x.ants[1].getAttribute('d'),'M0.0 0.0L50.0 0.0L50.0 50.0Z');
});
test('움직임 줄이기를 켜면 점선이 멈춘다',()=>{
 const css=fs.readFileSync(require.resolve('../styles.css'),'utf8');assert.match(css,/\.cdt-ants\{[^}]*animation:cdt-ants/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.cdt-ants\{animation:none/);
});
