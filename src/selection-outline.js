'use strict';
// 더하고 뺀 선택 다각형들을 합친 모양의 바깥선과 구멍의 선을 구한다.
// 변을 서로 만나는 곳에서 자른 뒤, 한쪽만 선택 안인 조각만 남기고 이어 붙인다.
const GRID=1024,SIDE=1/65536;
const snap=v=>Math.round(v*GRID)/GRID;
const key=p=>p[0]+','+p[1];
function edgesOf(points){const all=points.map(p=>p.map(snap));
 return all.map((a,i)=>{const b=all[(i+1)%all.length];return {a,b,left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),top:Math.min(a[1],b[1]),bottom:Math.max(a[1],b[1]),cuts:[]};}).filter(e=>e.a[0]!==e.b[0]||e.a[1]!==e.b[1]);}
function cut(e,f){
 const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],ex=f.b[0]-f.a[0],ey=f.b[1]-f.a[1],ox=f.a[0]-e.a[0],oy=f.a[1]-e.a[1],cross=dx*ey-dy*ex,long=dx*dx+dy*dy,other=ex*ex+ey*ey;
 if(cross*cross>1e-12*long*other){
  const t=(ox*ey-oy*ex)/cross,u=(ox*dy-oy*dx)/cross;
  if(t>=0&&t<=1&&u>=0&&u<=1){const p=[snap(e.a[0]+t*dx),snap(e.a[1]+t*dy)];e.cuts.push({t,p});f.cuts.push({t:u,p});}
  return;
 }
 // 같은 직선 위에 겹친 변은 서로의 끝점에서 자른다.
 if((ox*dy-oy*dx)**2>long/(GRID*GRID))return;
 for(const p of [f.a,f.b]){const t=((p[0]-e.a[0])*dx+(p[1]-e.a[1])*dy)/long;if(t>0&&t<1)e.cuts.push({t,p});}
 for(const p of [e.a,e.b]){const t=((p[0]-f.a[0])*ex+(p[1]-f.a[1])*ey)/other;if(t>0&&t<1)f.cuts.push({t,p});}
}
function cutAll(edges){edges.sort((a,b)=>a.left-b.left);let active=[];
 for(const e of edges){active=active.filter(f=>f.right>=e.left);for(const f of active)if(f.top<=e.bottom&&f.bottom>=e.top)cut(e,f);active.push(e);}}
// 큰 올가미에서도 멈추지 않게 변을 가로줄별로 나눠 두고 같은 줄의 변만 본다.
function rowsOf(edges){const top=Math.min(...edges.map(e=>e.top)),height=(Math.max(...edges.map(e=>e.bottom))-top)/256||1,rows=new Map();
 for(const e of edges)for(let i=Math.floor((e.top-top)/height);i<=Math.floor((e.bottom-top)/height);i++){if(!rows.has(i))rows.set(i,[]);rows.get(i).push(e);}
 return y=>rows.get(Math.floor((y-top)/height))||[];}
// 칠할 때 쓰는 selection-mask처럼 스스로 겹친 올가미도 안쪽으로 본다.
function within(edges,x,y){let winding=0;for(const {a,b}of edges)if(a[1]<=y!==b[1]<=y){const side=(b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]);if(b[1]>a[1]){if(side>0)winding++;}else if(side<0)winding--;}return winding!==0;}
function selected(regions,x,y){for(let i=regions.length-1;i>=0;i--)if(within(regions[i].row(y),x,y))return regions[i].op!=='subtract';return false;}
function boundary(regions){const pieces=new Map();
 for(const e of regions.flatMap(r=>r.edges)){
  const stops=[{t:0,p:e.a},...e.cuts.sort((a,b)=>a.t-b.t),{t:1,p:e.b}],dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],length=Math.hypot(dx,dy),nx=-dy/length*SIDE,ny=dx/length*SIDE;
  for(let i=1;i<stops.length;i++){const from=stops[i-1],to=stops[i];if(key(from.p)===key(to.p))continue;
   const t=(from.t+to.t)/2,x=e.a[0]+t*dx,y=e.a[1]+t*dy,left=selected(regions,x+nx,y+ny),right=selected(regions,x-nx,y-ny);if(left===right)continue;
   const [a,b]=left?[from.p,to.p]:[to.p,from.p];pieces.set(key(a)+' '+key(b),{a,b});
  }
 }
 return [...pieces.values()];
}
function join(pieces){const starts=new Map(),used=new Set(),paths=[];for(const p of pieces){const k=key(p.a);if(!starts.has(k))starts.set(k,[]);starts.get(k).push(p);}
 for(const first of pieces){if(used.has(first))continue;const path=[first.a];let piece=first;
  while(piece){used.add(piece);path.push(piece.b);piece=starts.get(key(piece.b))?.find(p=>!used.has(p));}
  if(key(path[0])===key(path.at(-1))||path.some(p=>Math.hypot(p[0]-path[0][0],p[1]-path[0][1])>1))paths.push(path);
 }
 return paths;
}
function outline(regions){const all=regions.map(r=>({op:r.op,edges:edgesOf(r.points)}));cutAll(all.flatMap(r=>r.edges));for(const r of all)r.row=rowsOf(r.edges);return join(boundary(all));}
module.exports={outline};
