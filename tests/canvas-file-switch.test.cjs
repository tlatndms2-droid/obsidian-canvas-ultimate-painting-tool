const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/main'),'utf8').replaceAll('\r\n','\n');
const slice=(from,to)=>{const start=source.indexOf(from),end=source.indexOf(to,start);assert.ok(start>=0&&end>start);return source.slice(start,end);};
const bind=vm.runInNewContext('(function(id){'+slice('    const session=this;\n    this.wrappedGetData','    if (!meta || meta.id !== id) {\n      this.view.requestSave')+'})');
const read=vm.runInNewContext('(async function(){'+slice('    const raw=await','    let id=meta')+'return meta;})',{validId:()=>true});

// Mirrors Obsidian's Canvas: one canvas object is reused when a tab switches files.
function tab(file,id){
 const canvas={data:{nodes:[],edges:[],canvasDrawing:{version:1,id}},getData(){return {...this.data};},requestSave(){this.data=this.getData();}};
 return {file,view:{file},canvas,originalGetData:canvas.getData};
}
function open(s,file,id){s.view.file=file;s.canvas.data={nodes:[],edges:[],canvasDrawing:{version:1,id}};}

test('saving after a tab switches files keeps the new Canvas drawing link',()=>{
 const a={path:'A.canvas'},b={path:'B.canvas'},s=tab(a,'id-a');
 bind.call(s,'id-a');
 open(s,b,'id-b');
 s.canvas.requestSave();
 assert.equal(s.canvas.data.canvasDrawing.id,'id-b');
 open(s,a,'id-a');
 s.canvas.requestSave();
 assert.equal(s.canvas.data.canvasDrawing.id,'id-a');
});
test('a slow drawing load finishing after the switch does not link the new Canvas',()=>{
 const a={path:'A.canvas'},b={path:'B.canvas'},s=tab(a,'id-a');
 open(s,b,'id-b');
 bind.call(s,'id-a');
 assert.equal(s.canvas.data.canvasDrawing.id,'id-b');
});
test('a switch during the file read does not adopt the other Canvas link',async()=>{
 const a={path:'A.canvas'},b={path:'B.canvas'},s=tab(a,'id-a');
 s.plugin={app:{vault:{read:async()=>{open(s,b,'id-b');return JSON.stringify({nodes:[],edges:[],canvasDrawing:{version:1,id:'id-a'}});}}}};
 assert.equal((await read.call(s)).id,'id-a');
});

function reading(s,disk,root){s.plugin={app:{vault:{read:async()=>JSON.stringify(disk)}},spaces:{data:{canvases:root?{[s.file.path]:{root}}:{}}}};return read.call(s);}
test('a session starting before Obsidian replaces the old contents uses its own saved link',async()=>{
 const s=tab({path:'B.canvas'},'id-a');
 assert.equal((await reading(s,{nodes:[],edges:[],canvasDrawing:{version:1,id:'id-b'}},'id-b')).id,'id-b');
 assert.ok(!await reading(s,{nodes:[],edges:[]}));
});
test('a registered link that is only in memory is still kept',async()=>{
 const s=tab({path:'A.canvas'},'id-a');
 assert.equal((await reading(s,{nodes:[],edges:[]},'id-a')).id,'id-a');
});
