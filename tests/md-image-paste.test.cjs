'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {electron,notices}=require('./session-stub.cjs');
const {paste}=require('../src/image-paste');
function setup(extra){
 const created=[],nodes=[];
 electron.clipboard.readImage=()=>({isEmpty:()=>false,getSize:()=>({width:100,height:50}),toPNG:()=>Buffer.from('png')});
 const s={file:{path:'note'},figures:{confirm(){}},selection:{end(){}},finishStroke(){},plugin:{app:{fileManager:{getAvailablePathForAttachment:async name=>name},vault:{createBinary:async path=>{created.push(path);return {path};}}}},canvas:{requestSave(){}},...extra};
 return {s,created,nodes};
}
test('Markdown 필기 중 이미지 붙여넣기는 첨부 파일을 만들지 않고 안내한다',async()=>{
 notices.length=0;const {s,created}=setup({cm:{}});await paste(s);
 assert.deepEqual(created,[]);assert.deepEqual(notices,['필기 중에는 이미지를 넣을 수 없습니다. 타이핑 모드에서 붙여넣어 주세요.']);
});
test('Canvas 이미지 붙여넣기는 파일과 카드를 하나씩 만든다',async()=>{
 notices.length=0;const {s,created,nodes}=setup({canvas:{posCenter:()=>({x:0,y:0}),createFileNode:n=>nodes.push(n),requestSave(){}}});await paste(s);
 assert.equal(created.length,1);assert.equal(nodes.length,1);assert.deepEqual(notices,[]);
});
