'use strict';
const {Setting}=require('obsidian');
const DEFAULT=540;
function size(q){const n=Number(q.pieSize??q.toolPieSize??DEFAULT);return Number.isFinite(n)?Math.max(240,Math.min(720,n)):DEFAULT;}
// 예전에는 고르지 않은 사용자에게도 기본값 430을 저장했다. 그 값만 새 기본값으로 바꾸고 다른 크기는 둔다.
function upgrade(q){if(q.pieSizeVersion)return false;const saved=size(q);q.pieSize=saved===430?DEFAULT:saved;q.pieSizeVersion=1;return true;}
function fit(s,reserve=155){const r=s.host.getBoundingClientRect();return Math.max(160,Math.min(size(s.plugin.settings),r.width-32,r.height-reserve));}
function settings(plugin,host){host.createEl('h2',{text:'파이 메뉴'});
 new Setting(host).setName('파이 메뉴 크기').setDesc('브러시·지우개·도형·레이어·지정 도구·색상·상세 설정에 같은 지름을 적용합니다. MD와 Canvas 공통이며, 화면이 좁으면 함께 줄어듭니다.').addSlider(slider=>{slider.setLimits(240,720,10).setValue(size(plugin.settings)).setDynamicTooltip();slider.sliderEl.setAttribute('aria-label','파이 메뉴 크기');slider.onChange(value=>{plugin.settings.pieSize=value;plugin.saveData(plugin.settings);});});
 for(const [key,name]of [['brush','브러시 파이 메뉴 테마'],['tool','도형·레이어·지정 도구 파이 메뉴 테마'],['eraser','지우개 파이 메뉴 테마'],['color','색상 파이 메뉴 테마'],['details','상세 설정 파이 메뉴 테마']])new Setting(host).setName(name).addDropdown(d=>{d.addOptions({auto:'테마 따라가기',light:'화이트 고정',dark:'블랙 고정'}).setValue(plugin.settings.pieThemes?.[key]||'auto');d.selectEl.setAttribute('aria-label',name);d.onChange(value=>{plugin.settings.pieThemes??={};plugin.settings.pieThemes[key]=value;plugin.saveData(plugin.settings);});});
 host.createEl('p',{text:`브러시: ${plugin.settings.shortcuts.brush} · 지우개: ${plugin.settings.shortcuts.eraser} · 도형: ${plugin.settings.shortcuts.shape} · 레이어: ${plugin.settings.shortcuts.layers} · 지정 도구: ${plugin.settings.shortcuts.pie} · 색상: ${plugin.settings.shortcuts.colorPie} · 상세 설정: ${plugin.settings.shortcuts.brushDetails}. 테마는 메뉴마다 고르고, 도형·레이어·지정 도구는 함께 바뀝니다.`,cls:'setting-item-description'});
}
module.exports={settings,size,fit,upgrade};
