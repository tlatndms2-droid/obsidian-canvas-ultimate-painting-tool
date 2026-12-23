'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,key,session}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{MarkdownSession}=require('../markdown/md-session');
const {upgrade}=require('../src/brush'),Workspaces=require('../src/workspaces'),Shapes=require('../src/shape-tools');
const {PieMenu}=require('../src/pie-menu'),{QuickTools}=require('../src/quick-tools'),{wedgePath}=require('../src/wedge-pie');

class Dom extends El{
 constructor(...args){super(...args);this.style.setProperty=(k,v)=>{this.style[k]=v;};this.isConnected=true;}
 append(...items){for(const item of items){this.children.push(item);item.parent=this;}}
 remove(){const all=this.parent?.children,at=all?.indexOf(this)??-1;if(at>=0)all.splice(at,1);}
 contains(el){return el===this||this.descendants().includes(el);}
 closest(){for(let e=this;e;e=e.parent)if(e.tag==='button')return e;return null;}
 dispatchEvent(){}
 getContext(){return {fillRect(){}};}
}
const texts=root=>root.descendants().map(e=>e.textContent).filter(Boolean);
const buttons=root=>root.descendants().filter(e=>e.tag==='button');
const button=(root,label)=>buttons(root).find(e=>e.textContent===label||e.getAttribute('aria-label')===label);
const press=b=>b.onclick({stopPropagation(){}});
const ids=pie=>pie.wedges.map(b=>b.dataset.entryId);

function setup(count,prototype=CanvasSession.prototype){
 const q=upgrade({});Workspaces.upgradeWorkspaces(q);Shapes.ensure(q);q.shortcuts.pie='Ctrl+Alt+Q';
 const s=session(prototype,q),calls=[];
 s.host=new Dom();s.host.getBoundingClientRect=()=>({left:0,top:0,right:1200,bottom:900,width:1200,height:900});
 s.doc=new Dom();s.doc.body=new Dom();s.doc.removeEventListener=()=>{};s.doc.createElementNS=(ns,tag)=>new Dom(tag);
 Object.assign(s.win,{removeEventListener(){},CustomEvent:class{}});
 s.element=(tag,cls,parent,text)=>new Dom(tag,cls,parent,text);
 s.button=(parent,icon,label,action)=>{const b=new Dom('button','cdt-icon',parent);b.setAttribute('aria-label',label);b.icon=icon;b.onclick=action;b.click=action;return b;};
 for(const name of ['panel','layers'])s[name]=new Dom();
 s.figures={panel:new Dom()};s.selection={};s.workspaceUI={applyLayout(){}};s.colorUI={toggle:()=>calls.push('색상')};
 s.brushUI={choose:p=>{q[p.tool==='eraser'?'selectedEraser':'selectedBrush']=p.id;s.tool=p.tool;}};
 const quick=Object.create(QuickTools.prototype);Object.assign(quick,{s,panel:new Dom(),button:new Dom(),close(){},render(){},togglePanel:()=>calls.push('관리'),context:id=>calls.push('우클릭:'+id)});s.quickTools=quick;
 s.paintPreview=()=>{};s.commitSettingsSave=()=>{};s.selectTool=tool=>{s.tool=tool;calls.push('도구:'+tool);};
 s.toggleBrushDetails=()=>calls.push('상세');s.openToolPanel=tool=>calls.push('목록:'+tool);s.toggleEraserPie=()=>calls.push('지우개 메뉴');s.toggleShapePie=()=>calls.push('도형 메뉴');
 const base=q.presets.find(p=>p.tool==='brush');for(let i=0;i<20;i++)q.presets.push({...base,id:'many-'+i,name:'시험 '+i,size:10+i});
 q.quickTools=Array.from({length:count},(_,i)=>'preset:many-'+i);
 return {s,q,quick,calls,pie:new PieMenu(quick)};
}
const page=pie=>texts(pie.hub).find(t=>/^\d+ \/ \d+$/.test(t));

