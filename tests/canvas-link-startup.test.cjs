const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/main'),'utf8').replaceAll('\r\n','\n');
const start=source.indexOf('    const raw=await this.loadedContents()'),end=source.indexOf('    let record=await',start);
const pick=vm.runInNewContext('(async function(){'+source.slice(start,end)+'return id;})',{validId:id=>/^id-/.test(id),randomUUID:()=>'id-new'});
const open=(disk,row)=>pick.call({file:{path:'A.canvas'},loadedContents:async()=>JSON.stringify(disk),plugin:{spaces:{linked:()=>row||null,drawingFor:(p,hint)=>row||hint||null}}});
const file=id=>({nodes:[],edges:[],...(id&&{canvasDrawing:{version:1,id}})});
test('startup uses the registered drawing first, then the ID in the file, then a new one',async()=>{
 assert.equal(await open(file('id-other'),'id-own'),'id-own');
 assert.equal(await open(file('id-file')),'id-file');
 assert.equal(await open(file()),'id-new');
});
test('an unsupported link in the Canvas file is still protected',async()=>{await assert.rejects(()=>open(file('broken')),/지원하지 않는 Canvas/);});
