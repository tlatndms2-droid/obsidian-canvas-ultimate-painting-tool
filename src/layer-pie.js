'use strict';
const {keyOf}=require('./keyboard-keys');
const {WedgePie}=require('./wedge-pie');
// 패널에 보이는 순서대로 그릴 수 있는 레이어만 늘어놓는다. 접힌 그룹 안의 레이어도 옮겨 갈 수 있다.
function order(data){const walk=parent=>data.layers.filter(l=>l.parent===parent).flatMap(l=>l.type==='group'?[l,...walk(l.id)]:[l]);return walk(null);}
function neighbor(data,delta){const all=order(data),at=all.findIndex(l=>l.id===data.selectedLayers[0]);if(at<0)return null;for(let i=at+delta;i>=0&&i<all.length;i+=delta)if(all[i].type==='layer')return all[i];return null;}
class LayerPie extends WedgePie{
 constructor(s){super(s,{label:'레이어 파이 메뉴',theme:'tool',link:''});}
 get d(){return this.s.record.data;}
 toolbarButton(){return this.s.layerToggle;}
 closes(e){const key=keyOf(e);return !!key&&key===this.s.plugin.settings.shortcuts.layers;}
 initial(){return null;}
 items(){const s=this.s,ui=s.layerUI,l=ui.current,run=id=>()=>s.uiActions.get('action:'+id)?.run(),item=(id,name,icon,action,extra={})=>({id,name,run:action,draw:cell=>this.icon(cell,icon),...extra});
  const up=neighbor(this.d,-1),down=neighbor(this.d,1),linked=!!s.anchors?.linked();
  return [
   item('up','위 레이어','arrow-up',()=>ui.select(up.id),{disabled:!up,stay:true}),
   item('add','새 레이어','plus',()=>ui.add('layer')),
   item('locked','잠금','lock',run('layer:locked'),{disabled:!l,on:!!l?.locked}),
   item('alphaLock','투명 잠금','scan',run('layer:alphaLock'),{disabled:l?.type!=='layer',on:!!l?.alphaLock}),
   item('down','아래 레이어','arrow-down',()=>ui.select(down.id),{disabled:!down,stay:true}),
   // Markdown에는 연결할 카드가 없다.
   ...(s.cm?[]:[item('link','카드 연결',linked?'unlink':'link',()=>s.anchors.toggle(),{disabled:!l,on:linked})]),
   item('hidden','숨기기','eye-off',run('layer:visible'),{disabled:!l,on:!!l&&!l.visible}),
   item('solo','이것만 보기','focus',run('layer:solo'),{disabled:!l&&!ui.solo.length,on:!!ui.solo.length})
  ];}
 drawHub(hub){const s=this.s,d=this.d,l=s.layerUI.current,layers=order(d).filter(l=>l.type==='layer');hub.dataset.rows='icon';
  const c=s.element('canvas','cdt-wedge-thumb',hub);c.width=220;c.height=132;if(l)s.engine.thumbnail(c,l.type==='group'?s.engine.composite(d,l.id):s.engine.leaf(d,l));
  s.element('strong','cdt-wedge-title',hub,l?.name||'레이어 없음');
  s.element('div','cdt-wedge-note',hub,!l?'그리면 새로 만들어집니다':l.type==='group'?'그룹':`${layers.length}개 중 ${layers.indexOf(l)+1}번째`);
 }
 list(){return {label:'레이어 전체 목록',open:()=>this.s.openLayerPanel()};}
 // 위아래로 옮길 때는 어느 레이어로 갔는지 가운데에서 확인할 수 있게 닫지 않는다.
 pick(entry){if(entry.stay){entry.run();this.render();return;}this.close();entry.run();}
}
module.exports={LayerPie,order,neighbor};
