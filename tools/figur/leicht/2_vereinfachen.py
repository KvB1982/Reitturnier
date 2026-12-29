import bpy,json,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
S=sys.argv[sys.argv.index('--')+1]
ZIEL={'haut':860,'schuhe':170,'brauen':28,'augen':36,'oberteil':380,'hose':240,'haare':520}
def tu(name):
    D=json.load(open(f'{S}/volk/{name}.json'));aus=[]
    polo=name in('mann','junge')
    saum=min(next(T for T in D['teile'] if T['name']=='oberteil')['pos'][1::3])
    for T in D['teile']:
        n=T['name']
        if n in('wimpern','brauen'):continue      # stecken im Bild vom Gesicht
        P,U,W,B,I=T['pos'],T['uv'],T['w'],T['bn'],T['idx']
        innen=BVHTree.FromPolygons([(P[3*i],P[3*i+1],P[3*i+2]) for i in range(len(P)//3)],[I[t:t+3] for t in range(0,len(I),3)]) if n=='haut' else None
        karte={};neu=[];vs=[];ws=[]
        for i in range(len(P)//3):
            k=(round(P[3*i],4),round(P[3*i+1],4),round(P[3*i+2],4))
            if k not in karte: karte[k]=len(vs);vs.append((P[3*i],P[3*i+1],P[3*i+2]));ws.append(W[i])
            neu.append(karte[k])
        def da(b):
            if b in('Head','Neck','HeadTop_End') or 'Eye' in b:return True
            if 'Hand' in b:return True
            return ('Arm' in b) if polo else ('ForeArm' in b)
        F=[];FU=[]
        for t in range(0,len(I),3):
            a=I[t:t+3]
            if n=='haut' and not any(da(B[x]) for x in a):continue
            if n=='haut' and all(B[x]=='Head' for x in a):          # Mundhöhle und alles, was von außen niemand sieht
                e=[Vector((P[3*x],P[3*x+1],P[3*x+2])) for x in a];c=(e[0]+e[1]+e[2])/3;no=(e[1]-e[0]).cross(e[2]-e[0]).normalized();o=c+no*0.0006
                if all(innen.ray_cast(o,(no+Vector(r)).normalized(),0.05)[0] is not None for r in((0,0,0),(.5,0,0),(-.5,0,0),(0,.5,0),(0,-.5,0),(0,0,.8))):continue
            q=[neu[x] for x in a]
            if len(set(q))<3:continue
            if n=='hose' and min(vs[x][1] for x in q)>saum+0.035:continue      # unter dem Pullover braucht es keine Hose
            F.append(q);FU+= [(U[2*x],U[2*x+1]) for x in a]
        me=bpy.data.meshes.new(n);me.from_pydata(vs,[],F);uv=me.uv_layers.new(name='uv')
        # from_pydata behält Reihenfolge der Ecken
        for i,l in enumerate(uv.data): l.uv=FU[i]
        me.update();ob=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(ob)
        gr=[ob.vertex_groups.new(name=str(j)) for j in range(11)]
        for i,w in enumerate(ws):
            for j,x in enumerate(w):
                if x>0.01: gr[j].add([i],x,'REPLACE')
        z=ZIEL[n]
        if n=='haut' and polo:z+=160
        bpy.context.view_layer.objects.active=ob
        if n=='haut':          # das Gesicht behält mehr Dreiecke als Hände und Hals
            g=ob.vertex_groups.new(name='schon')
            for i,v in enumerate(vs):
                y=v[1]-D['gel']['kopf'][1]
                g.add([i],0.05 if (y>-0.02 and v[2]>D['gel']['kopf'][2]+0.02) else (0.75 if y>-0.02 else 1.0),'REPLACE')
        m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,z/len(F));m.use_collapse_triangulate=True
        if n=='haut':m.vertex_group='schon';m.vertex_group_factor=1.0
        bpy.ops.object.modifier_apply(modifier='d')
        me=ob.data
        if n in('oberteil','hose'):          # Pullover etwas weiter, Hosenbund etwas enger: So schaut nichts durch
            co=[tuple(v.co[a]+v.normal[a]*(0.007 if n=='oberteil' else (-0.012 if v.co[1]>saum-0.03 else 0)) for a in range(3)) for v in me.vertices]
            for v,c in zip(me.vertices,co): v.co=c
        me.calc_loop_triangles();uv=me.uv_layers['uv'].data
        K={};pos=[];uvs=[];wg=[];nor=[];idx=[]
        for t in me.loop_triangles:
            vorn=False
            if n in('haut','augen'):
                k0=D['gel']['kopf'];e=[me.vertices[x].co for x in t.vertices]
                vorn=n=='augen' or (t.normal.z>0.3 and all(-0.03<c.y-k0[1]<0.155 and abs(c.x-k0[0])<0.095 for c in e))
                if n=='haut' and min(c.y-k0[1] for c in e)<0.0 and max(c.z for c in e)<k0[2]+0.045: vorn=False
            for li in t.loops:
                vi=me.loops[li].vertex_index;u=uv[li].uv
                if vorn: c=me.vertices[vi].co;u=(2+(c.x-k0[0]+0.1)/0.2,1-(c.y-k0[1]-0.06+0.1)/0.2)
                k=(vi,round(u[0],3),round(u[1],3))
                if k not in K:
                    K[k]=len(pos);v=me.vertices[vi];pos.append(list(v.co));uvs.append([u[0],u[1]]);no=v.normal.copy()
                    if n in('haut','augen') and v.co[1]>D['gel']['kopf'][1]-0.01:          # weiches Licht auf dem Gesicht: wie auf einem Ei
                        ei=Vector((v.co[0]-D['gel']['kopf'][0],(v.co[1]-D['gel']['kopf'][1]-0.075)*0.6,v.co[2]-D['gel']['kopf'][2]+0.02)).normalized();no=(no*0.22+ei*0.78).normalized()
                    nor.append(list(no))
                    g=sorted([(x.weight,x.group) for x in v.groups if x.group<11],reverse=True)[:3];s=sum(x[0] for x in g) or 1
                    wg.append([[x[1],x[0]/s] for x in g])
                idx.append(K[k])
        aus.append({'name':n,'pos':pos,'uv':uvs,'nor':nor,'w':wg,'idx':idx});print('XX',name,n,len(F),'->',len(idx)//3,'Ecken',len(pos))
    json.dump({'gel':D['gel'],'gs':D['gs'],'teile':aus},open(f'{S}/volk/{name}_leicht.json','w'))
for n in ['frau_dutt','frau_lang','mann','maedchen','junge']: tu(n)
