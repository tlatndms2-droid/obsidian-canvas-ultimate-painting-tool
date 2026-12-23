'use strict';
const {setIcon}=require('obsidian');
const {selected,clamp}=require('./brush');
const {keyOf}=require('./keyboard-keys');
const {WedgePie}=require('./wedge-pie');
const Favorites=require('./pie-favorites');
const LIMIT=3;
const names={size:'크기',density:'농도',opacity:'불투명도',hardness:'경도',spacing:'간격',stabilization:'보정'};
// 가운데에 넣을 설정의 종류는 브러시와 지우개가 함께 쓴다. 값은 프리셋마다 따로 있다.
const chosenFields=q=>(Array.isArray(q.pieFields)?q.pieFields:[]).filter((key,i,all)=>key in names&&all.indexOf(key)===i).slice(0,LIMIT);
class BrushPie extends WedgePie{
 constructor(s,tool){super(s,{label:tool==='eraser'?'지우개 파이 메뉴':'브러시 파이 메뉴',theme:tool,link:tool});this.tool=tool;}
 get q(){return this.s.plugin.settings;}
 toolbarButton(){return this.tool==='eraser'?this.s.eraserButton:this.s.brushButton;}
 closes(e){const keys=this.q.shortcuts,key=keyOf(e);return !!key&&(this.tool==='eraser'?[keys.eraser,keys.eraserPie]:[keys.brush]).includes(key);}
 open(at){this.adding=false;super.open(at);}
 initial(){return selected(this.q,this.tool).id;}
 items(){return Favorites.list(this.q,this.tool).map(p=>({id:p.id,name:p.name,short:this.tool==='eraser'?p.name.replace(/ 지우개$/,''):p.name,preset:p,draw:cell=>this.stroke(cell,p),context:e=>{this.close();this.s.quickTools.context('preset:'+p.id,e);}}));}
 // 목록에서 별을 끈 브러시를 쓰는 중이면 칸에는 없어도 가운데에 보인다.
 current(){return this.q.presets.find(p=>p.id===this.focused)||selected(this.q,this.tool);}
 stroke(parent,p){const c=this.s.element('canvas','cdt-wedge-stroke',parent);c.width=440;c.height=280;c.dataset.preset=p.id;this.paint(c,p);return c;}
 paint(c,p){this.s.paintPreview(c,p);const ctx=c.getContext('2d');ctx.globalCompositeOperation='source-in';ctx.fillStyle=this.root?.dataset.pieTheme==='dark'?'#eee9f5':'#22252b';ctx.fillRect(0,0,c.width,c.height);ctx.globalCompositeOperation='source-over';}
 repaint(p){if(this.frame)return;this.frame=this.s.win.requestAnimationFrame(()=>{this.frame=null;if(!this.root)return;for(const c of this.disk.querySelectorAll('canvas'))if(c.dataset.preset===p.id)this.paint(c,p);});}
 entry(){return this.adding?null:super.entry();}
 highlight(id){if(!this.adding)super.highlight(id);}
 drawHub(hub){if(this.adding)this.drawChoices(hub);else this.drawPreset(hub,this.current());}
 drawPreset(hub,p){const s=this.s,rows=chosenFields(this.q);hub.dataset.rows=rows.length;
  this.stroke(hub,p);s.element('strong','cdt-wedge-title',hub,p.name);
  const box=s.element('div','cdt-wedge-rows',hub);for(const key of rows)this.field(box,p,key);
  const actions=s.element('div','cdt-wedge-actions',hub),add=s.element('button','cdt-wedge-pill cdt-wedge-add',actions);add.type='button';add.setAttribute('aria-label','가운데에 설정 추가');setIcon(add,'plus');add.onclick=()=>this.showChoices(true);
  const detail=s.element('button','cdt-wedge-pill',actions,'상세 설정');detail.type='button';detail.onclick=()=>{this.use(p);this.close();s.toggleBrushDetails();};
 }
 field(parent,p,key){const [label,min,max,factor]=require('./brush-ui').fields[key];
  const range=this.slider(parent,{label:names[key],name:label,min,max,value:Math.round(p[key]*factor),input:value=>{
   if(this.s.tool!==this.tool||selected(this.q,this.tool)!==p){this.use(p);range.focus({preventScroll:true});}
   p[key]=clamp(value,min,max)/factor;this.s.deferSettingsSave();this.s.brushUI.refresh();this.repaint(p);}});}
 use(p){this.apply(()=>this.s.brushUI.choose(p));}
 showChoices(on){this.adding=on;this.showHub();}
 drawChoices(hub){const s=this.s,q=this.q,chosen=chosenFields(q);hub.dataset.rows='add';
  s.element('strong','cdt-wedge-title',hub,'넣을 설정');s.element('div','cdt-wedge-note',hub,`${LIMIT}개까지 고를 수 있습니다`);
  const grid=s.element('div','cdt-wedge-choices',hub);
  for(const key of Object.keys(names)){const on=chosen.includes(key),b=s.element('button','cdt-wedge-choice'+(on?' is-on':''),grid,(on?'✓ ':'+ ')+names[key]);b.type='button';b.dataset.field=key;b.setAttribute('aria-pressed',String(on));b.disabled=!on&&chosen.length>=LIMIT;
   b.onclick=()=>{q.pieFields=on?chosen.filter(k=>k!==key):[...chosen,key];s.plugin.saveData(q);this.showHub();this.hub.querySelector(`[data-field="${key}"]`)?.focus();};}
  const actions=s.element('div','cdt-wedge-actions',hub),done=s.element('button','cdt-wedge-pill cdt-wedge-done',actions,'완료');done.type='button';done.onclick=()=>this.showChoices(false);
 }
 list(){return {label:this.tool==='eraser'?'지우개 전체 목록':'브러시 전체 목록',open:()=>this.s.openToolPanel(this.tool)};}
 pick(entry){this.close();const quick=this.s.quickTools;this.apply(()=>{quick.choose('preset:'+entry.id);quick.close();});}
}
module.exports={BrushPie,chosenFields};
