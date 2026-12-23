'use strict';
const Shapes=require('./shape-tools');
const {shapePoints}=require('./figures');
const {WedgePie}=require('./wedge-pie');
const NS='http://www.w3.org/2000/svg';
const kinds=['line','rectangle','ellipse','arrow-angle','arrow-curve'];
const ends={line:[[9,38],[39,10]],rectangle:[[6,12],[42,36]],ellipse:[[5,13],[43,35]],'arrow-angle':[[5,32],[43,26]],'arrow-curve':[[5,34],[43,26]]};
class ShapePie extends WedgePie{
 constructor(s){super(s,{label:'도형 파이 메뉴',theme:'tool',link:'shape'});}
 get q(){return this.s.plugin.settings;}
 get style(){return require('./shape-material').ensure(this.q.shapeStyle);}
 toolbarButton(){return this.s.editButtons.shape;}
 initial(){Shapes.ensure(this.q);return kinds.includes(this.q.selectedShape)?this.q.selectedShape:kinds.includes(this.q.shapeStyle.kind)?this.q.shapeStyle.kind:kinds[0];}
 items(){const tools=Shapes.ensure(this.q);
  return [...kinds.map(kind=>{const tool=tools.find(t=>t.id===kind);return {id:kind,name:tool?.name||Shapes.names[kind],kind,draw:cell=>this.shape(cell,kind),context:tool&&(e=>{this.close();this.s.quickTools.context('shape:'+kind,e);})};}),
   {id:'width',name:'선 굵기',draw:cell=>this.lines(cell)},{id:'opacity',name:'불투명도',draw:cell=>this.icon(cell,'contrast')},{id:'material',name:'선 모양',draw:cell=>this.icon(cell,'settings')}];}
 svg(parent){const box=this.s.element('span','cdt-wedge-icon',parent),svg=this.s.doc.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 48 48');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','3.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');box.append(svg);
  return (tag,attrs)=>{const el=this.s.doc.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);};}
 shape(parent,kind){this.svg(parent)('polyline',{points:shapePoints(kind,...ends[kind]).map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')});}
 lines(parent){const add=this.svg(parent);for(const [y,width]of [[10,2.5],[22,5],[37,8]])add('path',{d:`M8 ${y}H40`,'stroke-width':width});}
 drawHub(hub,entry){const s=this.s,st=this.style;entry.draw(hub);s.element('strong','cdt-wedge-title',hub,entry.name);
  if(entry.id==='width'||entry.id==='opacity'){const width=entry.id==='width',box=s.element('div','cdt-wedge-rows',hub);hub.dataset.rows='shape-value';
   const range=this.slider(box,{label:entry.name,min:width?1:0,max:100,value:width?st.width:Math.round(st.opacity*100),input:value=>{
    if(s.tool!=='shape'){this.apply(()=>s.selectTool('shape'));range.focus({preventScroll:true});}
    const now=this.style;if(width)now.width=value;else now.opacity=value/100;s.figures.deferSave();}});
   return;}
  hub.dataset.rows='icon';const tool=Shapes.ensure(this.q).find(t=>t.id===entry.kind),value=entry.kind===this.q.selectedShape?st.width:tool?.style.width??st.width;
  s.element('div','cdt-wedge-note',hub,entry.id==='material'?'브러시 끝과 질감':`굵기 ${value}`);
 }
 pick(entry){const s=this.s;
  if(entry.id==='width'||entry.id==='opacity'){this.highlight(entry.id);this.hub.querySelector('input')?.focus({preventScroll:true});return;}
  this.close();if(entry.id==='material')s.openToolPanel('shape');else this.apply(()=>Shapes.choose(s,entry.kind));
 }
 // 패널이 숨은 동안 바뀐 굵기와 불투명도를 패널의 막대에도 맞춘다.
 close(){const open=!!this.root;super.close();if(open){this.s.figures.panelRender();this.s.workspaceUI.applyLayout();}}
}
module.exports={ShapePie};
