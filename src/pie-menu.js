'use strict';
const {keyOf}=require('./keyboard-keys');
const {WedgePie}=require('./wedge-pie');
const PAGE=8;
const icons={rectangle:'scan',lasso:'lasso','move-layer':'box-select'};
// 지정 도구 메뉴다. 사용자가 이미 고른 목록이라 별로 줄이지 않고 8개씩 쪽으로 넘긴다.
class PieMenu extends WedgePie{
 constructor(quick){super(quick.s,{label:'지정 도구 파이 메뉴',theme:'tool',link:'quick'});this.quick=quick;this.page=0;}
 toolbarButton(){return this.quick.button;}
 closes(e){const key=keyOf(e);return !!key&&key===this.s.plugin.settings.shortcuts.pie;}
 open(at){this.page=0;super.open(at);}
 registered(){const all=this.quick.entries();return this.s.plugin.settings.quickTools.map(id=>all.find(e=>e.id===id)).filter(Boolean);}
 initial(){const first=this.items();return (first.find(e=>e.id===this.quick.currentId())||first[0])?.id;}
 items(){const all=this.registered();this.pages=Math.max(1,Math.ceil(all.length/PAGE));this.page=Math.min(this.page,this.pages-1);
  return all.slice(this.page*PAGE,(this.page+1)*PAGE).map(tool=>({id:tool.id,name:tool.name.replace(/^(브러시|지우개|도형) · /,''),preset:tool.preset,draw:parent=>this.picture(parent,tool),context:e=>{this.close();this.quick.context(tool.id,e);}}));}
 picture(parent,tool){if(tool.preset)this.stroke(parent,tool.preset);else if(tool.kind)this.shape(parent,tool.kind);else this.icon(parent,icons[tool.tool]);}
 drawHub(hub,entry){const s=this.s;hub.dataset.rows=!entry?'empty':entry.preset?0:'icon';
  if(!entry){this.drawEmpty(hub);return;}
  entry.draw(hub);s.element('strong','cdt-wedge-title',hub,entry.name);
  if(entry.preset)s.element('div','cdt-wedge-note',hub,`크기 ${Math.round(entry.preset.size)}`);
  if(this.pages>1){const row=s.element('div','cdt-wedge-actions cdt-wedge-pages',hub);
   s.button(row,'chevron-left','이전 도구 페이지',()=>this.turn(-1));s.element('span','',row,`${this.page+1} / ${this.pages}`);s.button(row,'chevron-right','다음 도구 페이지',()=>this.turn(1));}
 }
 drawEmpty(hub){const s=this.s;s.element('strong','cdt-wedge-title',hub,'등록한 도구가 없습니다');s.element('div','cdt-wedge-note',hub,'브러시 목록에서 우클릭해 등록');
  const row=s.element('div','cdt-wedge-actions',hub),go=s.element('button','cdt-wedge-pill cdt-wedge-done',row,'도구 등록하기');go.type='button';go.onclick=()=>{this.close();s.openToolPanel('brush');};}
 turn(delta){if(this.pages<2)return;this.page=(this.page+delta+this.pages)%this.pages;this.focused=this.initial();this.render();}
 key(e){if(this.root&&['PageUp','PageDown'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();this.turn(e.code==='PageDown'?1:-1);return true;}return super.key(e);}
 // 예전 메뉴 안쪽에 있던 두 선택 방식과 브러시 상세로 바로 가는 길을 아래 막대에 둔다.
 links(){return super.links().flatMap(link=>link[0]==='selection'?[['rectangle','scan','사각 선택'],['lasso','lasso','올가미 선택']]:[link]).concat([['details','sliders-horizontal','브러시 상세 파이 메뉴']]);}
 goto(kind){if(kind==='details'){this.close();this.s.toggleBrushDetails();}else if(kind==='rectangle'||kind==='lasso')this.choose('tool:'+kind);else super.goto(kind);}
 list(){const s=this.s;return {label:'지정 도구 관리',open:()=>{s.mdPanel=null;this.quick.togglePanel();s.applyMdLayout?.();}};}
 choose(id){this.close();this.apply(()=>{this.quick.choose(id);this.quick.close();});}
 pick(entry){this.choose(entry.id);}
}
module.exports={PieMenu};
