'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,key,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{Figures}=require('../src/figures'),{BrushUI}=require('../src/brush-ui'),{ShapePie}=require('../src/shape-pie');
const {upgrade}=require('../src/brush'),Workspaces=require('../src/workspaces'),Shapes=require('../src/shape-tools');

class Dom extends El{
 constructor(...args){super(...args);this.style.setProperty=(k,v)=>{this.style[k]=v;};}
 get isConnected(){return true;}
 get parentNode(){return this.parent;}
 get childNodes(){return this.children;}
 append(...items){for(const item of items){this.children.push(item);item.parent=this;}}
 replaceChildren(...items){for(const c of this.children)c.parent=null;this.children=[];this.append(...items);}
 remove(){const all=this.parent?.children,at=all?.indexOf(this)??-1;if(at>=0)all.splice(at,1);this.parent=null;}
 contains(el){return el===this||this.descendants().includes(el);}
 closest(q){for(let e=this;e;e=e.parent)if(q.split(',').includes(e.tag))return e;return null;}
 querySelectorAll(q){const tags=q.split(',');return this.descendants().filter(e=>tags.includes(e.tag));}
 querySelector(q){return this.querySelectorAll(q)[0]||null;}
 dispatchEvent(){}
 select(){}
 getContext(){return {fillRect(){},putImageData(){},createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})};}
}
const labelled=(root,label)=>root.descendants().find(e=>e.getAttribute('aria-label')===label||e.tag==='button'&&e.textContent===label);
const press=b=>b.onclick({stopPropagation(){}});
const input=(el,value)=>{el.value=String(value);el.oninput();};

function setup(){
 const q=upgrade({});Workspaces.upgradeWorkspaces(q);Shapes.ensure(q);
 const s=session(CanvasSession.prototype,q),confirmed=[],previews=[];s.tool='shape';
 s.host=new Dom();s.host.getBoundingClientRect=()=>({left:0,top:0,right:1200,bottom:900,width:1200,height:900});
 s.doc=new Dom();s.doc.body=new Dom();s.doc.removeEventListener=()=>{};s.doc.createElementNS=(ns,tag)=>new Dom(tag);
 Object.assign(s.win,{removeEventListener(){},CustomEvent:class{}});
 s.element=(tag,cls,parent,text)=>new Dom(tag,cls,parent,text);
 s.button=(parent,icon,label,action)=>{const b=new Dom('button','cdt-icon',parent);b.setAttribute('aria-label',label);b.onclick=action;return b;};
 for(const name of ['layerToggle','panel','layers','colorButton'])s[name]=new Dom();s.editButtons={shape:new Dom()};s.selection={};
 s.quickTools={panel:new Dom(),close(){}};s.workspaceUI={applyLayout(){}};s.colorUI={sync(){}};s.paintPreview=(c,p)=>previews.push(p);s.selectTool=tool=>{s.tool=tool;};
 const fig=s.figures=Object.assign(Object.create(Figures.prototype),{s,panel:new Dom(),preview(){fig.shown=JSON.parse(JSON.stringify(fig.pending));},confirm(){confirmed.push(fig.pending);fig.pending=null;},panelRender(){}});
 s.pointGeometry=()=>({rect:{left:0,top:0},scale:1});
 s.brushUI=new BrushUI(s);s.brushUI.refresh=()=>{};
 return {s,q,fig,confirmed,previews,open:tab=>{s.openShapeDetails({x:300,y:300},tab);return s.shapeDetailPie;}};
}
const pending=q=>({...JSON.parse(JSON.stringify(q.shapeStyle)),points:[[0,0],[9,9]],matrix:[1,0,0,1,0,0]});

