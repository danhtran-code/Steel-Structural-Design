import { readFileSync, writeFileSync } from 'fs';
const R=new URL('../../',import.meta.url);
const { readEdb } = await import(new URL('tools/edb/edb.js',R)); const { analyze } = await import(new URL('tools/edb/fem.js',R)); const {mechAt}=await import(new URL('js/section.js',R));
const m = await readEdb(readFileSync(process.argv[3]).buffer);
m.sections.forEach(s=>{s.As2=0;s.As3=0});
const r=analyze(m), nodes=r.nodes.map(n=>[n.x,n.y,n.z]), el=[];
for(const e of r.els){ const np=m.sections[e.f.sec-1].shape==='NP', n=np?24:1; let prev=e.i;
 for(let q=0;q<n;q++){const a=e.l*q/n,b=e.l*(q+1)/n; let j=e.j; if(q<n-1){j=nodes.length;nodes.push([0,1,2].map(i=>e.f.P[i]+(e.a+b)*e.f.ax[0][i]));}
  const p=mechAt(m,e.f,e.a+(a+b)/2); const ld=[];
  e.loads.forEach((ls,c)=>{for(const L of ls){const s=Math.max(L.a,a),t=Math.min(L.b,b);if(t-s<1e-6)continue;const at=x=>[0,1,2].map(d=>{const v=k=>L.p[k]+(L.q[k]-L.p[k])*(x-L.a)/(L.b-L.a);return v(0)*e.f.ax[0][d]+v(1)*e.f.ax[1][d]+v(2)*e.f.ax[2][d]});ld.push([c,s-a,t-a,at(s),at(t)]);}});
  el.push({i:prev,j,A:p.A,Iz:p.I33,Iy:p.I22,J:p.J,E:p.E,G:p.G,y:e.f.ax[1],ri:q===0?e.relI:0,rj:q===n-1?e.relJ:0,ld}); prev=j;}}
writeFileSync(process.argv[2]||'m.json',JSON.stringify({nodes,el,n0:r.nodes.length,fix:r.nodes.map(n=>n.fix),nc:m.patterns.length,names:m.patterns.map(p=>p.name),U:m.patterns.map((_,c)=>r.nodes.map((n,i)=>r.disp(i,c))),R:r.reac.map(a=>a&&a.map(v=>[...v]))}));
