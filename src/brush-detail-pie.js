'use strict';
const {setIcon}=require('obsidian');
const {MaterialUI}=require('./material-ui');
const {clone,clamp,slopes,linear}=require('./brush');
const categories=[['size','크기','circle'],['opacity','불투명도','droplet'],['pressure','필압','spline'],['tip','끝 모양','pen-tool'],['spacing','간격','ellipsis'],['stabilization','보정','activity'],['texture','질감','sparkles'],['mix','혼합','layers']];
// 도형의 선 모양 메뉴(shape-detail-pie.js)가 이 틀을 이어받아 항목과 내용만 바꾼다.
class BrushDetailPie{
 constructor(s){this.s=s;this.tab='pressure';this.pressureKind='size';this.pages=[];}
 get categories(){return categories;}
 get label(){return '브러시 상세 설정 파이 메뉴';}
 get theme(){return 'details';}
 get name(){return this.preset.name;}
 available(){const s=this.s;return s.ready&&!s.active&&!s.figures.pending&&!s.selection.drag;}
 prepare(){const s=this.s;if(!['brush','eraser'].includes(s.tool))s.selectTool('brush');this.preset=s.brushUI.p;
  // 창은 메뉴 뒤에 가려지므로 소재 UI가 여는 창만 메뉴 안에 그린다.
  const u=Object.create(s.brushUI);u.modal=title=>this.page(title);u.render=()=>s.brushUI.render();this.materials=new MaterialUI(u);}
 centerX(rect){return rect.left+rect.width/2;}
 makePreview(){return this.s.brushUI.canvas(this.center,this.preset);}
 paint(){this.s.paintPreview(this.preview,this.preset);}
 corners(){const s=this.s;s.button(this.disk,'settings-2','기존 전체 상세 설정',e=>{e.stopPropagation();this.close();s.brushUI.detailsDialog();}).classList.add('cdt-detail-legacy');}
 closes(e){return !(this.pages.length&&e.target.closest('input'))&&require('./keyboard-keys').keyOf(e)===this.s.plugin.settings.shortcuts.brushDetails;}
 toggle(){if(this.root)this.close();else this.open();}
 open(){const s=this.s;if(!this.available())return;require('./pie-theme').closeOthers(s,this);if(!s.drawing)s.setMode(true);
  this.prepare();this.panels=[s.panel,s.figures.panel,s.layers,s.quickTools.panel].map(el=>({el,hidden:el.hidden}));for(const {el}of this.panels)el.hidden=true;
  this.root=s.element('div','cdt-panel cdt-pie-overlay cdt-detail-overlay',s.doc.body);this.root.setAttribute('role','dialog');this.root.setAttribute('aria-label',this.label);this.root.tabIndex=-1;this.unwatch=require('./pie-theme').watch(s,this.root,this.theme);
  this.root.onpointerdown=e=>{e.stopPropagation();if(e.target===this.root){e.preventDefault();this.close();}};this.root.oncontextmenu=e=>e.preventDefault();this.root.onwheel=e=>{if(!e.target.closest('.cdt-detail-content'))e.preventDefault();e.stopPropagation();};
  const rect=s.host.getBoundingClientRect(),size=require('./pie-settings').fit(s);this.disk=s.element('div','cdt-detail-disk',this.root);this.disk.style.cssText=`width:${size}px;height:${size}px;left:${this.centerX(rect,size)}px;top:${rect.top+rect.height/2}px;--detail-scale:${size/620}`;
  const ns='http://www.w3.org/2000/svg';this.svg=s.doc.createElementNS(ns,'svg');this.svg.classList.add('cdt-detail-sectors');this.svg.setAttribute('viewBox','0 0 620 620');this.disk.append(this.svg);this.sectors=[];this.buttons=[];
  this.categories.forEach(([id,name,icon],i)=>{const pt=(radius,angle)=>[310+radius*Math.cos(angle*Math.PI/180),310+radius*Math.sin(angle*Math.PI/180)],a=-112.5+i*45,b=a+45,p0=pt(308,a),p1=pt(308,b),p2=pt(218,b),p3=pt(218,a),path=s.doc.createElementNS(ns,'path');path.setAttribute('d',`M${p0} A308 308 0 0 1 ${p1} L${p2} A218 218 0 0 0 ${p3} Z`);path.classList.add('cdt-detail-sector');path.onclick=()=>this.show(id);this.svg.append(path);this.sectors.push(path);
   const angle=(-90+i*45)*Math.PI/180,button=s.element('button','cdt-detail-category',this.disk);button.style.left=(50+42*Math.cos(angle))+'%';button.style.top=(50+42*Math.sin(angle))+'%';button.setAttribute('aria-label',name+' 설정');setIcon(button,icon);s.element('span','',button,name);button.onclick=()=>this.show(id);this.buttons.push(button);});
  this.center=s.element('div','cdt-detail-center',this.disk);this.title=s.element('strong','cdt-detail-title',this.center);this.body=s.element('div','cdt-detail-content',this.center);this.preview=this.makePreview();this.preview.classList.add('cdt-detail-preview');
  this.corners();
  s.button(this.disk,'x','파이 메뉴 닫기',()=>this.close()).classList.add('cdt-detail-close');this.show(this.tab);this.root.focus({preventScroll:true});this.onKey=e=>this.key(e);s.doc.addEventListener('keydown',this.onKey,true);this.onResize=()=>this.close();s.win.addEventListener('resize',this.onResize);
 }
 // 소재 목록·이름 입력·삭제 확인을 따로 창을 띄우지 않고 가운데에 보인다.
 page(title){const body=this.body,before=[...body.childNodes],name=this.title.textContent,contentEl=this.s.element('div','cdt-detail-page');body.replaceChildren(contentEl);this.title.textContent=title;
  const page={contentEl,close:()=>{this.pages=this.pages.filter(p=>p!==page);if(contentEl.parentNode!==body)return;body.replaceChildren(...before);this.title.textContent=name;}};this.pages.push(page);return page;}
 save(){this.s.brushUI.save();this.paint();}
 show(tab){if(!this.root)return;this.s.commitSettingsSave();this.tab=tab;this.pages=[];this.body.replaceChildren();this.title.textContent=this.categories.find(v=>v[0]===tab)[1]+' · '+this.name;this.categories.forEach((v,i)=>{this.sectors[i].classList.toggle('is-active',v[0]===tab);this.buttons[i].classList.toggle('is-active',v[0]===tab);this.buttons[i].setAttribute('aria-pressed',String(v[0]===tab));});this.content(tab,this.body);this.paint();
  for(const el of this.body.querySelectorAll('input,select')){el.addEventListener('input',()=>this.paint());el.addEventListener('change',()=>this.paint());}
 }
 content(tab,b){const u=this.s.brushUI,p=this.preset;
  if(['size','opacity','spacing','stabilization'].includes(tab)){u.field(b,tab);if(['size','opacity'].includes(tab)){u.check(b,'필압에 따라 조절',p[tab+'Dynamics'],'enabled');u.btn(b,'필압 곡선 편집',()=>{this.pressureKind=tab;this.show('pressure');});}}
  if(tab==='pressure')this.pressure();
  if(tab==='tip')this.materials.tip(b,()=>this.show('tip'));
  if(tab==='texture')this.materials.texture(b,()=>this.show('texture'));
  if(tab==='mix'){u.check(b,'바탕색 혼합',p,'mix');u.select(b,'혼합 종류',p,'mixType',require('./color-mixing').types);u.field(b,'paintAmount');u.field(b,'colorStretch');u.select(b,'혼합 참고 레이어',p,'mixSource',[['current','현재 레이어'],['visible','보이는 Drawing 레이어']]);}
 }
 pressure(){const s=this.s,u=s.brushUI,b=this.body,p=this.preset;const select=s.element('select','cdt-detail-pressure-kind',b);select.setAttribute('aria-label','필압 적용 대상');for(const [value,name]of [['size','크기'],['opacity','불투명도'],['density','농도']]){const option=s.element('option','',select,name);option.value=value;}select.value=this.pressureKind;select.onchange=()=>{this.pressureKind=select.value;this.show('pressure');};
  const dynamics=p[this.pressureKind+'Dynamics'];u.check(b,'필압 사용',dynamics,'enabled');
  const graph=s.element('div','cdt-detail-graph',b);graph.setAttribute('aria-label','필압 입력 출력 그래프');graph.tabIndex=0;const ns='http://www.w3.org/2000/svg',svg=s.doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');graph.append(svg);
  const make=(tag,attrs)=>{const el=s.doc.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))el.setAttribute(key,value);svg.append(el);return el;};make('path',{d:'M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100',class:'cdt-curve-grid'});const path=make('path',{class:'cdt-curve-line'}),dots=make('g',{});let current=-1,drag=null;
  const redraw=()=>{const curve=dynamics.curve,m=slopes(curve);let d=`M${curve[0][0]*100} ${100-curve[0][1]*100}`;for(let i=0;i<curve.length-1;i++){const h=(curve[i+1][0]-curve[i][0])*100/3;d+=` C${curve[i][0]*100+h} ${100-curve[i][1]*100-m[i]*h} ${curve[i+1][0]*100-h} ${100-curve[i+1][1]*100+m[i+1]*h} ${curve[i+1][0]*100} ${100-curve[i+1][1]*100}`;}path.setAttribute('d',d);dots.replaceChildren();curve.forEach((point,i)=>{const dot=s.doc.createElementNS(ns,'circle');dot.setAttribute('cx',point[0]*100);dot.setAttribute('cy',100-point[1]*100);dot.setAttribute('r',2);dot.dataset.point=i;dots.append(dot);});s.paintPreview(this.preview,p);};
  const pos=e=>{const r=graph.getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width),clamp(1-(e.clientY-r.top)/r.height)];};
  graph.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();graph.focus();const point=pos(e),a=dynamics.curve;current=a.findIndex(v=>Math.hypot((v[0]-point[0])*graph.clientWidth,(v[1]-point[1])*graph.clientHeight)<12);const original=clone(a);if(current<0){if(a.length>=16||point[0]<.01||point[0]>.99||a.some(v=>Math.abs(v[0]-point[0])<.01))return;a.push(point);a.sort((a,b)=>a[0]-b[0]);current=a.indexOf(point);}drag={id:e.pointerId,original};graph.setPointerCapture(e.pointerId);redraw();};
  graph.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const a=dynamics.curve,point=pos(e);a[current]=[current===0?0:current===a.length-1?1:clamp(point[0],a[current-1][0]+.005,a[current+1][0]-.005),point[1]];redraw();};
  graph.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;graph.releasePointerCapture(e.pointerId);this.save();};graph.onpointercancel=()=>{if(drag)dynamics.curve=drag.original;drag=null;redraw();};graph.onkeydown=e=>{if(['Delete','Backspace'].includes(e.key)&&current>0&&current<dynamics.curve.length-1){e.preventDefault();e.stopPropagation();dynamics.curve.splice(current,1);current=-1;redraw();this.save();}};
  this.cancelCurve=()=>{if(drag){dynamics.curve=drag.original;drag=null;redraw();}};
  require('./curve-drag-delete').install(graph,{dragging:()=>drag,index:()=>current,curve:()=>dynamics.curve,remove:()=>{dynamics.curve.splice(current,1);current=-1;redraw();}});
  s.element('small','cdt-detail-axis',b,'누르는 힘 →');const presets=s.element('div','cdt-detail-curve-presets',b);for(const [name,curve]of [['직선',linear()],['부드럽게',[[0,0],[.3,.5],[.7,.85],[1,1]]],['강하게',[[0,0],[.3,.1],[.7,.45],[1,1]]]])u.btn(presets,name,()=>{dynamics.curve=clone(curve);dynamics.enabled=true;redraw();this.save();});redraw();
 }
 key(e){if(!this.root)return false;if(e.target.closest('.modal'))return false;if(e.code==='Escape'&&this.pages.length){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.pages.at(-1).close();return true;}if(e.code==='Escape'||this.closes(e)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.close();return true;}if(e.target.closest('input,select,textarea'))return false;if(e.target.closest('.cdt-detail-graph')&&['Delete','Backspace'].includes(e.key)){e.target.closest('.cdt-detail-graph').onkeydown(e);e.stopImmediatePropagation();return true;}if(e.code!=='Tab'){e.preventDefault();e.stopImmediatePropagation();}return true;}
 close(){if(!this.root)return;const s=this.s;s.commitSettingsSave();this.cancelCurve?.();this.root.remove();this.root=null;this.unwatch?.();for(const {el,hidden}of this.panels||[])el.hidden=hidden;s.doc.removeEventListener('keydown',this.onKey,true);s.win.removeEventListener('resize',this.onResize);s.brushUI.previews=s.brushUI.previews.filter(v=>v.c.isConnected);if(s.drawing&&!s.disposed&&s.host.isConnected)s.host.focus({preventScroll:true});}
}
module.exports={BrushDetailPie};
