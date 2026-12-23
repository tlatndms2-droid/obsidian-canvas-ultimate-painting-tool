'use strict';
// 옵시디언 없이 실제 세션 코드를 부르기 위한 최소 대역이다.
const Module=require('node:module');
const notices=[],icons=new Map();
class Base{constructor(...args){this.args=args;}}
class Notice{constructor(message){notices.push(message);}}
const obsidian={Plugin:Base,Modal:Base,Menu:Base,Setting:Base,PluginSettingTab:Base,Notice,setIcon:(el,name)=>{el.icon=name;},addIcon:(id,svg)=>icons.set(id,svg)};
const electron={clipboard:{readImage:()=>({isEmpty:()=>true})}};
const stubs={obsidian,electron,'@codemirror/view':{ViewPlugin:{fromClass:v=>v}}};
const load=Module._load;
Module._load=function(name,...rest){return stubs[name]||load.call(this,name,...rest);};

class El{
 constructor(tag='div',cls='',parent=null,text=''){
  Object.assign(this,{tag,className:cls,textContent:text,parent,children:[],dataset:{},style:{},attributes:{},handlers:{},hidden:false,value:''});
  const names=new Set(String(cls).split(' ').filter(Boolean));
  this.classList={add:(...v)=>v.forEach(n=>names.add(n)),remove:(...v)=>v.forEach(n=>names.delete(n)),contains:v=>names.has(v),toggle:(v,on)=>{on??=!names.has(v);if(on)names.add(v);else names.delete(v);return on;}};
  parent?.children.push(this);
 }
 append(...items){for(const item of items){const at=this.children.indexOf(item);if(at>=0)this.children.splice(at,1);this.children.push(item);if(item)item.parent=this;}}
 replaceChildren(){this.children=[];}
 remove(){}
 setAttribute(k,v){this.attributes[k]=v;}
 getAttribute(k){return this.attributes[k]??null;}
 addEventListener(type,fn){(this.handlers[type]??=[]).push(fn);}
 querySelector(){return null;}
 querySelectorAll(){return [];}
 closest(){return null;}
 setPointerCapture(){}
 releasePointerCapture(){}
 hasPointerCapture(){return false;}
 focus(){}
 descendants(){return this.children.flatMap(c=>[c,...c.descendants()]);}
 // 화면 크기를 흉내 낸다. 높이를 정하지 않은 패널은 내용 높이 400으로 본다.
 getBoundingClientRect(){const n=(v,d)=>Number.isFinite(parseFloat(v))?parseFloat(v):d,left=n(this.style.left,0),top=n(this.style.top,0),width=n(this.style.width,300),height=Math.min(n(this.style.height,400),n(this.style.maxHeight,Infinity));return {left,top,width,height,right:left+width,bottom:top+height};}
}
const event=(type,extra={})=>({type,button:0,pointerId:1,clientX:0,clientY:0,ctrlKey:false,altKey:false,shiftKey:false,metaKey:false,target:new El(),preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},...extra});
function key(code,text,extra={}){return event('keydown',{code,key:text,...extra});}
function fire(target,type,extra={}){const e=event(type,{target,...extra});for(const fn of target.handlers[type]||[])fn(e);target['on'+type]?.(e);return e;}

function session(prototype,settings={}){
 const s=Object.create(prototype),Observer=class{observe(){}disconnect(){}};
 const saves=[];
 Object.assign(s,{host:new El(),doc:new El(),win:Object.assign(new El(),{ResizeObserver:Observer,MutationObserver:Observer}),listeners:[],uiActions:new Map(),drawing:true,ready:true,tool:'brush',saves});
 s.element=(tag,cls,parent,text)=>new El(tag,cls,parent,text);
 s.button=(parent,icon,label,action)=>{const b=new El('button','cdt-icon',parent);b.setAttribute('aria-label',label);b.title=label;b.icon=icon;b.addEventListener('click',action);return b;};
 s.listen=(target,type,fn)=>target.addEventListener(type,fn);
 s.plugin={settings,sessions:new Map([['leaf',s]]),saveData:q=>{saves.push(JSON.parse(JSON.stringify(q)));return Promise.resolve();}};
 return s;
}
module.exports={El,event,key,fire,session,notices,icons,electron,obsidian};
