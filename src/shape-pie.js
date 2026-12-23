'use strict';
const Shapes=require('./shape-tools');
const {keyOf}=require('./keyboard-keys');
const {WedgePie}=require('./wedge-pie');
const kinds=['line','rectangle','ellipse','arrow-angle','arrow-curve'];
class ShapePie extends WedgePie{
 constructor(s){super(s,{label:'도형 파이 메뉴',theme:'tool',link:'shape'});}
 get q(){return this.s.plugin.settings;}
 get style(){return require('./shape-material').ensure(this.q.shapeStyle);}
 toolbarButton(){return this.s.editButtons.shape;}
 closes(e){const key=keyOf(e);return !!key&&key===this.q.shortcuts.shape;}
 // 확정 전 도형의 굵기와 선 모양도 바꿀 수 있게 도형이 있어도 연다.
 available(){const s=this.s;return s.ready&&!s.active&&!s.figures.drag&&!s.selection.drag;}
 initial(){Shapes.ensure(this.q);return kinds.includes(this.q.selectedShape)?this.q.selectedShape:kinds.includes(this.q.shapeStyle.kind)?this.q.shapeStyle.kind:kinds[0];}
 items(){const tools=Shapes.ensure(this.q);
  return [...kinds.map(kind=>{const tool=tools.find(t=>t.id===kind);return {id:kind,name:tool?.name||Shapes.names[kind],kind,draw:cell=>this.shape(cell,kind),context:tool&&(e=>{this.close();this.s.quickTools.context('shape:'+kind,e);})};}),
   {id:'width',name:'선 굵기',draw:cell=>this.lines(cell)},{id:'opacity',name:'불투명도',draw:cell=>this.icon(cell,'contrast')},{id:'material',name:'선 모양',draw:cell=>this.icon(cell,'settings')}];}
 lines(parent){const add=this.svg(parent);for(const [y,width]of [[10,2.5],[22,5],[37,8]])add('path',{d:`M8 ${y}H40`,'stroke-width':width});}
 drawHub(hub,entry){const s=this.s,st=this.style;entry.draw(hub);s.element('strong','cdt-wedge-title',hub,entry.name);
  if(entry.id==='width'||entry.id==='opacity'){const width=entry.id==='width',box=s.element('div','cdt-wedge-rows',hub);hub.dataset.rows='shape-value';
   const range=this.slider(box,{label:entry.name,min:width?1:0,max:100,value:width?st.width:Math.round(st.opacity*100),input:value=>{
    if(s.tool!=='shape'){this.apply(()=>s.selectTool('shape'));range.focus({preventScroll:true});}
    const now=this.style;if(width)now.width=value;else now.opacity=value/100;s.figures.syncPending();s.figures.deferSave();}});
   return;}
  hub.dataset.rows='icon';const tool=Shapes.ensure(this.q).find(t=>t.id===entry.kind),value=entry.kind===this.q.selectedShape?st.width:tool?.style.width??st.width;
  s.element('div','cdt-wedge-note',hub,entry.id==='material'?'끝 모양, 질감, 색':`굵기 ${value}`);
 }
 list(){return {label:'도형 전체 설정',open:()=>this.s.openToolPanel('shape')};}
 // 그리던 도형은 다른 도구로 넘어갈 때만 확정하고, 색은 그 도형에 바로 보이게 선 모양 메뉴에서 고른다.
 goto(kind){const s=this.s;if(s.figures.pending){if(kind==='color'){const at=this.center;this.close();s.openShapeDetails(at,'color');return;}s.figures.confirm();}super.goto(kind);}
 pick(entry){const s=this.s;
  if(entry.id==='width'||entry.id==='opacity'){this.highlight(entry.id);this.hub.querySelector('input')?.focus({preventScroll:true});return;}
  const at=this.center;this.close();if(entry.id==='material')s.openShapeDetails(at);else this.apply(()=>Shapes.choose(s,entry.kind));
 }
 // 패널이 숨은 동안 바뀐 굵기와 불투명도를 패널의 막대에도 맞춘다.
 close(){const open=!!this.root;super.close();if(open){this.s.figures.panelRender();this.s.workspaceUI.applyLayout();}}
}
module.exports={ShapePie};
