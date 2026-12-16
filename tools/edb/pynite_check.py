import sys,json,numpy as np,warnings
warnings.filterwarnings('ignore')
from Pynite import FEModel3D
from Pynite.PhysMember import PhysMember
_o=PhysMember.descritize
class _M: pass
def _p(self):
    s=self.model;f=s.nodes;s.nodes={self.i_node.name:self.i_node,self.j_node.name:self.j_node}
    try:_o(self)
    finally:s.nodes=f
PhysMember.descritize=_p
d=json.load(open(sys.argv[1]));M=FEModel3D()
for i,n in enumerate(d['nodes']):M.add_node(f'N{i}',*n)
mats={}
for k,e in enumerate(d['el']):
    key=(e['E'],e['G'])
    if key not in mats: mats[key]=f'M{len(mats)}';M.add_material(mats[key],e['E'],e['G'],.3,0)
    M.add_section(f'S{k}',e['A'],e['Iy'],e['Iz'],e['J'])
    M.add_member(f'E{k}',f"N{e['i']}",f"N{e['j']}",mats[key],f'S{k}')
    mb=M.members[f'E{k}'];T=np.array(mb.T())[:3,:3];a=np.array(e['y']);ang=np.degrees(np.arctan2(a@T[2],a@T[1]))
    for s in (ang,-ang):
        mb.rotation=s;T=np.array(mb.T())[:3,:3]
        if a@T[1]>1-1e-6:break
    else: raise SystemExit(('axis',k,a,T))
    ri,rj=bool(e['ri']),bool(e['rj'])
    if ri or rj:M.def_releases(f'E{k}',False,False,False,False,ri,ri,False,False,False,False,rj,rj)
    for c,s,t,p,q in e['ld']:
        for i,D in enumerate(('FX','FY','FZ')):
            if abs(p[i])+abs(q[i])>1e-15:M.add_member_dist_load(f'E{k}',D,p[i],q[i],s,t,case=f'C{c}')
for i,f in enumerate(d['fix']):
    if f:M.def_support(f'N{i}',*[bool(x) for x in f])
_u={x for e in d['el'] for x in (e['i'],e['j'])}
print('unused',[i for i in range(len(d['nodes'])) if i not in _u])
for i in range(len(d['nodes'])):
    if i not in _u:M.def_support(f'N{i}',*[True]*6)
for c in range(d['nc']):M.add_load_combo(f'C{c}',{f'C{c}':1})
M.analyze_linear(check_statics=False,check_stability=False)
for c in range(d['nc']):
    n=f'C{c}';U=np.array([[getattr(M.nodes[f'N{i}'],a)[n] for a in('DX','DY','DZ','RX','RY','RZ')] for i in range(d['n0'])]);V=np.array(d['U'][c])
    a=np.array([[getattr(M.nodes[f'N{i}'],'Rxn'+a)[n] for a in('FX','FY','FZ','MX','MY','MZ')] for i in range(d['n0']) if d['fix'][i]]);b=np.array([d['R'][i][c] for i in range(d['n0']) if d['fix'][i]])
    print(d['names'][c],'dU/U %.2e %.2e'%(abs(U-V)[:,:3].max()/abs(V[:,:3]).max(),abs(U-V)[:,3:].max()/abs(V[:,3:]).max()),'dF/F %.2e dM/M %.2e'%(abs(a-b)[:,:3].max()/abs(b[:,:3]).max(),abs(a-b)[:,3:].max()/abs(b[:,3:]).max()))
