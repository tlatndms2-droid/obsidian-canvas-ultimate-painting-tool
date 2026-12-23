'use strict';
const {keyOf}=require('./keyboard-keys');
const {BrushDetailPie}=require('./brush-detail-pie');
const {presetActions,savePreset,strokeStyle}=require('./figures');
const R=require('./raster-edit');
const {materialUI}=require('./shape-material');
const categories=[['width','굵기','circle'],['opacity','불투명도','droplet'],['tip','끝 모양','pen-tool'],['density','농도','blend'],['spacing','간격','ellipsis'],['texture','질감','sparkles'],['color','색','palette'],['style','스타일','bookmark']];
// 도형의 선 모양을 브러시 상세 설정과 같은 원형 메뉴에서 바꾼다.
class ShapeDetailPie extends BrushDetailPie{
 constructor(s){super(s);this.tab='tip';this.pages=[];}
 get categories(){return categories;}
 get label(){return '선 모양 파이 메뉴';}
 get theme(){return 'tool';}
 get name(){const q=this.s.plugin.settings;return require('./shape-tools').ensure(q).find(t=>t.id===q.selectedShape)?.name||'도형';}
 open(from,tab){this.from=from;if(tab)this.tab=tab;super.open();if(this.root)this.s.applyMdLayout?.();}
 // 그리던 도형에 바꾼 값을 바로 보여 주므로, 확정 전 도형이 있어도 연다.
 available(){const s=this.s;return s.ready&&!s.active&&!s.figures.drag&&!s.selection.drag;}
 prepare(){if(this.s.tool!=='shape')this.s.selectTool('shape');this.load();}
 // 바꾼 값이 보이게, 확정 전 도형이 메뉴에 가리면 덜 가리는 쪽으로 비켜 연다.
 centerX(rect,size){const s=this.s,p=s.figures.pending,middle=super.centerX(rect);if(!p?.points?.length)return middle;
  const {rect:view,scale}=s.pointGeometry(),box=R.bounds(p.points.map(q=>R.point(p.matrix,q))),left=view.left+box.left*scale,right=view.left+box.right*scale,covered=x=>Math.max(0,Math.min(right,x+size/2)-Math.max(left,x-size/2));
  return [middle,rect.left+size/2,rect.right-size/2].reduce((best,x)=>covered(x)<covered(best)?x:best);
 }
 load(){this.preset=this.s.plugin.settings.shapeStyle;this.ui=materialUI(this.s.figures);this.ui.modal=title=>this.page(title);}
 // 소재 목록·이름 입력·삭제 확인을 따로 창을 띄우지 않고 가운데에 보인다.
 page(title){const body=this.body,before=[...body.childNodes],name=this.title.textContent,contentEl=this.s.element('div','cdt-detail-page');body.replaceChildren(contentEl);this.title.textContent=title;
  const page={contentEl,close:()=>{this.pages=this.pages.filter(p=>p!==page);if(contentEl.parentNode!==body)return;body.replaceChildren(...before);this.title.textContent=name;}};this.pages.push(page);return page;}
 show(tab){this.pages=[];super.show(tab);}
 paint(){this.s.paintPreview(this.preview,strokeStyle(this.preset));}
 makePreview(){const c=this.s.element('canvas','cdt-brush-preview',this.center);c.width=220;c.height=64;return c;}
 corners(){const s=this.s;s.button(this.disk,'arrow-left','도형 파이 메뉴로 돌아가기',e=>{e.stopPropagation();this.close();s.toggleShapePie(this.from);}).classList.add('cdt-detail-back');}
 content(tab,b){const u=this.ui;
  if(['width','opacity','density','spacing'].includes(tab))u.field(b,tab);
  if(tab==='tip'||tab==='texture')u.materials[tab](b,()=>this.show(tab));
  if(tab==='color')this.color(b);
  if(tab==='style')this.styles(b);
 }
 color(b){const s=this.s,fig=s.figures,row=s.element('div','cdt-color-values',b),picker=s.element('input','',row),hex=s.element('input','',row);picker.type='color';picker.setAttribute('aria-label','도형 색');hex.maxLength=7;hex.setAttribute('aria-label','도형 색 HEX');
  const sync=()=>{picker.value=hex.value=this.preset.color;},choose=color=>{if(s.plugin.settings.transparentColor)s.toggleTransparentColor();fig.setColor(color);sync();};
  picker.oninput=()=>choose(picker.value);picker.onchange=()=>s.commitSettingsSave();hex.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){choose(hex.value.toLowerCase());s.commitSettingsSave();}else sync();};
  const list=s.element('div','cdt-color-swatches',b);for(const color of s.plugin.settings.paletteColors||[]){const swatch=s.element('button','',list);swatch.type='button';swatch.style.background=color;swatch.title=color;swatch.setAttribute('aria-label','팔레트 '+color);swatch.onclick=()=>{choose(color);s.commitSettingsSave();};}
  sync();
 }
 styles(b){const s=this.s,q=s.plugin.settings,u=this.ui,current=()=>this.preset,prompt=(title,value,done)=>u.nameDialog(title,value,done),refresh=()=>this.show('style'),list=s.element('div','cdt-material-list',b);
  for(const p of (q.stylePresets||[]).filter(p=>p.tool==='shape')){const row=s.element('div','cdt-material-row',list);
   u.btn(row,p.name,()=>{s.figures.applyStyle(p.style);this.load();refresh();}).classList.add('cdt-detail-style');
   for(const {id,icon,title,run}of presetActions(s,p,current,prompt,refresh))u.icon(row,icon,p.name+' '+title,id==='remove'?()=>u.confirm(p.name+' 스타일을 삭제할까요?',run):run);}
  u.btn(b,'＋ 현재 스타일 저장',()=>savePreset(s,'shape',current,prompt,refresh));
 }
 closes(e){const text=e.target.closest('input,textarea')&&e.target.type!=='range'&&e.target.type!=='checkbox';return !text&&!!keyOf(e)&&keyOf(e)===this.s.plugin.settings.shortcuts.shape;}
 key(e){if(this.root&&e.code==='Escape'&&this.pages.length){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.pages.at(-1).close();return true;}return super.key(e);}
 // 패널이 숨은 동안 바뀐 값을 패널에도 맞춘다.
 close(){const open=!!this.root;super.close();if(open){this.s.figures.panelRender();this.s.workspaceUI.applyLayout();}}
}
module.exports={ShapeDetailPie};
