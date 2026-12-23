'use strict';
// 저장된 설정이 없던 사용자가 처음 그리기를 켰을 때 한 번만 보여 준다.
function start(settings){Object.assign(settings,{contextCollapsed:true,layersCollapsed:true,firstGuide:true});}
function show(s){const q=s.plugin.settings;if(!q.firstGuide)return;delete q.firstGuide;s.plugin.saveData(q);
 const key=q.shortcuts.brush,tip=s.firstGuide=s.element('div','cdt-first-guide',s.host,`바로 그려 보세요. 브러시를 바꾸려면 이 ${key?`버튼이나 ${key} 키를`:'버튼을'} 누르세요.`);tip.setAttribute('role','status');
 // 도구막대의 버튼 순서가 정해진 다음에 브러시 버튼 옆자리를 잰다.
 s.win.requestAnimationFrame(()=>{const host=s.host.getBoundingClientRect(),bar=s.toolbar.getBoundingClientRect(),b=s.brushButton.getBoundingClientRect();tip.style.left=(bar.right-host.left+10)+'px';tip.style.top=(b.top+b.height/2-host.top)+'px';});
 for(const type of ['pointerdown','keydown'])s.listen(s.doc,type,e=>{if(!e.repeat)hide(s);},true);
}
function hide(s){s.firstGuide?.remove();s.firstGuide=null;}
module.exports={start,show,hide};
