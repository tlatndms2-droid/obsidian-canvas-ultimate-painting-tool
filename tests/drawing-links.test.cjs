const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {DrawingLinks}=require('../src/drawing-links'),{encode,randomUUID}=require('../src/storage');
const LEDGER='.canvas-drawing/spaces.json';

function vault(t,canvases={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cdt-links-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const files=new Map(Object.entries(canvases).map(([p,d])=>[p,JSON.stringify(d)]));
 const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),write:async(p,raw)=>void files.set(p,raw)};
 const plugin={store:{root:dir},app:{vault:{adapter,getAbstractFileByPath:p=>p.endsWith('.canvas')&&files.has(p)?{path:p}:null,getFiles:()=>[...files.keys()].filter(p=>p.endsWith('.canvas')).map(p=>({path:p,extension:'canvas'})),read:async f=>files.get(f.path)}}};
 const open=async()=>{const links=new DrawingLinks(plugin);await links.load();await links.start();return links;};
 const drawing=(id,sourcePath,revision=1)=>fs.writeFileSync(path.join(dir,id+'.json'),encode({format:'canvas-drawing',version:1,id,revision,sourcePath,strokes:[]}));
 return {files,adapter,open,drawing,ledger:()=>JSON.parse(files.get(LEDGER))};
}
const canvas=(id,portals)=>({nodes:[],edges:[],...(id&&{canvasDrawing:{version:1,id}}),...(portals&&{canvasPortal:{portals:Object.fromEntries(portals.map(p=>[p,{}]))}})});

test('the register decides even when the Canvas file holds another drawing ID',async t=>{
 const own=randomUUID(),other=randomUUID(),v=vault(t,{'A.canvas':canvas(other),'B.canvas':canvas(other)});
 const links=await v.open();await links.link('A.canvas',own);await links.link('B.canvas',other);
 assert.equal(links.drawingFor('A.canvas',other),own);
 assert.equal(links.usedElsewhere(own,'A.canvas','A.canvas'),false);
});
test('an unregistered Canvas uses the ID in its file, and a copy is recognised',async t=>{
 const id=randomUUID(),v=vault(t,{'A.canvas':canvas(id),'A 1.canvas':canvas(id)});const links=await v.open();
 assert.equal(links.drawingFor('A.canvas',id),id);await links.link('A.canvas',id);
 assert.equal(links.drawingFor('A 1.canvas',id),id);
 assert.equal(links.usedElsewhere(id,'A 1.canvas','A.canvas'),true);
 assert.equal(links.drawingFor('new.canvas',undefined),null);
});
test('deleting a copy and copying again under the same name starts cleanly',async t=>{
 const id=randomUUID(),first=randomUUID(),v=vault(t,{'A.canvas':canvas(id),'A 1.canvas':canvas(id)});const links=await v.open();
 await links.link('A.canvas',id);await links.link('A 1.canvas',first);
 v.files.delete('A 1.canvas');await links.forget('A 1.canvas');v.files.set('A 1.canvas',JSON.stringify(canvas(id)));
 assert.equal(links.drawingFor('A 1.canvas',id),id);assert.equal(links.usedElsewhere(id,'A 1.canvas','A.canvas'),true);
 assert.equal(v.ledger().archived[0].root,first);
});
test('a restored or externally moved Canvas gets its portal drawings back',async t=>{
 const id=randomUUID(),portal=randomUUID(),v=vault(t,{'A.canvas':canvas(id)});let links=await v.open();
 await links.link('A.canvas',id);links.data.canvases['A.canvas'].portals.one=portal;await links.save();
 const raw=v.files.get('A.canvas');v.files.delete('A.canvas');await links.forget('A.canvas');
 v.files.set('A.canvas',raw);await links.link('A.canvas',id);
 assert.equal(links.data.canvases['A.canvas'].portals.one,portal);assert.equal(links.data.archived.length,0);
 v.files.delete('A.canvas');v.files.set('moved/A.canvas',raw);links=await v.open();
 assert.equal(links.data.canvases['A.canvas'],undefined);await links.link('moved/A.canvas',id);
 assert.equal(links.data.canvases['moved/A.canvas'].portals.one,portal);
});
test('deleting a folder archives every Canvas inside and nothing beside it',async t=>{
 const v=vault(t,{'x/A.canvas':canvas(),'x2/B.canvas':canvas()}),links=await v.open();
 await links.link('x/A.canvas',randomUUID());await links.link('x2/B.canvas',randomUUID());await links.forget('x');
 assert.deepEqual(Object.keys(links.data.canvases),['x2/B.canvas']);
});
test('a failed register write keeps the previous links in memory',async t=>{
 const id=randomUUID(),v=vault(t,{'A.canvas':canvas()}),links=await v.open();await links.link('A.canvas',id);
 v.adapter.write=async()=>{throw Error('disk unavailable');};
 await assert.rejects(links.link('A.canvas',randomUUID()),/disk unavailable/);assert.equal(links.data.canvases['A.canvas'].root,id);
 await assert.rejects(links.forget('A.canvas'),/disk unavailable/);assert.equal(links.data.canvases['A.canvas'].root,id);
});
test('a damaged register falls back to its backup and keeps the damaged copy',async t=>{
 const a=randomUUID(),b=randomUUID(),v=vault(t,{'A.canvas':canvas(),'B.canvas':canvas()});let links=await v.open();
 await links.link('A.canvas',a);await links.link('B.canvas',b);v.files.set(LEDGER,'{"version":1,"canv');
 links=await v.open();assert.equal(links.data.canvases['A.canvas'].root,a);assert.ok(links.recovered);
 assert.ok([...v.files.keys()].some(p=>p.startsWith(LEDGER+'.damaged-')));assert.equal(v.ledger().canvases['A.canvas'].root,a);
});
test('without any readable register the links are rebuilt from Canvas and drawing files',async t=>{
 const a=randomUUID(),b=randomUUID(),leftover=randomUUID(),portal=randomUUID();
 const v=vault(t,{'x/A.canvas':canvas(a,['one']),'B.canvas':canvas(a)});
 v.drawing(a,'x/A.canvas',9);v.drawing(b,'B.canvas',5);v.drawing(leftover,'B.canvas',1);v.drawing(portal,'old/A.canvas#uct-portal:one',2);
 v.files.set(LEDGER,'');const links=await v.open();
 assert.deepEqual(links.data.canvases,{'x/A.canvas':{root:a,portals:{one:portal}},'B.canvas':{root:b,portals:{}}});
});
test('a register from a newer version is never replaced',async t=>{
 const v=vault(t);v.files.set(LEDGER,JSON.stringify({version:2,canvases:{}}));
 await assert.rejects(v.open(),/지원하지 않는/);assert.equal(v.ledger().version,2);
});
