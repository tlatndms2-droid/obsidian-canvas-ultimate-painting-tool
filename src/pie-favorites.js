'use strict';
const {Notice}=require('obsidian');
// 파이 메뉴는 여러 쪽으로 넘기지 않으므로, 8개가 넘는 도구는 별을 켠 것만 보인다.
const LIMIT=8;
const presets=(q,tool)=>q.presets.filter(p=>p.tool===tool);
const needed=(q,tool)=>presets(q,tool).length>LIMIT;
function ids(q,tool){const all=presets(q,tool).map(p=>p.id);if(!needed(q,tool))return all;
 q.pieFavorites??={};const kept=(q.pieFavorites[tool]||[]).filter(id=>all.includes(id));
 // 별을 한 번도 정하지 않았거나 별을 켠 도구를 모두 지웠으면 목록의 앞 8개로 채운다.
 return q.pieFavorites[tool]=kept.length?kept:all.slice(0,LIMIT);}
function list(q,tool){const chosen=new Set(ids(q,tool));return presets(q,tool).filter(p=>chosen.has(p.id));}
function toggle(q,p){const chosen=ids(q,p.tool),on=chosen.includes(p.id);
 if(on&&chosen.length===1){new Notice('파이 메뉴에는 하나 이상 남겨 주세요.');return false;}
 if(!on&&chosen.length>=LIMIT){new Notice(`별은 ${LIMIT}개까지 켤 수 있습니다. 다른 별을 먼저 꺼 주세요.`);return false;}
 q.pieFavorites[p.tool]=on?chosen.filter(id=>id!==p.id):[...chosen,p.id];return true;}
module.exports={LIMIT,needed,ids,list,toggle};
