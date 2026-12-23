'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {El,key,session,notices}=require('./session-stub.cjs');
const {CanvasSession}=require('../src/main'),{MarkdownSession}=require('../markdown/md-session'),actions=require('../src/ui-actions');
const {upgrade}=require('../src/brush'),Workspaces=require('../src/workspaces'),{makeLayer}=require('../src/layers');
const {wedgePath}=require('../src/wedge-pie'),{BrushPie,chosenFields}=require('../src/brush-pie'),{ShapePie}=require('../src/shape-pie'),{LayerPie,neighbor}=require('../src/layer-pie');
const Favorites=require('../src/pie-favorites'),PieSettings=require('../src/pie-settings'),Guide=require('../src/first-guide'),Shapes=require('../src/shape-tools');

// 파이 메뉴가 쓰는 DOM 기능만 더한 대역이다.
class Dom extends El{
 constructor(...args){super(...args);this.style.setProperty=(k,v)=>{this.style[k]=v;};this.isConnected=true;}
 append(...items){for(const item of items){this.children.push(item);item.parent=this;}}
 remove(){const all=this.parent?.children,at=all?.indexOf(this)??-1;if(at>=0)all.splice(at,1);}
 contains(el){return el===this||this.descendants().includes(el);}
 closest(){for(let e=this;e;e=e.parent)if(e.tag==='button')return e;return null;}
 querySelectorAll(q){const field=q.match(/^\[data-field="(.+)"\]$/)?.[1];return this.descendants().filter(e=>field?e.dataset.field===field:e.tag===q);}
 querySelector(q){return this.querySelectorAll(q)[0]||null;}
 dispatchEvent(){}
 getContext(){return {fillRect(){}};}
}
const texts=root=>root.descendants().map(e=>e.textContent).filter(Boolean);
const button=(root,label)=>root.descendants().find(e=>e.tag==='button'&&(e.textContent===label||e.getAttribute('aria-label')===label));
const press=b=>b.onclick({stopPropagation(){}});
const wedges=pie=>pie.wedges.map(b=>b.dataset.entryId);

function setup(prototype=CanvasSession.prototype){
 const q=upgrade({});Workspaces.upgradeWorkspaces(q);Shapes.ensure(q);
 const s=session(prototype,q),calls=[];
 s.host=new Dom();s.host.getBoundingClientRect=()=>({left:0,top:0,right:1200,bottom:900,width:1200,height:900});
 s.doc=new Dom();s.doc.body=new Dom();s.doc.removeEventListener=()=>{};s.doc.createElementNS=(ns,tag)=>new Dom(tag);
 Object.assign(s.win,{removeEventListener(){},requestAnimationFrame:fn=>{fn();return 1;},CustomEvent:class{}});
 s.element=(tag,cls,parent,text)=>new Dom(tag,cls,parent,text);
 s.button=(parent,icon,label,action)=>{const b=new Dom('button','cdt-icon',parent);b.setAttribute('aria-label',label);b.icon=icon;b.onclick=action;b.click=action;return b;};
 for(const name of ['brushButton','eraserButton','layerToggle','panel','layers'])s[name]=new Dom();s.editButtons={shape:new Dom()};
 s.figures={panel:new Dom(),deferSave(){},syncPending(){},panelRender(){},confirm(){}};s.selection={};s.workspaceUI={applyLayout:()=>calls.push('배치 복구')};s.colorUI={toggle:()=>calls.push('색상')};
 s.brushUI={choose:p=>{q[p.tool==='eraser'?'selectedEraser':'selectedBrush']=p.id;s.tool=p.tool;},refresh(){}};
 s.quickTools={panel:new Dom(),close(){},choose:id=>s.brushUI.choose(q.presets.find(p=>'preset:'+p.id===id))};
 s.paintPreview=(c,p)=>calls.push('획:'+p.id);s.deferSettingsSave=()=>calls.push('저장 예약');s.commitSettingsSave=()=>{};
 s.toggleBrushDetails=()=>calls.push('상세');s.openToolPanel=tool=>calls.push('목록:'+tool);s.openLayerPanel=()=>calls.push('목록:layers');s.selectTool=tool=>{s.tool=tool;};s.undoDrawing=redo=>calls.push(redo?'다시':'취소');
 return {s,q,calls,brushes:tool=>q.presets.filter(p=>p.tool===tool)};
}
const more=(q,count)=>{const base=q.presets.find(p=>p.tool==='brush');for(let i=0;i<count;i++)q.presets.push({...base,id:'more-'+i,name:'추가 '+i});};

