'use strict';
const {keyOf}=require('./keyboard-keys');
function picker(s,e){
 if(!s.drawing||e.target?.closest?.('input,textarea,select,[contenteditable=true],.modal'))return false;
 const key=keyOf(e),q=s.plugin.settings.shortcuts;
 const action=!key?null:key===q.brush?()=>s.toggleBrushPie():key===q.eraser?()=>s.toggleEraserPie():key===q.shape?()=>s.toggleShapePie():key===q.layers?()=>s.toggleLayerPie():null;
 if(!action)return false;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)action();return true;
}
module.exports={picker};
