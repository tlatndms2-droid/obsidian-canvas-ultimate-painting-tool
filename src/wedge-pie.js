'use strict';
const {setIcon}=require('obsidian');
// 치수는 지름 540을 기준으로 하고, 실제 크기는 원판 전체를 확대·축소해 맞춘다.
const DISK=540,CENTER=DISK/2,OUTER=268,INNER=134,CONTENT=203,GAP=.004,FOOT_GAP=14;
function wedgePath(index,count){
 const step=2*Math.PI/count,start=(index-.5)*step,end=(index+.5)*step,inset=GAP*OUTER/INNER,large=step>Math.PI?1:0;
 const at=(radius,angle)=>`${(CENTER+radius*Math.sin(angle)).toFixed(1)} ${(CENTER-radius*Math.cos(angle)).toFixed(1)}`;
 return `M${at(OUTER,start+GAP)}A${OUTER} ${OUTER} 0 ${large} 1 ${at(OUTER,end-GAP)}L${at(INNER,end-inset)}A${INNER} ${INNER} 0 ${large} 0 ${at(INNER,start+inset)}Z`;
}
// 브러시·지우개·도형·레이어 메뉴가 함께 쓰는 부채꼴 틀이다.
// 항목은 {id,name,draw(칸),disabled,on,context}이고, 메뉴마다 items·initial·pick·drawHub를 정한다.
class WedgePie{
 constructor(s,{label,theme,link}){this.s=s;this.label=label;this.theme=theme;this.link=link;this.root=null;}
 toggle(at){if(this.root)this.close();else this.open(at);}
 open(at){const s=this.s;if(!s.ready||s.active||s.figures.pending||s.selection.drag)return;
  require('./pie-theme').closeOthers(s,this);
  this.returnFocus=s.doc.activeElement;s.quickTools.close();if(!s.drawing)s.setMode(true);this.hidePanels();
  this.root=s.element('div','cdt-panel cdt-pie-overlay cdt-wedge-overlay',s.doc.body);this.root.setAttribute('role','dialog');this.root.setAttribute('aria-label',this.label);this.root.tabIndex=-1;
  this.unwatch=require('./pie-theme').watch(s,this.root,this.theme);
  this.root.onpointerdown=e=>{e.stopPropagation();if(e.target===this.root){e.preventDefault();this.close();}};
  this.root.oncontextmenu=e=>{e.preventDefault();if(e.target===this.root)this.close();};
  this.root.onwheel=e=>{e.preventDefault();e.stopPropagation();};
  this.disk=s.element('div','cdt-wedge-disk',this.root);this.foot=s.element('div','cdt-wedge-foot',this.root);this.renderFoot();this.place(at);
  this.toolbarButton()?.setAttribute('aria-expanded','true');
  this.focused=this.initial();this.render();s.applyMdLayout?.();this.root.focus({preventScroll:true});
  this.root.addEventListener('cdt-pie-theme',()=>this.render());
  this.onKey=e=>this.key(e);s.doc.addEventListener('keydown',this.onKey,true);
  this.onResize=()=>this.close();s.win.addEventListener('resize',this.onResize);
 }
 toolbarButton(){return null;}
 place(at){const s=this.s,r=s.host.getBoundingClientRect(),pointer=s.lastPointer;
  const overUi=pointer?.target?.closest?.('.cdt-panel,.cdt-toolbar,.cdt-layers,.cdt-color-popup');
  const want=at||(!overUi&&pointer?{x:pointer.clientX,y:pointer.clientY}:{x:r.left+r.width/2,y:r.top+r.height/2});
  this.foot.style.maxWidth=(r.width-16)+'px';
  const foot=this.foot.getBoundingClientRect(),size=require('./pie-settings').fit(s,FOOT_GAP+foot.height+20),clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
  const x=clamp(want.x,r.left+size/2,r.right-size/2),y=clamp(want.y,r.top+size/2,r.bottom-size/2-FOOT_GAP-foot.height-4);
  this.center={x,y};
  this.disk.style.cssText=`left:${x}px;top:${y}px;--pie-scale:${size/DISK}`;
  this.foot.style.left=clamp(x-foot.width/2,r.left+8,Math.max(r.left+8,r.right-foot.width-8))+'px';this.foot.style.top=(y+size/2+FOOT_GAP)+'px';
 }
 hidePanels(){const s=this.s;for(const el of [s.panel,s.figures.panel,s.layers,s.quickTools.panel])el.hidden=true;}
 // 도구를 고르면 화면 배치가 다시 계산되므로, 메뉴가 떠 있는 동안에는 패널을 다시 숨긴다.
 apply(run){const s=this.s;run();if('mdPanel' in s){s.mdPanel=null;s.applyMdLayout();}if(this.root)this.hidePanels();}
 render(){if(!this.root)return;this.entries=this.items();this.disk.replaceChildren();
  const s=this.s,count=this.entries.length;s.element('div','cdt-wedge-base',this.disk);
  this.wedges=this.entries.map((entry,i)=>{
   const angle=i*2*Math.PI/count,b=s.element('button','cdt-wedge'+(entry.on?' is-on':''),this.disk);b.type='button';b.dataset.entryId=entry.id;b.disabled=!!entry.disabled;b.style.clipPath=`path('${wedgePath(i,count)}')`;
   if(entry.on!==undefined)b.setAttribute('aria-pressed',String(!!entry.on));
   const cell=s.element('span','cdt-wedge-cell',b);cell.style.left=(CENTER+CONTENT*Math.sin(angle)).toFixed(1)+'px';cell.style.top=(CENTER-CONTENT*Math.cos(angle)).toFixed(1)+'px';
   entry.draw(cell);s.element('span','cdt-wedge-name',cell,entry.short||entry.name);
   b.onpointerenter=e=>{if(!e.buttons)this.highlight(entry.id);};b.onfocus=()=>this.highlight(entry.id);
   b.onclick=e=>{e.stopPropagation();this.pick(entry);};
   b.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();if(entry.context)entry.context(e);};
   return b;
  });
  this.hub=s.element('div','cdt-wedge-hub',this.disk);this.showHub();
 }
 entry(){return this.entries.find(e=>e.id===this.focused);}
 highlight(id){if(!this.root||this.focused===id)return;this.focused=id;this.showHub();}
 showHub(){const had=this.hub.contains(this.s.doc.activeElement);
  for(const b of this.wedges)b.classList.toggle('is-active',b.dataset.entryId===this.focused);
  this.hub.replaceChildren();this.drawHub(this.hub,this.entry());
  if(had)this.root.focus({preventScroll:true});
 }
 icon(parent,name){const box=this.s.element('span','cdt-wedge-icon',parent);setIcon(box,name);return box;}
 slider(parent,{label,name,min,max,value,input}){const s=this.s,row=s.element('label','cdt-wedge-row',parent);s.element('span','cdt-wedge-row-name',row,label);
  const range=s.element('input','',row),number=s.element('span','cdt-wedge-row-value',row,String(value));range.type='range';range.min=min;range.max=max;range.step=1;range.value=value;range.setAttribute('aria-label',name||label);
  const fill=()=>range.style.setProperty('--fill',(Number(range.value)-min)/(max-min)*100+'%');fill();
  range.oninput=()=>{input(Number(range.value));number.textContent=range.value;fill();};range.onchange=()=>s.commitSettingsSave();return range;}
 renderFoot(){const s=this.s,foot=this.foot,go=(icon,label,run)=>s.button(foot,icon,label,run),q=s.plugin.settings;
  for(const [kind,icon,label]of [['brush','paintbrush','브러시'],['eraser','eraser','지우개'],['selection',q.selectionMethod==='lasso'?'lasso':'scan','선택 영역'],['color','palette','색상'],['shape','shapes','도형']])if(kind!==this.link)go(icon,label,()=>this.goto(kind)).dataset.pieLink=kind;
  s.element('span','cdt-wedge-foot-line',foot);
  go('undo-2','실행 취소',()=>{s.undoDrawing();this.render();});go('redo-2','다시 실행',()=>{s.undoDrawing(true);this.render();});
  const list=this.list();if(list){const b=go('list',list.label,()=>{this.close();list.open();});b.classList.add('cdt-wedge-list');s.element('span','',b,list.label);}
  go('x','파이 메뉴 닫기',()=>this.close());
 }
 list(){return null;}
 goto(kind){const s=this.s,at=this.center;this.close();
  if(kind==='brush')s.toggleBrushPie(at);else if(kind==='eraser')s.toggleEraserPie(at);else if(kind==='shape')s.toggleShapePie(at);else if(kind==='color')s.colorUI.toggle();
  else this.apply(()=>s.selectTool(s.plugin.settings.selectionMethod||'rectangle'));
 }
 closes(){return false;}
 key(e){if(!this.root)return false;const target=e.target,range=target?.type==='range';
  if(e.code==='Escape'||this.closes(e)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.close();return true;}
  const arrow=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code);
  if(range&&(arrow||['Home','End','PageUp','PageDown'].includes(e.code)))return false;
  if(e.code==='Tab')return true;
  e.preventDefault();e.stopImmediatePropagation();
  // 앱이 키의 기본 동작을 막으므로 가운데와 아래 막대의 버튼은 직접 누른다.
  const button=target?.closest?.('.cdt-wedge-hub button,.cdt-wedge-foot button');
  if(e.code==='Enter'||button&&e.code==='Space'){if(e.repeat)return true;if(button)button.click();else{const entry=this.entry();if(entry&&!entry.disabled)this.pick(entry);}}
  else if(arrow)this.step(e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1);
  return true;
 }
 step(delta){const open=this.entries.filter(e=>!e.disabled);if(!open.length)return;const i=open.findIndex(e=>e.id===this.focused);this.highlight(open[i<0?(delta>0?0:open.length-1):(i+delta+open.length)%open.length].id);}
 close(){if(!this.root)return;const s=this.s;s.commitSettingsSave();this.root.remove();this.root=null;this.unwatch?.();this.toolbarButton()?.setAttribute('aria-expanded','false');
  s.doc.removeEventListener('keydown',this.onKey,true);s.win.removeEventListener('resize',this.onResize);
  s.workspaceUI.applyLayout();
  if(s.drawing&&!s.disposed&&s.host.isConnected)s.host.focus({preventScroll:true});else if(this.returnFocus?.isConnected)this.returnFocus.focus({preventScroll:true});
 }
}
module.exports={WedgePie,wedgePath};