test('선 모양은 도형 메뉴에서 안쪽 메뉴로 열리고 돌아가는 버튼으로 도형 메뉴에 간다',()=>{
 const {s}=setup(),pie=s.shapePie=new ShapePie(s);pie.open();press(pie.wedges.find(b=>b.dataset.entryId==='material'));
 assert.equal(pie.root,null);assert.ok(s.shapeDetailPie.root);assert.deepEqual(s.shapeDetailPie.buttons.map(b=>b.getAttribute('aria-label')),['굵기','불투명도','끝 모양','농도','간격','질감','색','스타일'].map(n=>n+' 설정'));
 press(labelled(s.shapeDetailPie.root,'도형 파이 메뉴로 돌아가기'));assert.equal(s.shapeDetailPie.root,null);assert.ok(pie.root);
});
test('Markdown에서는 메뉴가 뜬 뒤 배치를 다시 맞춰 패널의 닫기 버튼이 남지 않는다',()=>{
 const {s,open}=setup();let shown=null;s.applyMdLayout=()=>{shown=!!s.shapeDetailPie?.root;};open('tip');assert.equal(shown,true);
});
test('도형 키는 선 모양 메뉴를 닫지만 HEX를 적는 중에는 닫지 않는다',()=>{
 const {s,open}=setup(),pie=open('color');const hex=labelled(pie.root,'도형 색 HEX');
 assert.equal(pie.key(key('KeyA','a',{target:hex})),false);assert.ok(pie.root);
 s.toggleShapePie();assert.equal(pie.root,null);assert.equal(s.shapePie?.root??null,null);
});
test('끝 모양과 질감의 모든 값을 메뉴에서 바꾸고 확정 전 도형에 바로 보인다',()=>{
 const {q,fig,confirmed,previews,open}=setup();fig.pending=pending(q);const pie=open('tip'),st=()=>q.shapeStyle;assert.ok(pie.root);
 for(const [tab,label,value,field,want]of [['tip','경도',40,'hardness',.4],['tip','두께 / 원형도',30,'roundness',.3],['tip','각도',45,'angle',45],['tip','끝 모양 배율',150,'tipScale',1.5],['density','브러시 농도',60,'density',.6],['spacing','브러시 끝 간격',25,'spacing',.25],['texture','종이 재질 농도',20,'textureDensity',.2],['texture','재질 확대율',200,'textureScale',2],['texture','재질 회전각',90,'textureAngle',90],['width','선 굵기',33,'width',33],['opacity','불투명도',50,'opacity',.5]]){
  pie.show(tab);const el=labelled(pie.body,label);assert.ok(el,label);input(el,value);assert.equal(st()[field],want,label);assert.equal(fig.shown[field],want,label+' 미리보기');
 }
 assert.equal(previews.at(-1).size,33);assert.deepEqual(confirmed,[],'도형은 확정하지 않는다');
});
test('확정 전 도형이 가운데 있으면 메뉴는 옆으로 비켜 열린다',()=>{
 const left=(points)=>{const {s,q,fig,open}=setup();if(points)fig.pending={...pending(q),points};return parseFloat(open('tip').disk.style.cssText.match(/left:([^p]+)px/)[1]);};
 assert.equal(left(null),600);assert.equal(left([[10,10],[60,60]]),600);assert.ok(left([[560,300],[640,400]])<500);assert.ok(left([[200,300],[620,400]])>600);
});
test('소재는 창을 띄우지 않고 메뉴 안에서 고르고, Esc는 목록만 닫는다',()=>{
 const {q,fig,open}=setup();fig.pending=pending(q);const pie=open('texture'),paper=q.library.find(a=>a.kind==='texture');
 press(labelled(pie.body,'종이 재질 소재 선택'));assert.equal(pie.title.textContent,'종이 재질 소재');
 pie.key(key('Escape','Escape',{target:pie.root}));assert.ok(pie.root);assert.match(pie.title.textContent,/^질감/);
 press(labelled(pie.body,'종이 재질 소재 선택'));press(labelled(pie.body,'선택'));
 assert.equal(q.shapeStyle.textureAsset.id,paper.id);assert.equal(fig.shown.texture,true);assert.match(pie.title.textContent,/^질감/);assert.equal(pie.pages.length,0);
});
test('색을 고르면 투명색을 끄고 도형 색과 확정 전 도형을 함께 바꾼다',()=>{
 const {s,q,fig,open}=setup();q.paletteColors=['#112233'];q.transparentColor=true;fig.pending={...pending(q),transparentColor:true};s.updateCursor=()=>{};const pie=open('color');
 press(labelled(pie.body,'팔레트 #112233'));assert.equal(q.shapeStyle.color,'#112233');assert.equal(q.transparentColor,false);assert.equal(fig.shown.color,'#112233');assert.equal(fig.shown.transparentColor,false);
 const hex=labelled(pie.body,'도형 색 HEX');hex.value='아무거나';hex.onchange();assert.equal(hex.value,'#112233');
});
test('스타일을 메뉴 안에서 저장하고 적용하고 지운다',()=>{
 const {q,fig,confirmed,open}=setup();q.shapeStyle.width=12;const pie=open('style');
 press(labelled(pie.body,'＋ 현재 스타일 저장'));labelled(pie.body,'스타일 프리셋').value='굵은 선';press(labelled(pie.body,'저장'));assert.equal(q.stylePresets.at(-1).name,'굵은 선');
 q.shapeStyle.width=3;fig.pending=pending(q);press(labelled(pie.body,'굵은 선'));assert.equal(q.shapeStyle.width,12);assert.equal(fig.shown.width,12);assert.deepEqual(confirmed,[]);
 input(labelled((pie.show('width'),pie.body),'선 굵기'),20);assert.equal(q.shapeStyle.width,20);assert.equal(q.stylePresets.at(-1).style.width,12,'저장한 스타일은 그대로다');
 pie.show('style');press(labelled(pie.body,'굵은 선 삭제'));assert.equal(q.stylePresets.length,1);press(labelled(pie.body,'확인'));assert.equal(q.stylePresets.length,0);
});
test('도형 메뉴는 확정 전 도형이 있어도 열려 굵기를 바로 보이고, 색은 선 모양 메뉴에서 고른다',()=>{
 const {s,q,fig,confirmed}=setup();fig.pending=pending(q);const pie=new ShapePie(s);pie.open();assert.ok(pie.root);
 pie.highlight('width');input(pie.hub.querySelector('input'),44);assert.equal(fig.shown.width,44);
 pie.goto('color');assert.equal(s.shapeDetailPie.tab,'color');assert.deepEqual(confirmed,[]);
});
test('브러시 상세 설정도 소재를 창 없이 메뉴 안에서 고르고, 이름을 적는 중에는 단축키로 닫히지 않는다',()=>{
 const {s,q}=setup();s.tool='brush';s.brushUI.render=()=>{};s.detailPie=new (require('../src/brush-detail-pie').BrushDetailPie)(s);const pie=s.detailPie,preset=s.brushUI.p;pie.tab='texture';pie.open();
 press(labelled(pie.body,'종이 재질 소재 선택'));assert.equal(pie.title.textContent,'종이 재질 소재');assert.equal(s.brushUI.modals.size,0);
 press(pie.body.descendants().find(e=>/^소재 이름 변경/.test(e.getAttribute('aria-label')||'')));const name=labelled(pie.body,'소재 이름');
 assert.equal(pie.key(key('KeyQ','Q',{shiftKey:true,target:name})),false);assert.ok(pie.root);
 pie.key(key('Escape','Escape',{target:name}));assert.equal(pie.title.textContent,'종이 재질 소재');
 press(labelled(pie.body,'선택'));assert.equal(preset.textureAsset.id,q.library.find(a=>a.kind==='texture').id);assert.equal(preset.texture,true);assert.match(pie.title.textContent,/^질감/);
 pie.key(key('KeyQ','Q',{shiftKey:true,target:pie.root}));assert.equal(pie.root,null);
});
