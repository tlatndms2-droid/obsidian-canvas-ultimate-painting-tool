const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/main'),'utf8').replaceAll('\r\n','\n');
const slice=(from,to)=>{const start=source.indexOf(from),end=source.indexOf(to,start);assert.ok(start>=0&&end>start);return source.slice(start,end);};
const bind=vm.runInNewContext('(function(id){'+slice('    const session=this;\n    this.wrappedGetData','    if ((!meta || meta.id !== id) && this.view.file===this.file) {\n      this.view.requestSave')+'})');
const loaded=vm.runInNewContext('({'+slice('  async loadedContents()','  async initialize()')+'})').loadedContents;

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
test('contents are used only once Obsidian shows this file',async()=>{
 const a={path:'A.canvas'},b={path:'B.canvas'},s=tab(b,'id-a');
 // Obsidian already points at B while the tab still holds A.
 s.view.data='A raw';let reads=0;
 s.win={setTimeout:(f)=>setTimeout(()=>{if(++reads===2)s.view.data='B raw';f();},0)};
 s.plugin={app:{vault:{read:async()=>'B raw'}}};
 assert.equal(await loaded.call(s),'B raw');assert.equal(reads,2);
 s.view.file=a;s.win.setTimeout=f=>setTimeout(()=>{s.disposed=true;f();},0);
 assert.equal(await loaded.call(s),null);
});