test('부채꼴은 항목 수대로 원을 나누고 바깥 268, 안쪽 134를 쓴다',()=>{
 const path=wedgePath(0,8);assert.match(path,/^M\d/);assert.match(path,/A268 268 0 0 1/);assert.match(path,/A134 134 0 0 0/);assert.equal(new Set([0,1,2,3,4].map(i=>wedgePath(i,5))).size,5);
 assert.match(wedgePath(0,1),/A268 268 0 1 1/);
});
test('지우개 메뉴의 칸 수는 지우개 수와 같다',()=>{
 const {s,brushes}=setup(),pie=new BrushPie(s,'eraser');pie.open();
 assert.equal(pie.wedges.length,brushes('eraser').length);assert.deepEqual(wedges(pie),brushes('eraser').map(p=>p.id));
});
test('브러시가 8개를 넘으면 별을 켠 8개만 나오고 처음에는 앞 8개다',()=>{
 const {s,q,brushes}=setup();more(q,10);const all=brushes('brush').map(p=>p.id),pie=new BrushPie(s,'brush');pie.open();
 assert.deepEqual(wedges(pie),all.slice(0,8));pie.close();
 const ninth=q.presets.find(p=>p.id===all[8]),first=q.presets.find(p=>p.id===all[0]);notices.length=0;
 assert.equal(Favorites.toggle(q,ninth),false);assert.match(notices[0],/8개까지/);
 assert.equal(Favorites.toggle(q,first),true);assert.equal(Favorites.toggle(q,ninth),true);pie.open();assert.deepEqual(wedges(pie),all.slice(1,9));
});
test('마지막 별은 끌 수 없고, 별을 켠 브러시가 모두 지워지면 앞 8개로 돌아간다',()=>{
 const {q,brushes}=setup();more(q,10);const last=brushes('brush').at(-1);q.pieFavorites={brush:[last.id]};notices.length=0;
 assert.equal(Favorites.toggle(q,last),false);assert.equal(notices.length,1);
 q.presets=q.presets.filter(p=>p!==last);assert.deepEqual(Favorites.ids(q,'brush'),brushes('brush').slice(0,8).map(p=>p.id));
});
test('가운데는 비어 있다가 +로 3개까지 넣고, 지우개와 함께 쓴다',()=>{
 const {s,q}=setup(),pie=new BrushPie(s,'brush');q.sharedQuick=['size'];pie.open();assert.equal(pie.hub.querySelectorAll('input').length,0);
 press(button(pie.hub,'가운데에 설정 추가'));for(const name of ['크기','농도','보정'])press(button(pie.hub,'+ '+name));
 assert.deepEqual(q.pieFields,['size','density','stabilization']);assert.equal(button(pie.hub,'+ 경도').disabled,true);assert.deepEqual(q.sharedQuick,['size']);
 press(button(pie.hub,'✓ 농도'));press(button(pie.hub,'완료'));assert.deepEqual(q.pieFields,['size','stabilization']);assert.equal(pie.hub.querySelectorAll('input').length,2);pie.close();
 const eraser=new BrushPie(s,'eraser');eraser.open();assert.equal(eraser.hub.querySelectorAll('input').length,2);
});
test('저장된 설정 종류가 망가져 있어도 아는 이름만 3개까지 쓴다',()=>{
 assert.deepEqual(chosenFields({pieFields:'size'}),[]);assert.deepEqual(chosenFields({pieFields:['size','size','없음','density','opacity','spacing']}),['size','density','opacity']);
});
test('막대로 조절하면 그 브러시 값만 바뀌고 선택된 브러시가 되며 메뉴는 열려 있다',()=>{
 const {s,q,calls,brushes}=setup(),[one,two]=brushes('brush'),before=one.density;q.pieFields=['density'];s.tool='eraser';
 const pie=new BrushPie(s,'brush');pie.open();pie.highlight(two.id);assert.ok(texts(pie.hub).includes(two.name));assert.equal(q.selectedBrush,one.id);
 const range=pie.hub.querySelector('input');range.value='40';calls.length=0;range.oninput();
 assert.equal(two.density,.4);assert.equal(one.density,before);assert.equal(q.selectedBrush,two.id);assert.equal(s.tool,'brush');assert.ok(pie.root);assert.ok(calls.includes('저장 예약'));assert.ok(calls.includes('획:'+two.id));
});
test('칸을 누르면 고르고 닫히며, 방향키와 Enter로도 고른다',()=>{
 const {s,q,brushes}=setup(),all=brushes('brush'),pie=new BrushPie(s,'brush');pie.open();press(pie.wedges[1]);assert.equal(q.selectedBrush,all[1].id);assert.equal(pie.root,null);
 pie.open();pie.key(key('ArrowRight','ArrowRight'));pie.key(key('Enter','Enter'));assert.equal(q.selectedBrush,all[2].id);assert.equal(pie.root,null);
 pie.open();pie.key(key('Escape','Escape'));assert.equal(pie.root,null);assert.equal(q.selectedBrush,all[2].id);
 pie.open();pie.key(key('KeyB','b'));assert.equal(pie.root,null);
});
test('막대에 초점이 있으면 방향키를 막대에 맡긴다',()=>{
 const {s,q}=setup();q.pieFields=['size'];const pie=new BrushPie(s,'brush');pie.open();const range=pie.hub.querySelector('input'),focused=pie.focused;
 assert.equal(pie.key(key('ArrowRight','ArrowRight',{target:range})),false);assert.equal(pie.focused,focused);
});
test('상세 설정은 가운데에 보이는 브러시를 고른 뒤 연다',()=>{
 const {s,q,calls,brushes}=setup(),two=brushes('brush')[1],pie=new BrushPie(s,'brush');pie.open();pie.highlight(two.id);press(button(pie.hub,'상세 설정'));
 assert.equal(q.selectedBrush,two.id);assert.equal(pie.root,null);assert.equal(calls.at(-1),'상세');
});
test('아래 막대는 다른 메뉴, 실행 취소, 전체 목록으로 이어진다',()=>{
 const {s,calls}=setup(),pie=new BrushPie(s,'brush');pie.open();
 assert.deepEqual(pie.foot.querySelectorAll('button').map(b=>b.getAttribute('aria-label')),['지우개','선택 영역','색상','도형','실행 취소','다시 실행','브러시 전체 목록','파이 메뉴 닫기']);
 press(button(pie.foot,'실행 취소'));assert.ok(calls.includes('취소'));assert.ok(pie.root);press(button(pie.foot,'브러시 전체 목록'));assert.equal(pie.root,null);assert.equal(calls.at(-1),'목록:brush');
 pie.open();press(button(pie.foot,'색상'));assert.equal(pie.root,null);assert.equal(calls.at(-1),'색상');
});
test('메뉴가 떠 있는 동안 패널을 숨기고 닫으면 배치를 되돌린다',()=>{
 const {s,calls}=setup(),pie=new BrushPie(s,'brush');pie.toggle();assert.equal(s.panel.hidden,true);assert.equal(s.layers.hidden,true);calls.length=0;pie.toggle();assert.equal(pie.root,null);assert.ok(calls.includes('배치 복구'));
});
test('도형 메뉴: 도형은 고르고 닫히고, 굵기와 불투명도는 가운데에서 바꾸고, 선 모양은 안쪽 메뉴를, 아래 막대는 패널을 연다',()=>{
 const {s,q,calls}=setup(),pie=new ShapePie(s);pie.open();assert.deepEqual(wedges(pie),['line','rectangle','ellipse','arrow-angle','arrow-curve','width','opacity','material']);
 press(pie.wedges[5]);assert.ok(pie.root);let range=pie.hub.querySelector('input');range.value='21';range.oninput();assert.equal(q.shapeStyle.width,21);assert.equal(s.tool,'shape');
 press(pie.wedges[6]);range=pie.hub.querySelector('input');range.value='35';range.oninput();assert.equal(q.shapeStyle.opacity,.35);assert.ok(pie.root);
 s.openShapeDetails=()=>calls.push('선 모양');press(pie.wedges[7]);assert.equal(pie.root,null);assert.equal(calls.at(-1),'선 모양');
 pie.open();press(button(pie.foot,'도형 전체 설정'));assert.equal(pie.root,null);assert.equal(calls.at(-1),'목록:shape');
 pie.open();press(pie.wedges[2]);assert.equal(q.selectedShape,'ellipse');assert.equal(pie.root,null);
});
function layers(s){
 const make=(name,extra={})=>({...makeLayer(name),...extra}),top=make('위'),group=make('그룹',{type:'group'}),inner=make('안',{parent:group.id}),bottom=make('아래',{locked:true}),data={layers:[top,group,inner,bottom],selectedLayers:[top.id]},ran=[];
 s.record={data};s.engine={thumbnail(){},composite(){},leaf(){}};s.anchors={linked:()=>false,toggle:()=>ran.push('link')};
 s.layerUI={solo:[],get current(){return data.layers.find(l=>l.id===data.selectedLayers[0]);},select:id=>{data.selectedLayers=[id];},add:type=>ran.push('add:'+type)};
 for(const id of ['locked','alphaLock','visible','solo'])s.uiActions.set('action:layer:'+id,{run:()=>ran.push(id)});
 return {data,ran,inner,bottom};
}
test('레이어 메뉴: 위아래는 그룹을 건너 옮기며 열려 있고, 나머지는 기존 기능을 부르고 닫힌다',()=>{
 const {s}=setup(),{data,ran,inner,bottom}=layers(s),pie=new LayerPie(s);assert.equal(neighbor(data,-1),null);
 pie.open();const at=id=>pie.wedges[wedges(pie).indexOf(id)];assert.equal(pie.wedges.length,8);assert.equal(at('up').disabled,true);
 press(at('down'));assert.deepEqual(data.selectedLayers,[inner.id]);assert.ok(pie.root);press(at('down'));assert.deepEqual(data.selectedLayers,[bottom.id]);
 assert.equal(at('down').disabled,true);assert.equal(at('locked').getAttribute('aria-pressed'),'true');assert.equal(at('hidden').getAttribute('aria-pressed'),'false');
 for(const id of ['locked','alphaLock','hidden','solo','link','add']){press(at(id));assert.equal(pie.root,null);pie.open();}
 assert.deepEqual(ran,['locked','alphaLock','visible','solo','link','add:layer']);
 press(button(pie.foot,'레이어 전체 목록'));assert.equal(pie.root,null);
});
test('Markdown 레이어 메뉴에는 카드 연결이 없다',()=>{
 const {s}=setup(MarkdownSession.prototype);layers(s);s.cm={};s.applyMdLayout=()=>{};const pie=new LayerPie(s);pie.open();assert.equal(pie.wedges.length,7);assert.equal(wedges(pie).includes('link'),false);
});
test('Markdown은 메뉴가 열린 다음 배치를 다시 해 패널 닫기 버튼도 숨긴다',()=>{
 const {s}=setup(MarkdownSession.prototype);let open=null;const pie=new BrushPie(s,'brush');s.applyMdLayout=()=>{open=!!pie.root;};pie.open();assert.equal(open,true);
});
test('저장된 기본 크기 430만 한 번 540으로 바꾸고 직접 정한 크기는 둔다',()=>{
 for(const [saved,want]of [[430,540],[undefined,540],[360,360],[700,700]]){const q=saved?{pieSize:saved}:{};assert.equal(PieSettings.upgrade(q),true);assert.equal(q.pieSize,want);}
 const q={pieSize:430,pieSizeVersion:1};assert.equal(PieSettings.upgrade(q),false);assert.equal(q.pieSize,430);
});
test('창이 작으면 아래 막대까지 들어가게 메뉴가 줄어든다',()=>{
 const {s}=setup();s.host.getBoundingClientRect=()=>({left:0,top:0,right:400,bottom:500,width:400,height:500});
 assert.equal(PieSettings.fit(s),345);assert.equal(PieSettings.fit(s,80),368);
});
test('첫 안내는 새 사용자에게 한 번만 나오고, 누르면 사라진다',()=>{
 const {s,q}=setup();s.toolbar=new Dom();Guide.show(s);assert.equal(s.firstGuide,undefined);
 Guide.start(q);assert.equal(q.contextCollapsed,true);assert.equal(q.layersCollapsed,true);Guide.show(s);
 assert.equal(s.firstGuide.textContent,'바로 그려 보세요. 브러시를 바꾸려면 이 버튼이나 B 키를 누르세요.');assert.equal('firstGuide' in q,false);
 for(const fn of s.doc.handlers.pointerdown)fn({});assert.equal(s.firstGuide,null);Guide.show(s);assert.equal(s.firstGuide,null);
});
test('작업환경을 가져오면 켜 둔 별도 새 브러시 번호를 따라간다',()=>{
 const {q}=setup();more(q,9);q.pieFavorites={brush:['more-2','more-5'],eraser:[]};const state=JSON.parse(JSON.stringify(q));
 const {workspaces}=Workspaces.importWorkspaces({format:'canvas-drawing-workspace',version:1,workspace:{name:'시험',state}}),next=workspaces[0].state;
 assert.deepEqual(next.pieFavorites.brush.map(id=>next.presets.find(p=>p.id===id)?.name),['추가 2','추가 5']);
});
test('도형과 레이어 메뉴는 값 막대에 초점이 있어도 연 키로 닫힌다',()=>{
 const {s,q}=setup(),pie=new ShapePie(s);pie.open();pie.highlight('width');const range=pie.hub.querySelector('input');range.type='range';
 assert.equal(pie.key(key('KeyA','ㅁ',{target:range})),true);assert.equal(pie.root,null);
 q.shortcuts.shape='F6';pie.open();pie.key(key('KeyA','a',{target:pie.root}));assert.ok(pie.root);pie.key(key('F6','F6',{target:pie.root}));assert.equal(pie.root,null);
});
test('도형과 레이어 버튼 설명은 파이 메뉴와 현재 키를 알린다',()=>{
 const {s}=setup();Object.assign(s,{colorButton:new Dom()});s.colorUI.hints=()=>{};s.quickTools.button=new Dom();actions.labels(s);
 assert.match(s.editButtons.shape.title,/^도형 도구 · .*파이 메뉴/);assert.match(s.layerToggle.title,/^레이어 · .*파이 메뉴/);
});