test('칸이 하나면 바깥과 안쪽 원을 각각 한 바퀴 그려 이음매가 없다',()=>{
 const path=wedgePath(0,1);assert.equal((path.match(/M/g)||[]).length,2);assert.equal((path.match(/A268/g)||[]).length,2);assert.equal((path.match(/A134/g)||[]).length,2);assert.equal(path.includes('L'),false);
});
test('등록한 순서대로 넣고 1·2·8개는 한 쪽에 모두 나온다',()=>{
 for(const count of [1,2,8]){const {q,pie}=setup(count);q.quickTools.reverse();pie.open();assert.deepEqual(ids(pie),q.quickTools);assert.equal(page(pie),undefined);}
});
test('9개를 넘으면 버튼과 PageUp·PageDown으로 넘기고 빠지는 도구가 없다',()=>{
 const {q,pie}=setup(17),seen=[];pie.open();assert.equal(page(pie),'1 / 3');seen.push(...ids(pie));
 press(button(pie.hub,'다음 도구 페이지'));assert.equal(page(pie),'2 / 3');seen.push(...ids(pie));
 pie.key(key('PageDown','PageDown'));assert.equal(page(pie),'3 / 3');assert.equal(pie.wedges.length,1);seen.push(...ids(pie));assert.deepEqual(seen,q.quickTools);
 pie.key(key('PageDown','PageDown'));assert.equal(page(pie),'1 / 3');pie.key(key('PageUp','PageUp'));assert.equal(page(pie),'3 / 3');
 pie.key(key('Enter','Enter'));assert.equal(q.selectedBrush,'many-16');assert.equal(pie.root,null);
});
test('등록한 도구가 없으면 가짜 칸 없이 안내와 등록하러 가는 버튼만 나온다',()=>{
 const {pie,calls}=setup(0);pie.open();assert.equal(pie.wedges.length,0);assert.ok(texts(pie.hub).includes('등록한 도구가 없습니다'));
 for(const code of ['ArrowRight','Enter','PageDown'])pie.key(key(code,code));assert.ok(pie.root);
 press(button(pie.hub,'도구 등록하기'));assert.equal(pie.root,null);assert.equal(calls.at(-1),'목록:brush');
});
test('지워진 도구는 칸을 차지하지 않는다',()=>{
 const {q,pie}=setup(3);q.presets=q.presets.filter(p=>p.id!=='many-1');pie.open();assert.deepEqual(ids(pie),['preset:many-0','preset:many-2']);
});
test('가운데에는 이름과 브러시 크기만 나오고 + 설정은 없다',()=>{
 const {q,pie}=setup(2);q.quickTools.push('shape:ellipse','tool:move-layer');pie.open();pie.highlight('preset:many-1');
 assert.deepEqual(texts(pie.hub),['시험 1','크기 11']);pie.highlight('shape:ellipse');assert.deepEqual(texts(pie.hub),['타원']);pie.highlight('tool:move-layer');assert.deepEqual(texts(pie.hub),['오브젝트']);
 assert.equal(button(pie.hub,'가운데에 설정 추가'),undefined);
});
test('도형과 선택 도구도 고르고 닫히며 우클릭은 기존 메뉴를 연다',()=>{
 const {s,q,calls,pie}=setup(1);s.figures.confirm=()=>{};q.quickTools.push('shape:ellipse','tool:lasso');pie.open();press(pie.wedges[1]);assert.equal(q.selectedShape,'ellipse');assert.equal(pie.root,null);
 pie.open();press(pie.wedges[2]);assert.equal(s.tool,'lasso');pie.open();pie.wedges[1].oncontextmenu({preventDefault(){},stopPropagation(){}});assert.equal(pie.root,null);assert.equal(calls.at(-1),'우클릭:shape:ellipse');
});
test('예전 안쪽 바로가기는 모두 아래 막대에 있다',()=>{
 const {s,calls,pie}=setup(1);pie.open();
 assert.deepEqual(buttons(pie.foot).map(b=>b.getAttribute('aria-label')),['브러시','지우개','사각 선택','올가미 선택','색상','도형','브러시 상세 파이 메뉴','실행 취소','다시 실행','지정 도구 관리','파이 메뉴 닫기']);
 for(const [label,want]of [['지우개','지우개 메뉴'],['사각 선택','도구:rectangle'],['올가미 선택','도구:lasso'],['도형','도형 메뉴'],['브러시 상세 파이 메뉴','상세'],['지정 도구 관리','관리']]){pie.open();press(button(pie.foot,label));assert.equal(pie.root,null);assert.equal(calls.at(-1),want);}
});
test('같은 단축키와 Esc로 닫고, 다시 열면 첫 쪽이다',()=>{
 const {pie}=setup(9);pie.toggle();pie.key(key('PageDown','PageDown'));pie.key(key('KeyQ','q',{ctrlKey:true,altKey:true}));assert.equal(pie.root,null);
 pie.toggle();assert.equal(page(pie),'1 / 2');pie.key(key('Escape','Escape'));assert.equal(pie.root,null);
});
test('Markdown에서도 고르면 닫히고 관리 버튼은 배치를 다시 한다',()=>{
 const {s,q,calls,pie}=setup(2,MarkdownSession.prototype);let laid=0;s.mdPanel='brush';s.applyMdLayout=()=>laid++;pie.open();press(pie.wedges[1]);assert.equal(q.selectedBrush,'many-1');assert.equal(s.mdPanel,null);
 pie.open();laid=0;press(button(pie.foot,'지정 도구 관리'));assert.equal(calls.at(-1),'관리');assert.ok(laid>0);
});
