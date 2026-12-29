// WEST · centimetres, +z up. Angles increase counterclockwise from +x viewed from above.
// Source ids refer to data.js. All unannotated dimensions, gaps, mounts, angles,
// motion vectors and tessellation settings are illustrative drawing choices.
(function(root) {
  const D={
    plasma:{R:250,a:50,k:1.5,delta:.5}, // S1, S3
    vessel:{R:240,r:110,t:6},
    tf:{n:18,ri:124,ro:159,w:24}, // count S3, circular topology S5
    pf:[[325,170],[395,94],[395,-94],[325,-170]],
    lower:{R:234,z:-79,sectors:12,units:38,blocks:35,pitch:1.25,width:1.2,h:2.6}, // S2-S4
    port:{bore:15,neck:16.5,face:440,r:23,t:3,bc:20,holes:12,gasket:.4},
    bolt:{r:.8,len:9,head:1,af:2.4}
  };
  function build(THREE, paint) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const DEG = Math.PI / 180;
    const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
    const radial = (deg) => V(Math.cos(deg * DEG), Math.sin(deg * DEG), 0);
    const toroidal = (deg) => V(-Math.sin(deg * DEG), Math.cos(deg * DEG), 0);
    const rootGroup = new THREE.Group();
    const pieces = [];

    // A basis (columns x, y, z must be right-handed, or faces turn inside out) placed at `o`.
    const basis = (x, y, z, o) => new THREE.Matrix4().makeBasis(x, y, z).setPosition(o);
    const at = (g, m) => g.applyMatrix4(m);
    // Position and normal only, indexed or not, merged into one indexed geometry.
    function merge(list) {
      const pos = [], nor = [], idx = [];
      for (const g of list) {
        const p = g.attributes.position, n = g.attributes.normal, base = pos.length / 3;
        for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
        if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
        else for (let i = 0; i < p.count; i++) idx.push(base + i);
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      out.setIndex(idx);
      out.computeBoundingBox(); out.computeBoundingSphere();
      return out;
    }
    // A closed ring (annulus with optional extra holes) extruded `depth` along local z from z = 0: flanges, tubes,
    // gaskets, coils. Closed solids keep their winding outward, so a back face seen on screen is a cut.
    function ring(rIn, rOut, depth, holes = [], seg = 48) {
      const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const bore = new THREE.Path(); bore.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(bore);
      for (const h of holes) { const p = new THREE.Path(); p.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true); s.holes.push(p); }
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
      g.deleteAttribute('uv');
      return g;
    }
    function hexNut(af, h, r) {
      const R = af / Math.sqrt(3), s = new THREE.Shape();
      for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI * 2; k ? s.lineTo(R * Math.cos(a), R * Math.sin(a)) : s.moveTo(R, 0); }
      const bore = new THREE.Path(); bore.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(bore); // bored, so a bolt fits
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 12 });
      g.deleteAttribute('uv');
      return g;
    }
    // A bolt along local y: head from y = 0 to `head`, shank down to -len.
    function bolt(b) {
      const head = new THREE.CylinderGeometry(b.af / Math.sqrt(3), b.af / Math.sqrt(3), b.head, 6).translate(0, b.head / 2, 0);
      const shank = new THREE.CylinderGeometry(b.r, b.r, b.len, 12).translate(0, -b.len / 2, 0);
      head.deleteAttribute('uv'); shank.deleteAttribute('uv');
      return merge([head, shank]);
    }
    function piece(part, parent, o = {}) {
      const g = new THREE.Group();
      Object.assign(g.userData, { part, label: o.label || null, apart: o.apart || V(0, 0, 0), detach: o.detach || V(0, 0, 0) });
      parent.add(g);
      pieces.push(g);
      return g;
    }
    function tag(pc, m, o) { m.userData.sub = o.sub; m.userData.ex = (o.ex || V(0, 0, 0)).clone(); pc.add(m); return m; }
    const add = (pc, geometry, tone, o) => tag(pc, paint(geometry, tone, { part: pc.userData.part }), o);
    const addInst = (pc, geometry, tone, matrices, o) => tag(pc, paint.instanced(geometry, tone, matrices, { part: pc.userData.part }), o);


    const {R,r,t}=D.vessel, L=D.lower, P=D.port;
    const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
    const shift=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);
    const turn=(a,x=0,z=0)=>new THREE.Matrix4().makeRotationZ(a*DEG).setPosition(radial(a).multiplyScalar(x).add(V(0,0,z)));
    const box=(x,y,z,X=0,Y=0,Z=0)=>new THREE.BoxGeometry(x,y,z).translate(X,Y,Z);
    function station(part,label,angle,dx,dz,lift=0,front=false){
      const parent=new THREE.Group();parent.rotation.z=angle*DEG;rootGroup.add(parent);
      const pc=piece(part,parent,{label,apart:V(dx,0,dz),detach:V(0,0,lift)});
      pc.userData.front=front;return pc;
    }
    const display=(m,mode)=>{m.userData.mode=mode;return m};
    const zone=(a)=>{const q=(a+360)%360;return q>210&&q<330};
    // A solid ring segment, capped at both ends. Profile is a counterclockwise R,Z polygon.
    function arc(profile,start,length,steps=Math.max(2,Math.ceil(length/3))){
      const p=profile.map(([x,z])=>new THREE.Vector2(x,z)),n=p.length;
      const pos=[],ix=[],point=(v,a)=>pos.push(v.x*Math.cos(a*DEG),v.x*Math.sin(a*DEG),v.y);
      for(let j=0;j<n;j++){
        const base=pos.length/3;
        for(let k=0;k<=steps;k++){
          const a=start+length*k/steps,b=base+2*k;
          point(p[j],a);point(p[(j+1)%n],a);
          if(k<steps)ix.push(b,b+2,b+1,b+1,b+2,b+3);
        }
      }
      if(length<360)for(const end of [0,1]){
        const base=pos.length/3;p.forEach(v=>point(v,start+length*end));
        for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(p,[]))ix.push(base+a,base+(end?c:b),base+(end?b:c));
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setIndex(ix);g.computeVertexNormals();return g;
    }
    const band=(x,w,z,h,b=.6)=>[[x-w/2+b,z-h/2],[x+w/2-b,z-h/2],[x+w/2,z-h/2+b],[x+w/2,z+h/2-b],[x+w/2-b,z+h/2],[x-w/2+b,z+h/2],[x-w/2,z+h/2-b],[x-w/2,z-h/2+b]];
    function split(pc,profile,tone,sub){
      display(add(pc,arc(profile,-30,240),tone,{sub}),'back');
      display(add(pc,arc(profile,210,120),tone,{sub}),'front');
    }
    // Smooth D section with the published elongation and triangularity.
    const pl=station('plasma','Confined volume',0,0,0,8);
    const {R:R0,a,k,delta}=D.plasma;
    const plasma=arc(seq(80,j=>{const b=j*Math.PI/40;return [R0+a*Math.cos(b+Math.asin(delta)*Math.sin(b)),k*a*Math.sin(b)]}),0,360,144);
    const norm=plasma.attributes.normal;
    for(let j=0;j<80;j++)for(let m=0;m<145;m++){
      const n=j*290+2*m+1,o=((j+1)%80)*290+2*m;
      const v=new THREE.Vector3().fromBufferAttribute(norm,n).add(new THREE.Vector3().fromBufferAttribute(norm,o)).normalize();
      for(const h of [n,o])norm.setXYZ(h,v.x,v.y,v.z);
    }
    add(pl,plasma,'plasma',{sub:'Plasma boundary'});

    // Vacuum shell. Map a perforated planar patch onto the outboard torus, so
    // the port bore passes all the way through at each of the six stations.
    const wall=station('vessel','Vacuum boundary',0,0,225,12);
    function wallBay(){
      const half=30*DEG,span=32*DEG,w=(R+r)*half,h=r*span;
      const sh=new THREE.Shape();
      for(let j=0;j<4;j++)for(let i=0;i<20;i++){
        const f=i/10-1, x=[f,1,-f,-1][j]*w, y=[-1,f,1,-f][j]*h;
        if(!i&&!j)sh.moveTo(x,y);else sh.lineTo(x,y);
      }
      sh.closePath();
      const cut=new THREE.Path();cut.absarc(0,0,P.neck,0,2*Math.PI,true);sh.holes.push(cut);
      const patch=new THREE.ExtrudeGeometry(sh,{depth:t,curveSegments:20,bevelEnabled:false});
      const pos=patch.attributes.position;
      for(let j=0;j<pos.count;j++){
        const th=pos.getX(j)/(R+r),ph=pos.getY(j)/r,rr=r+pos.getZ(j),rho=R+rr*Math.cos(ph);
        if(Math.abs(Math.hypot(pos.getX(j),pos.getY(j))-P.neck)<.001){
          const y=pos.getX(j),z=pos.getY(j);
          pos.setXYZ(j,Math.sqrt((R+Math.sqrt(rr*rr-z*z))**2-y*y),y,z);
        }else pos.setXYZ(j,rho*Math.cos(th),rho*Math.sin(th),rr*Math.sin(ph));
      }
      patch.computeVertexNormals();
      const rim=seq(65,j=>span+(Math.PI-span)*j/32);
      const points=(a,q)=>[R+q*Math.cos(a),q*Math.sin(a)];
      return merge([arc([...rim.map(a=>points(a,r+t)),...rim.reverse().map(a=>points(a,r))],-30,60),patch]);
    }
    const bay=wallBay();
    for(let j=0;j<6;j++){
      const angle=j*60;
      display(add(wall,bay.clone().rotateZ(angle*DEG),'steel',{sub:'Vessel wall'}),zone(angle)?'front':'back');
    }
    // Circular TF cases, with the winding band visible between the two side rails.
    const C=D.tf;
    const wheel=(a,b,w,off=0)=>arc(band((a+b)/2,b-a,off,w,Math.min(.8,w/4)),0,360,96).rotateX(Math.PI/2).translate(R,0,0);
    const rails=merge([wheel(C.ri,130,C.w),wheel(153,C.ro,C.w),
      ...[-1,1].flatMap(sign=>[wheel(130,131,1.8,sign*10),wheel(152,153,1.8,sign*10)])]);
    const winding=merge([wheel(130,153,18),...seq(5,j=>wheel(132+j*4,135.6+j*4,19))]);
    const plates=merge([box(4,26,12,159),box(8,21,6,165)]);
    const clips=seq(20,j=>new THREE.Matrix4().makeRotationY((j*18+9)*DEG).setPosition(R,0,0));
    for(let j=0;j<C.n;j++){
      const q=10+360*j/C.n,pc=station('coils','Coil at '+q+'°',q,160,20,20,zone(q));
      add(pc,rails,'blue',{sub:'Coil case'});add(pc,winding,'bronze',{sub:'Winding pack'});
      addInst(pc,plates,'steel2',clips,{sub:'Coil case'});
    }
    D.pf.forEach(([x,z],j)=>{
      const pc=station('pf',(z>0?'Upper ':'Lower ')+(x>350?'outer':'inner')+' band',0,0,Math.sign(z)*(x>350?195:245),Math.sign(z)*14);
      for(let k=0;k<4;k++)split(pc,band(x,24,z+(k-1.5)*5,4.85,.65),k%2?'copper':'bronze','Copper turns');
      for(const s of [-1,1])split(pc,band(x,26,z+s*11.4,2.7), 'steel2','Copper turns');
    });
    const center=station('central','Machine axis',0,0,264,16);
    add(center,merge(seq(26,j=>arc(band(53,21,(j-12.5)*14,13.7,1),0,360,72))),'copper',{sub:'Primary stack'});
    add(center,merge([-1,1].flatMap(sign=>[arc(band(52,30,sign*186,8),0,360),arc(band(51,23,sign*193,6),0,360)])),'steel',{sub:'Primary stack'});
    addInst(center,box(4,5,364),'steel2',seq(12,j=>turn(j*30,65)),{sub:'Primary stack'});
    for(const sign of [-1,1]){
      const pc=station('divCoils',sign>0?'Upper winding':'Lower winding',0,0,sign*148,sign*8);
      for(let j=0;j<3;j++){
        const prof=band(234,40,sign*(95+j*3.6),3.5);
        if(sign>0)split(pc,prof,'gold','Divertor winding');else add(pc,arc(prof,0,360),'gold',{sub:'Divertor winding'});
      }
    }
    function tiles(id,sub,x,z,w,h,n,tone,dz){
      const pc=station(id,id==='upper'?'Ceiling target':'Outboard lip',0,0,dz,Math.sign(dz)*8);
      for(const front of [false,true]){
        const angles=seq(n,j=>(j+.5)*360/n).filter(a=>zone(a)===front);
        const tile=arc(band(x,w,z,h),0,360/n-.14,2);
        display(addInst(pc,tile,tone,angles.map(q=>turn(q-180/n)),{sub}),front?'front':'back');
      }
    }
    tiles('upper','Coated tiles',234,84,54,10,120,'steel2',110);
    tiles('baffle','Baffle panels',287,-68,35,10,120,'teal',-103);
    for(let j=0;j<6;j++){
      const q=j*60,pc=station('bumpers','Inboard at '+q+'°',q,-32,45,6);
      addInst(pc,arc(band(181,9,0,8),-10,20),'graphite',seq(14,i=>shift(0,0,8.35*(i-6.5))),{sub:'Bumper tiles'});
    }
    for(const [j,q] of [10,50,90,130,170].entries()){
      const pc=station('rf',(j<3?'ICRH':'LHCD')+' at '+q+'°',q,140,-35,7);
      const sub='Antenna face';
      add(pc,box(14,48,90,324),'graphite',{sub});
      addInst(pc,box(4,46,2),'gold',seq(18,i=>shift(315,0,5*i-42.5)),{sub});
      if(j>=3)addInst(pc,box(2,2,88),'steel',seq(9,i=>shift(312,5*i-20,0)),{sub});
    }

    // Illustrative flat-seal viewing joints. Shaft length 90 mm spans the
    // 64 mm stack, 13 mm nut and 13 mm of projection.
    const holes=seq(P.holes,j=>({x:P.bc*Math.cos(j*Math.PI/6),y:P.bc*Math.sin(j*Math.PI/6),r:.92}));
    const axial=(g,x)=>at(g,basis(Y,Z,X,V(x,0,0)));
    const f=P.face,b=f+P.gasket,base=R+r-1.6;
    const pipe=axial(ring(P.bore,P.neck,f-P.t-base),base);
    const pts=pipe.attributes.position;
    for(let i=0;i<pts.count;i++)if(pts.getX(i)<base+.01)
      pts.setX(i,Math.sqrt((R+Math.sqrt(r*r-pts.getZ(i)**2))**2-pts.getY(i)**2));
    pipe.computeVertexNormals();
    const neck=merge([pipe,axial(ring(P.bore,P.r,P.t,holes,16),f-P.t),
      ...seq(3,j=>axial(ring(P.neck,18,1.4,[],20),f-11-3*j))]);
    const carrier=axial(ring(P.bore,P.r,P.t,holes,16),b);
    const pane=new THREE.CylinderGeometry(P.bore,P.bore,1.8,56).rotateZ(-Math.PI/2).translate(b+1.5,0,0);
    const seal=axial(ring(15.1,18,P.gasket),f);
    const screw=bolt(D.bolt).rotateZ(-Math.PI/2);
    const nut=hexNut(2.4,1.3,.81).rotateY(Math.PI/2);
    for(let j=0;j<6;j++){
      const q=60*j,pc=station('ports','Window at '+q+'°',q,243,0,8,zone(q));
      add(pc,neck,'steel',{sub:'Port neck'});
      const frame={sub:'Window and flange',ex:V(32,0,0)};
      add(pc,carrier,'steel2',frame);add(pc,pane,'glass',frame);
      add(pc,seal,'copper',{sub:'Gasket',ex:V(16,0,0)});
      addInst(pc,screw,'bolt',holes.map(h=>shift(b+P.t,h.x,h.y)),{sub:'12 bolts',ex:V(64,0,0)});
      addInst(pc,nut,'bolt',holes.map(h=>shift(f-P.t-1.3,h.x,h.y)),{sub:'12 nuts',ex:V(-15,0,0)});
    }

    // One 30° sector. Instancing keeps all 15,960 blocks addressable without
    // duplicating the vertices. Only a selected PFU needs the bored solids.
    const pitch=360/(L.sectors*L.units);
    const angleOf=j=>(j-(L.units-1)/2)*pitch;
    const centres=seq(L.blocks,h=>L.R+(h-17)*L.pitch);
    const matrices=seq(L.units,j=>centres.map(x=>turn(angleOf(j),x,L.z))).flat();
    // Array LOD renders only the exterior envelope. Switch to true bores at PFU scale.
    const tile=box(L.width,1,L.h);
    matrices.forEach((m,j)=>m.scale(V(1,centres[j%35]*pitch*DEG-.05,1)));
    const plate=arc(band(L.R,60,L.z-8,4),-14.94,29.88,16);
    const water=merge([-1,1].map(s=>arc(band(L.R+26.2*s,8,L.z-2.6,6.8),-14.92,29.84,16)));
    const feet=merge([-1,1].map(s=>box(6,1.8,4.7,L.R+s*14,0,L.z-3.65)));
    const rows=seq(L.units,j=>turn(angleOf(j)));
    const tube=merge([-1,1].map(s=>axial(ring(.6,.75,.35,[],16),L.R+s*22.025-.175).translate(0,0,L.z)));
    const sleeve=axial(ring(.75,.85,L.width,[],16),-.6);
    // A cut along the tube axis exposes progressively deeper bonded layers.
    function bored(half){
      const shape=new THREE.Shape();
      if(!half){
        shape.moveTo(-1.6,-1.3);shape.lineTo(1.6,-1.3);shape.lineTo(1.6,1.3);shape.lineTo(-1.6,1.3);shape.closePath();
        const hole=new THREE.Path();hole.absarc(0,0,.85,0,Math.PI*2,true);shape.holes.push(hole);
      }else{
        shape.moveTo(-1.6,0);shape.lineTo(-1.6,-1.3);shape.lineTo(1.6,-1.3);shape.lineTo(1.6,0);shape.lineTo(.85,0);
        shape.absarc(0,0,.85,0,-Math.PI,true);shape.closePath();
      }
      return axial(new THREE.ExtrudeGeometry(shape,{depth:L.width,curveSegments:16,bevelEnabled:false}),-.6);
    }
    const halfRing=(ri,ro,len)=>arc(band((ri+ro)/2,ro-ri,0,len,.003),180,180,32).applyMatrix4(basis(Y,Z,X,V(0,0,0)));
    const whole=bored(false),half=bored(true),halfSleeve=halfRing(.75,.85,L.width);
    const splitTube=merge([axial(ring(.6,.75,21,[],16),L.R-22.2),halfRing(.6,.75,23.4).translate(L.R+10.5,0,0)]).translate(0,0,L.z);
    const tapeG=new THREE.BoxGeometry(44.4,1.1,.07,240,1,1),v=tapeG.attributes.position;
    for(let j=0;j<v.count;j++){
      const x=v.getX(j),y=v.getY(j),z=v.getZ(j),q=x*Math.PI/3;
      v.setXYZ(j,x+L.R,y*Math.cos(q)-z*Math.sin(q),L.z+y*Math.sin(q)+z*Math.cos(q));
    }
    tapeG.computeVertexNormals();
    for(let j=0;j<L.sectors;j++){
      const q=30*j,pc=station('lower','Sector at '+q+'°',q,72,-148,10);
      const lift=V(0,0,42),opt=sub=>({sub,ex:lift});
      display(addInst(pc,tile,'arrayTile',matrices,opt('Tungsten monoblocks')),'array').userData.perUnit=L.blocks;
      addInst(pc,feet,'steel2',rows,{sub:'Steel attachments'});
      add(pc,water,'teal',opt('Water boxes'));
      add(pc,plate,'steel',{sub:'Support plate',ex:V(0,0,-28)});
      display(addInst(pc,tube,'copper',rows,opt('Cooling tube')),'array');
      const detail=(g,tone,sub,list)=>display(addInst(pc,g,tone,list,opt(sub)),'unit');
      const points=centres.map(x=>shift(x,0,L.z));
      detail(whole,'tungsten','Tungsten monoblocks',points.slice(0,9));
      detail(half,'tungsten','Tungsten monoblocks',points.slice(9));
      detail(sleeve,'gold','Copper interlayer',points.slice(0,17));
      detail(halfSleeve,'gold','Copper interlayer',points.slice(17));
      detail(splitTube,'copper','Cooling tube',[shift(0,0,0)]);
      detail(tapeG,'teal','Twisted tape',[shift(0,0,0)]);
    }
    // Drop degenerate triangles at closed paths, once per shared buffer.
    const cleaned=new Set(),a0=new THREE.Vector3(),a1=a0.clone(),a2=a0.clone();
    rootGroup.traverse(m=>{
      if(!m.isMesh||cleaned.has(m.geometry))return;
      const g=m.geometry,p=g.attributes.position,ix=g.index?.array,out=[];
      cleaned.add(g);
      for(let j=0;j<(ix?.length??p.count);j+=3){
        const x=ix?ix[j]:j,y=ix?ix[j+1]:j+1,z=ix?ix[j+2]:j+2;
        a0.fromBufferAttribute(p,x);a1.fromBufferAttribute(p,y).sub(a0);a2.fromBufferAttribute(p,z).sub(a0);
        const area=a1.lengthSq()*a2.lengthSq();
        if(area-a1.dot(a2)**2>area*1e-9)out.push(x,y,z);
      }
      if(out.length!==(ix?.length??p.count))g.setIndex(out);
    });
    // One plasma-facing unit (PFU), cut open: the unit view of the frame.
    const unit={part:'lower',count:L.units,home:19,name:'PFU',back:'Sector',button:'Inside a PFU',angleOf,
      subs:['Tungsten monoblocks','Copper interlayer','Cooling tube','Twisted tape'],only:['Copper interlayer','Twisted tape'],
      note:'Longitudinal cutaway. The tungsten, soft copper and cooling tube stay bonded. Select a layer to read its sheet.',
      hint:['Select a sector, then a row of blocks to inspect its cooling channel.','Pick a row of blocks for its PFU cutaway.']};
    return {root:rootGroup,pieces,unit};
  }
  root.MachineGeometry={build,D};
})(globalThis);
