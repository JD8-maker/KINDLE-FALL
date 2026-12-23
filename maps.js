// Six grounded arenas. Every texture, sky and model is generated here in code; no image files.
import * as X from './gfx.js';
const T=X.T,V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2,sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;

// ---------- tileable noise ----------
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,982451653)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function vn(x,y,p,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),m=i=>((i%p)+p)%p,a=hash(m(xi),m(yi),s),b=hash(m(xi+1),m(yi),s),c=hash(m(xi),m(yi+1),s),d=hash(m(xi+1),m(yi+1),s);return lerp(lerp(a,b,u),lerp(c,d,u),v)}
const fbm=(u,v,base,oct,s)=>{let t=0,a=.5,n=0;for(let o=0;o<oct;o++){const f=base<<o;t+=a*vn(u*f,v*f,f,s+o*17);n+=a;a*=.5}return t/n};
const wn=(x,z,s=1)=>{let t=0,a=.5;for(let o=0;o<4;o++){t+=a*vn(x*(1<<o),z*(1<<o),1e6,s+o);a*=.5}return t/.9375}; // world noise, not tiled

// ---------- material maker: height -> colour map + normal map ----------
const cache={};
function surf(key,N,h,col,{rough=.85,metal=0,nstr=2,emit=null}={}){
  if(cache[key])return cache[key];const H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=h(x/N,y/N);
  const mk=f=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,o=f(x,y,H[i],i);im.data.set([o[0],o[1],o[2],255],i*4)}g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
  const map=mk((x,y,v)=>col(v,x/N,y/N));map.colorSpace=T.SRGBColorSpace;
  const normal=mk((x,y)=>{const at=(a,b)=>H[((b+N)%N)*N+(a+N)%N],dx=(at(x-1,y)-at(x+1,y))*nstr*N/64,dy=(at(x,y-1)-at(x,y+1))*nstr*N/64,l=Math.hypot(dx,dy,1);return[(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255]});
  const em=emit?mk((x,y,v)=>emit(v,x/N,y/N)):null;if(em)em.colorSpace=T.SRGBColorSpace;
  return cache[key]={map,normal,em,rough,metal}}
const C=(hex,k=1)=>{const c=new T.Color(hex);return[c.r*255*k,c.g*255*k,c.b*255*k]},mixc=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function mat(s,rep=1,o={}){const r=t=>{if(!t)return t;const c=t.clone();c.repeat.set(rep,rep*(o.ry||1));c.needsUpdate=true;return c};const m=new T.MeshStandardMaterial({map:r(s.map),normalMap:r(s.normal),roughness:s.rough,metalness:s.metal,emissiveMap:r(s.em),emissive:s.em?new T.Color('#fff'):new T.Color('#000'),emissiveIntensity:o.ei??1,...(o.extra||{})});m.normalScale.set(o.ns??1,o.ns??1);return m}
const S={ // the surfaces
  sand:()=>surf('sand',512,(u,v)=>{const n=fbm(u,v,4,5,3);return .55*n+.45*(.5+.5*Math.sin((u*28+v*9+n*5)*TAU/2))*.35},v=>mixc(C('#c99a62'),C('#ecd0a0'),v),{rough:.95,nstr:1.2}),
  stone:()=>surf('stone',256,(u,v)=>{const s=Math.abs(Math.sin((v*9+fbm(u,v,2,3,5)*1.4)*Math.PI));return .6*fbm(u,v,4,5,9)+.4*s},v=>mixc(C('#9a6f4a'),C('#d9b588'),v),{rough:.9,nstr:2.2}),
  plaster:()=>surf('plaster',256,(u,v)=>fbm(u,v,3,5,21),v=>mixc(C('#c8a67e'),C('#e8d4b0'),v*v),{rough:.95,nstr:1.4}),
  cloth:()=>surf('cloth',128,(u,v)=>.5+.25*Math.sin(u*TAU*32)+.25*Math.sin(v*TAU*32),v=>C('#f2efe6',.8+v*.2),{rough:1,nstr:.6}),
  snow:()=>surf('snow',512,(u,v)=>fbm(u,v,4,6,31),(v,u,w)=>{const s=hash((u*512)|0,(w*512)|0,7)>.997?1.15:1;return C('#e9f1f8',(.86+v*.14)*s)},{rough:.7,nstr:1.1}),
  ice:()=>surf('ice',256,(u,v)=>{const c=Math.abs(fbm(u,v,3,4,41)-.5)<.02?0:1;return fbm(u,v,2,4,43)*.7+c*.3},v=>mixc(C('#5c8fb0'),C('#cfe6f2'),v),{rough:.18,nstr:1.5}),
  steel:()=>surf('steel',256,(u,v)=>{const g=(u*4%1<.012||v*2%1<.01)?0:1,r=fbm(u,v,8,3,51);return g*.8+r*.2},(v,u,w)=>{const rust=sm(.62,.8,fbm(u,w,3,4,53));return mixc(C('#7c838b',.8+v*.2),C('#7a4a2e'),rust*.5)},{rough:.45,metal:.75,nstr:3}),
  deck:()=>surf('deck',512,(u,v)=>{const g=(u*8%1<.01||v*8%1<.01)?0:1,b=((u*8|0)+(v*8|0))%2,ri=(Math.sin(u*TAU*64)>.6&&b)?.15:0;return g*.75+ri+fbm(u,v,8,3,61)*.1},(v,u,w)=>{const st=sm(.55,.75,fbm(u,w,2,4,63));return mixc(C('#5d646c',.75+v*.3),C('#2e2a28'),st*.6)},{rough:.5,metal:.8,nstr:3}),
  basalt:()=>surf('basalt',512,(u,v)=>{const n=fbm(u,v,4,5,71),c=Math.abs(fbm(u,v,3,4,73)-.5);return n*.7+sm(0,.04,c)*.3},v=>mixc(C('#2c2426'),C('#625250'),v),{rough:.8,nstr:2.5,emit:(v,u,w)=>{const c=Math.abs(fbm(u,w,3,4,73)-.5);const k=1-sm(.0,.025,c);return C('#ff5a14',k*k)}}),
  lava:()=>surf('lava',256,(u,v)=>fbm(u,v,3,5,81),v=>mixc(C('#2a0a04'),C('#5a1806'),v),{rough:.6,nstr:2,emit:v=>{const k=sm(.35,.75,v);return mixc(C('#7a1500'),C('#ffb040'),k).map(x=>x*(.3+k))}}),
  mud:()=>surf('mud',512,(u,v)=>fbm(u,v,4,6,91),(v,u,w)=>{const m=sm(.45,.7,fbm(u,w,2,4,93));return mixc(mixc(C('#2f2a1e'),C('#4a4230'),v),C('#46572e'),m*.7)},{rough:.85,nstr:2}),
  moss:()=>surf('moss',256,(u,v)=>{const s=Math.abs(Math.sin((v*6+fbm(u,v,2,3,95))*Math.PI));return fbm(u,v,4,5,97)*.6+s*.4},(v,u,w)=>{const m=sm(.4,.65,fbm(u,w,3,4,99));return mixc(mixc(C('#4c4a42'),C('#7a776a'),v),C('#3f5a26'),m)},{rough:.95,nstr:2.4}),
  bark:()=>surf('bark',256,(u,v)=>{const r=Math.abs(Math.sin((u*14+fbm(u,v,2,4,101)*2)*Math.PI));return r*.7+fbm(u,v,8,3,103)*.3},v=>mixc(C('#2c1f16'),C('#6a5240'),v),{rough:.95,nstr:3}),
  planks:()=>surf('planks',512,(u,v)=>{const row=Math.floor(v*10),gap=(v*10%1)<.04?0:1,seam=((u*2+hash(row,0,5))%1)<.006?0:1,grain=fbm(u*.25,v*4,4,4,107+row);return gap*seam*(.55+grain*.45)},(v,u,w)=>{const row=Math.floor(w*10);return mixc(C('#3a2618'),C('#8a6440'),v).map(x=>x*(.85+hash(row,1,9)*.3))},{rough:.8,nstr:2.2}),
  leaves:()=>surf('leaves',256,(u,v)=>fbm(u,v,6,4,111),v=>mixc(C('#1e3a16'),C('#5c8a2e'),v),{rough:.9,nstr:1.5})};

// ---------- sky: a painted dome (gradient, sun, clouds), also used for reflections ----------
function sky(o){const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H);
  const se=o.sunEl,sa=o.sunAz,sun=V(-Math.cos(sa)*Math.cos(se),Math.sin(se),Math.sin(sa)*Math.cos(se)),top=new T.Color(o.top),mid=new T.Color(o.mid),hor=new T.Color(o.hor),gr=new T.Color(o.ground),sc=new T.Color(o.sunCol),cc=new T.Color(o.cloud||'#ffffff'),k=new T.Color(),d=V(0,0,0);
  for(let y=0;y<H;y++){const el=Math.PI/2-y/H*Math.PI,ce=Math.cos(el),s=Math.sin(el);for(let x=0;x<W;x++){const ph=x/W*TAU;d.set(-Math.cos(ph)*ce,s,Math.sin(ph)*ce);
    if(s>=0){k.copy(hor).lerp(mid,sm(0,.25,s)).lerp(top,sm(.2,.9,s))}else k.copy(hor).lerp(gr,sm(0,.12,-s));
    const a=Math.max(0,d.dot(sun));k.lerp(sc,Math.pow(a,8)*.35*(o.glow??1));
    if(o.clouds&&s>.015){const px=d.x/(s+.08)*o.cs,pz=d.z/(s+.08)*o.cs,n=wn(px,pz,o.seed||5),den=sm(o.clouds,o.clouds+.25,n)*sm(.015,.12,s);if(den>0){const lit=cc.clone().lerp(sc,Math.pow(a,3)*.6).multiplyScalar(.75+.35*n);k.lerp(lit,den*.92)}}
    const sd=Math.pow(a,1800)*4+Math.pow(a,180)*.6;k.r+=sc.r*sd;k.g+=sc.g*sd;k.b+=sc.b*sd;const i=(y*W+x)*4;im.data[i]=Math.min(255,k.r*255);im.data[i+1]=Math.min(255,k.g*255);im.data[i+2]=Math.min(255,k.b*255);im.data[i+3]=255}}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.SphereGeometry(180,48,24),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-2;return{m,sun}}

// ---------- terrain: flat where you fight, shaped beyond ----------
function ground(material,h,size=260,seg=180){const g=new T.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);p.setY(i,h(x,z,r))}g.computeVertexNormals();const m=new T.Mesh(g,material);m.receiveShadow=true;return m}
function weather(n,col,size,spread,fall,drift){const g=new T.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*spread;p[i*3+1]=Math.random()*spread*.5;p[i*3+2]=(Math.random()-.5)*spread}g.setAttribute('position',new T.BufferAttribute(p,3));
  const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');x.fillStyle=gr;x.fillRect(0,0,32,32);
  const pts=new T.Points(g,new T.PointsMaterial({color:col,size,map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.85,blending:T.NormalBlending}));pts.frustumCulled=false;
  pts.tick=(dt,cam)=>{for(let i=0;i<n;i++){let x=p[i*3]+drift.x*dt+Math.sin(i+performance.now()*.001)*drift.w*dt,y=p[i*3+1]-fall*dt,z=p[i*3+2]+drift.z*dt;const h=spread/2;if(x-cam.x>h)x-=spread;if(x-cam.x<-h)x+=spread;if(z-cam.z>h)z-=spread;if(z-cam.z<-h)z+=spread;if(y<0)y+=spread*.5;if(y>spread*.5)y-=spread*.5;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z}g.attributes.position.needsUpdate=true};return pts}
const mesh=(geo,m,x=0,y=0,z=0,ry=0,cast=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=cast;o.receiveShadow=true;return o};
const ring=(n,r0,r1,f,seed=1)=>{const rr=(i,k)=>hash(i,k,seed);for(let i=0;i<n;i++){const a=i/n*TAU+rr(i,1)*.4,r=lerp(r0,r1,rr(i,2));f(Math.cos(a)*r,Math.sin(a)*r,a,i,rr(i,3))}};
// a cylinder-ish building with a flat roof, parapet and a dark doorway, facing the centre
function house(G,m,x,z,w,h,d,trim){const a=Math.atan2(-x,-z),b=mesh(new T.BoxGeometry(w,h,d),m,x,h/2,z,a);G.add(b);const p=mesh(new T.BoxGeometry(w+.2,.25,d+.2),trim,x,h+.12,z,a);G.add(p);const door=mesh(new T.BoxGeometry(.9,1.8,.05),new T.MeshStandardMaterial({color:'#120c08',roughness:1}),0,0,0,0,false);door.position.set(x+Math.sin(a)*(d/2+.03),.9,z+Math.cos(a)*(d/2+.03));door.rotation.y=a;G.add(door);return b}

export const MAPS={
  bazaar:{n:'Saltreach Bazaar',sub:'A walled desert market at the hottest hour',fog:'#e3c79c',fd:[30,170]},
  rime:{n:'Rime Station',sub:'A research outpost in a blizzard',fog:'#cfdbe6',fd:[8,75]},
  stratos:{n:'Stratos Deck',sub:'A refinery platform above the clouds',fog:'#f0b8a0',fd:[60,240]},
  cinder:{n:'Cinder Foundry',sub:'Steelworks on a river of lava',fog:'#4a1e14',fd:[18,110]},
  mire:{n:'Blackwater Mire',sub:'Drowned ruins in a green fog',fog:'#7d8a6c',fd:[8,60]},
  highbough:{n:'Highbough',sub:'A plank deck in the crown of giant trees',fog:'#9fb7a2',fd:[20,110]}};

export function makeArena(id,R){
  const G=new T.Group(),obs=[],upd=[],M={...MAPS[id]},add=(...o)=>{G.add(...o);return o[0]},block=(x,z,r)=>obs.push({x,z,r});let sk,sun,hemi,fill;
  const light=(col,i,skyc,grc,hi)=>{sun=new T.DirectionalLight(col,i);sun.position.copy(sk.sun).multiplyScalar(30);sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:80});sun.shadow.bias=-.0015;sun.shadow.normalBias=.03;hemi=new T.HemisphereLight(skyc,grc,hi);G.add(sun,sun.target,hemi)};
  if(id==='bazaar'){sk=sky({top:'#2f6fb5',mid:'#7fb0d8',hor:'#f2dcb4',ground:'#c9a070',sunCol:'#fff1d0',sunEl:.95,sunAz:2.4,clouds:.62,cs:.9,glow:.6});add(sk.m);light('#fff0d2',3.2,'#a8c8e8','#c89a60',1.1);
    const sand=mat(S.sand(),40);add(ground(sand,(x,z,r)=>sm(14,30,r)*(wn(x*.025,z*.025,4)*14+Math.sin(x*.05+wn(x*.01,z*.01)*6)*2.5)-sm(13.6,14.2,r)*0+(r<13.6?0:0)));
    const wall=mat(S.stone(),2),pl=mat(S.plaster(),1.5),trim=mat(S.stone(),1,{ns:1.5}),cl=new T.MeshStandardMaterial({map:mat(S.cloth(),2).map,normalMap:S.cloth().normal,roughness:1,side:T.DoubleSide,color:'#b0402a'});
    ring(16,16,19,(x,z,a,i,r)=>house(G,i%3?pl:wall,x,z,3+r*2,3+r*3.5,3+r,trim),11);ring(10,21,26,(x,z,a,i,r)=>house(G,pl,x,z,4+r*2,5+r*5,4,trim),13);
    ring(8,13.7,13.7,(x,z,a,i)=>{const w=mesh(new T.BoxGeometry(5.2,2.2,.8),wall,x,1.1,z,-a+Math.PI/2);G.add(w)},3);
    const awn=[[6.5,0],[6.5,2.1],[7.5,4.2]];awn.forEach(([r,a],i)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;for(const s of[-1,1])for(const t of[-1,1])add(mesh(new T.CylinderGeometry(.05,.05,2.6,6),trim,x+s*1.1,1.3,z+t*.9));const c=mesh(new T.PlaneGeometry(2.6,2.2,6,6),cl,x,2.6,z,a);c.rotation.x=-Math.PI/2+.12;c.material=cl.clone();c.material.color.set(['#b0402a','#2a6a8a','#c9902a'][i]);G.add(c);
      const crate=mat(S.planks(),.5);for(let k=0;k<3;k++)add(mesh(new T.BoxGeometry(.7,.6,.7),crate,x+(k-1)*.8,.3,z+(k%2)*.3-.2,k));block(x,z,1.3)});
    for(let i=0;i<5;i++){const a=i/5*TAU+1,r=4.2+(i%2)*4,x=Math.cos(a)*r,z=Math.sin(a)*r;if(awn.some(([rr,aa])=>Math.hypot(Math.cos(aa)*rr-x,Math.sin(aa)*rr-z)<2.4))continue;const p=mesh(new T.CylinderGeometry(.45,.6,2.2,10),wall,x,1.1,z);G.add(p);add(mesh(new T.CylinderGeometry(.62,.62,.25,10),trim,x,2.3,z));block(x,z,.7)}
    const wx=weather(500,'#e8cfa0',.09,40,.2,{x:2.6,z:.6,w:.4});add(wx);upd.push((dt,c)=>wx.tick(dt,c))}
  else if(id==='rime'){sk=sky({top:'#8ea3b8',mid:'#b9c7d4',hor:'#e2e8ee',ground:'#dfe6ec',sunCol:'#f4f6ff',sunEl:.35,sunAz:1.2,clouds:.3,cs:.6,cloud:'#d8e0e8',glow:.3});add(sk.m);light('#e8f0ff',1.6,'#c8d6e6','#9fb0c0',1.6);
    const snow=mat(S.snow(),36),ice=mat(S.ice(),2),steel=mat(S.steel(),1.5),win=new T.MeshStandardMaterial({color:'#1a1a1a',emissive:'#ffc878',emissiveIntensity:1.6});
    add(ground(snow,(x,z,r)=>sm(14,24,r)*(wn(x*.03,z*.03,8)*10)+sm(30,80,r)*Math.pow(wn(x*.012,z*.012,9),2)*55+(r<13.5?wn(x*.3,z*.3,10)*.06:0)));
    ring(7,17,24,(x,z,a,i,r)=>{const c=mesh(new T.DodecahedronGeometry(2.5+r*3,1),ice,x,1+r,z,r*3);c.scale.y=1.5+r;G.add(c)},21);
    ring(4,15.5,15.5,(x,z,a,i)=>{const ang=Math.atan2(-x,-z),b=mesh(new T.CylinderGeometry(1.6,1.6,6,16,1,false,0,Math.PI),steel,x,1.6,z,ang);b.rotation.z=Math.PI/2;b.rotation.order='YZX';G.add(b);for(let k=-1;k<=1;k++){const w=mesh(new T.BoxGeometry(.6,.35,.05),win,x+Math.sin(ang)*1.62+Math.cos(ang)*k*1.6,2.2,z+Math.cos(ang)*1.62-Math.sin(ang)*k*1.6,ang,false);G.add(w)}},31);
    const mast=new T.Group();mast.add(mesh(new T.CylinderGeometry(.12,.2,9,8),steel,0,4.5,0));const dish=mesh(new T.SphereGeometry(1.8,20,8,0,TAU,0,.9),steel,0,8.4,0);dish.rotation.x=-1;mast.add(dish);mast.position.set(-11,0,-9);G.add(mast);upd.push(dt=>dish.rotation.z+=dt*.2);
    const crate=mat(S.steel(),.6);[[5,1.2],[6.5,3],[5.5,4.6],[8,5.7]].forEach(([r,a])=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;add(mesh(new T.BoxGeometry(2.4,1.3,1.2),crate,x,.65,z,a));add(mesh(new T.BoxGeometry(1.2,1.2,1.2),crate,x+.3,1.9,z,a+.4));block(x,z,1.3)});
    [[3.5,-.5],[9.5,-1.6],[9,2.4]].forEach(([r,a])=>{const x=Math.cos(a)*r,z=Math.sin(a)*r,c=mesh(new T.DodecahedronGeometry(1,1),ice,x,.6,z,a);c.scale.set(1.2,1.4,1);G.add(c);block(x,z,1.1)});
    const wx=weather(1400,'#ffffff',.07,34,2.2,{x:-3,z:1.4,w:1});add(wx);upd.push((dt,c)=>wx.tick(dt,c))}
  else if(id==='stratos'){sk=sky({top:'#3a3f78',mid:'#c67a8a',hor:'#ffc08a',ground:'#f0b090',sunCol:'#ffd8a8',sunEl:.12,sunAz:.4,clouds:.5,cs:1.6,cloud:'#ffd4c0',glow:1.4});add(sk.m);light('#ffcfa0',2.6,'#9a8ac8','#e8a080',1);
    const deck=mat(S.deck(),7),steel=mat(S.steel(),2),glass=new T.MeshStandardMaterial({color:'#28324a',roughness:.08,metalness:.9}),lamp=new T.MeshStandardMaterial({color:'#000',emissive:'#ffb060',emissiveIntensity:2});
    const plate=mesh(new T.CylinderGeometry(14.5,13,1.2,10),deck,0,-.6,0,0);plate.material=[deck,deck,steel];G.add(plate);add(mesh(new T.CylinderGeometry(6,1.5,12,10),steel,0,-7,0));
    for(let i=0;i<20;i++){const a=i/20*TAU,x=Math.cos(a)*13.9,z=Math.sin(a)*13.9;add(mesh(new T.CylinderGeometry(.06,.06,1.1,6),steel,x,.55,z));add(mesh(new T.CylinderGeometry(.03,.03,4.4,4),steel,x,1.05,z,-a,false)).rotation.set(0,-a+Math.PI/2+.157,Math.PI/2);if(i%4===0)add(mesh(new T.SphereGeometry(.08,8,6),lamp,x,1.15,z,0,false))}
    const cs=new T.CanvasTexture((()=>{const c=document.createElement('canvas'),N=512;c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const n=fbm(x/N,y/N,4,6,201),d=sm(.42,.75,n),i=(y*N+x)*4;im.data.set([255,lerp(200,236,n),lerp(180,222,n),d*255],i)}g.putImageData(im,0,0);return c})());cs.wrapS=cs.wrapT=T.RepeatWrapping;cs.repeat.set(5,5);cs.colorSpace=T.SRGBColorSpace;
    for(let k=0;k<2;k++){const sea=mesh(new T.PlaneGeometry(500,500),new T.MeshBasicMaterial({map:k?cs.clone():cs,transparent:true,depthWrite:false,fog:true,color:k?'#ffe6d8':'#f0b8a8'}),0,-26+k*5,0,0,false);sea.rotation.x=-Math.PI/2;sea.material.map.repeat.set(5+k*3,5+k*3);G.add(sea);upd.push(dt=>{sea.material.map.offset.x+=dt*(.004+k*.003)})}
    ring(5,40,70,(x,z,a,i,r)=>{const t=new T.Group(),h=30+r*40;t.add(mesh(new T.BoxGeometry(5,h,5),steel,0,h/2-30,0,0,false));t.add(mesh(new T.BoxGeometry(5.4,h*.7,5.4),glass,0,h*.4-30,0,0,false));t.add(mesh(new T.CylinderGeometry(.1,.1,12,4),steel,0,h-24,0,0,false));t.add(mesh(new T.SphereGeometry(.4,8,6),lamp,0,h-18,0,0,false));t.position.set(x,0,z);t.rotation.y=r*3;G.add(t)},41);
    const tank=(x,z,s)=>{const t=mesh(new T.CapsuleGeometry(2*s,8*s,8,16),steel,x,10+s*4,z,Math.atan2(x,z));t.rotation.z=Math.PI/2;t.rotation.order='YZX';G.add(t);upd.push((dt)=>{t.position.y=10+s*4+Math.sin(performance.now()*.0004+x)*.6})};tank(-28,-30,1.2);tank(34,-18,.9);tank(10,42,1);
    [[5,.4],[5.5,2.5],[8.5,1.4],[8,4.2],[6,5.4]].forEach(([r,a],i)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%2){add(mesh(new T.BoxGeometry(2.6,1.2,.5),steel,x,.6,z,a));block(x,z,1.3)}else{add(mesh(new T.CylinderGeometry(.7,.8,1.6,12),steel,x,.8,z));add(mesh(new T.TorusGeometry(.75,.08,6,16),lamp,x,1.6,z,0,false)).rotation.x=Math.PI/2;block(x,z,.85)}})}
  else if(id==='cinder'){sk=sky({top:'#0b0607',mid:'#2a0f0a',hor:'#7a2a12',ground:'#3a0e06',sunCol:'#ff7a3a',sunEl:.05,sunAz:4,clouds:.4,cs:.7,cloud:'#3a2420',glow:2});add(sk.m);light('#ffa070',2.2,'#8a5a50','#ff6a30',2.3);
    const bas=mat(S.basalt(),26,{ei:2.2}),lava=mat(S.lava(),6,{ei:3}),steel=mat(S.steel(),1.5),hot=new T.MeshStandardMaterial({color:'#200',emissive:'#ff6a20',emissiveIntensity:3});
    add(ground(bas,(x,z,r)=>{const riv=Math.abs(Math.sin(x*.06)*14-z+wn(x*.02,z*.02)*8);return sm(14,22,r)*(wn(x*.04,z*.04,12)*9+sm(20,60,r)*Math.pow(wn(x*.01,z*.01),2)*50)-(r>15?sm(6,0,riv)*4:0)}));
    const lv=mesh(new T.PlaneGeometry(260,260,1,1),lava,0,-1.4,0,0,false);lv.rotation.x=-Math.PI/2;G.add(lv);upd.push(dt=>{lava.map.offset.x+=dt*.01;lava.emissiveMap.offset.x+=dt*.01;lava.emissiveIntensity=2.6+Math.sin(performance.now()*.002)*.5});
    const gl=new T.PointLight('#ff6a20',30,30,1.6);gl.position.set(0,-.5,-17);G.add(gl);
    ring(6,17,22,(x,z,a,i,r)=>{const t=new T.Group(),h=12+r*10;t.add(mesh(new T.CylinderGeometry(1.4,2,h,10),steel,0,h/2,0));t.add(mesh(new T.CylinderGeometry(2.6,1.8,2.4,12),steel,0,h-1,0));t.add(mesh(new T.CylinderGeometry(1.8,1.8,.1,12),hot,0,h+.2,0,0,false));t.position.set(x,0,z);G.add(t);const sp=X.halo('#ff7a3a',8,.35);sp.position.set(x,h+3,z);G.add(sp)},51);
    for(let i=0;i<3;i++){const a=i/3*TAU+.5,b=new T.Group();b.add(mesh(new T.BoxGeometry(26,.5,1.4),steel,0,7,0));for(const s of[-1,1])b.add(mesh(new T.BoxGeometry(.6,7,.6),steel,s*12.5,3.5,0));b.rotation.y=a;b.position.set(Math.cos(a+1.57)*15.5,0,Math.sin(a+1.57)*15.5);G.add(b)}
    [[5,.3],[5.5,2.4],[8.5,1.3],[8.2,3.6],[6,4.9],[9,5.7]].forEach(([r,a],i)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%3===2){const c=mesh(new T.CylinderGeometry(.9,.6,1.4,12),steel,x,.7,z);G.add(c);add(mesh(new T.CircleGeometry(.85,12),hot,x,1.41,z,0,false)).rotation.x=-Math.PI/2;block(x,z,1)}else{add(mesh(new T.BoxGeometry(1.8,1.3,1.4),steel,x,.65,z,a));block(x,z,1.1)}});
    const em=weather(260,'#ff8a40',.06,30,-1.2,{x:.4,z:.2,w:1.5,blend:T.AdditiveBlending});em.material.blending=T.AdditiveBlending;add(em);upd.push((dt,c)=>em.tick(dt,c))}
  else if(id==='mire'){sk=sky({top:'#47553f',mid:'#6f7b5e',hor:'#8a9272',ground:'#3a4030',sunCol:'#e8e0b0',sunEl:.6,sunAz:2,clouds:.35,cs:.8,cloud:'#8a9070',glow:.4});add(sk.m);light('#eef0c8',2.4,'#b0c09a','#4a5038',2.4);
    const mud=mat(S.mud(),30),moss=mat(S.moss(),1.5),bark=mat(S.bark(),1,{ry:3}),water=new T.MeshStandardMaterial({color:'#18201a',roughness:.06,metalness:.2,normalMap:mat(S.mud(),20).normalMap,transparent:true,opacity:.92});water.normalScale.set(.15,.15);
    add(ground(mud,(x,z,r)=>{const b=wn(x*.06,z*.06,14);return r<13.2?Math.max(-.15,(b-.55)*.6):(b-.5)*3+sm(20,50,r)*wn(x*.02,z*.02,15)*8}));
    const wt=mesh(new T.PlaneGeometry(260,260),water,0,-.08,0,0,false);wt.rotation.x=-Math.PI/2;G.add(wt);upd.push(dt=>{water.normalMap.offset.x+=dt*.004;water.normalMap.offset.y+=dt*.003});
    const tree=(x,z,s,i)=>{const t=new T.Group(),pts=[];for(let k=0;k<6;k++)pts.push(V(Math.sin(k*.9+i)*.4*s,k*2.2*s,Math.cos(k*.7+i)*.4*s));const cur=new T.CatmullRomCurve3(pts);t.add(mesh(new T.TubeGeometry(cur,12,.55*s,8),bark,0,0,0));for(let k=0;k<5;k++){const a=k/5*TAU+i,rp=[V(0,1.2*s,0),V(Math.cos(a)*1.4*s,.5*s,Math.sin(a)*1.4*s),V(Math.cos(a)*2.4*s,-.3,Math.sin(a)*2.4*s)];t.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rp),6,.22*s,6),bark,0,0,0))}
      for(let k=0;k<4;k++){const m=mesh(new T.PlaneGeometry(.5*s,3.5*s),new T.MeshStandardMaterial({color:'#4a5a30',roughness:1,side:T.DoubleSide,transparent:true,opacity:.85}),Math.sin(k*2+i)*1.2*s,8*s,Math.cos(k*2+i)*1.2*s,k,false);t.add(m)}t.position.set(x,0,z);G.add(t)};
    ring(14,15,30,(x,z,a,i,r)=>tree(x,z,.9+r,i),61);ring(4,6,10,(x,z,a,i,r)=>{tree(x,z,.75,i+9);block(x,z,.9)},63);
    for(let i=0;i<3;i++){const a=i/3*TAU+.9,r=9.5,x=Math.cos(a)*r,z=Math.sin(a)*r,ang=-a+Math.PI/2,ar=new T.Group();for(const s of[-1,1])ar.add(mesh(new T.BoxGeometry(.9,4,.9),moss,s*1.6,2,0));ar.add(mesh(new T.BoxGeometry(4.2,.8,1),moss,0,4.3,0));ar.position.set(x,-.2,z);ar.rotation.set(0,ang,i===1?.12:0);G.add(ar);for(const s of[-1,1])block(x+Math.cos(-ang)*s*1.6,z+Math.sin(-ang)*s*1.6,.6)}
    [[4,2.2],[11,4.2],[11.5,.2]].forEach(([r,a])=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;add(mesh(new T.BoxGeometry(2,1,1.1),moss,x,.3,z,a+.3));block(x,z,1.1)});
    const ff=weather(120,'#d8ff70',.08,26,0,{x:0,z:0,w:1.2});ff.material.blending=T.AdditiveBlending;add(ff);upd.push((dt,c)=>{ff.tick(dt,c);ff.material.opacity=.5+.4*Math.sin(performance.now()*.003)})}
  else if(id==='highbough'){sk=sky({top:'#5b8fc4',mid:'#a8c8dc',hor:'#d8e4d0',ground:'#4a6a48',sunCol:'#fff4d8',sunEl:.7,sunAz:3.3,clouds:.58,cs:1,glow:.7});add(sk.m);light('#fff0d0',2.6,'#b8d0e0','#3a5a30',1.1);
    const pl=mat(S.planks(),6),bark=mat(S.bark(),1,{ry:4}),leaf=mat(S.leaves(),2,{extra:{side:T.DoubleSide}}),rope=new T.MeshStandardMaterial({color:'#8a7450',roughness:1});
    const d=mesh(new T.CylinderGeometry(14.2,14.2,.5,40),pl,0,-.25,0);G.add(d);
    for(let i=0;i<10;i++){const a=i/10*TAU;add(mesh(new T.BoxGeometry(.5,.5,15),bark,Math.cos(a)*7,-.75,Math.sin(a)*7,-a))}
    for(let i=0;i<24;i++){const a=i/24*TAU,x=Math.cos(a)*14,z=Math.sin(a)*14;add(mesh(new T.CylinderGeometry(.08,.1,1.1,6),bark,x,.55,z))}add(mesh(new T.TorusGeometry(14,.05,4,64),rope,0,1.05,0,0,false)).rotation.x=Math.PI/2;
    const giant=(x,z,R,h)=>{const t=mesh(new T.CylinderGeometry(R*.75,R,h,20,4),bark,x,h/2-70,z);G.add(t);for(let k=0;k<6;k++){const a=k/6*TAU+R,y=lerp(-10,h-75,k/6),l=R*3+8,b=mesh(new T.CylinderGeometry(.25*R,.4*R,l,8),bark,x+Math.cos(a)*l/2,y+l*.15,z+Math.sin(a)*l/2,0);b.rotation.set(0,-a,Math.PI/2-.3);b.rotation.order='YZX';G.add(b);const cl=mesh(new T.IcosahedronGeometry(5+R*.6,1),leaf,x+Math.cos(a)*l,y+l*.35+3,z+Math.sin(a)*l,k,false);cl.scale.y=.55;G.add(cl)}};
    ring(5,22,28,(x,z,a,i,r)=>giant(x,z,3.5+r*2,100+r*30),71);ring(9,45,90,(x,z,a,i,r)=>giant(x,z,4+r*3,110),73);
    for(let k=0;k<5;k++){const cl=mesh(new T.IcosahedronGeometry(9,1),leaf,Math.cos(k*1.3)*16,22+k*3,Math.sin(k*1.3)*16,k,false);cl.scale.y=.4;G.add(cl)}
    const fl=mesh(new T.PlaneGeometry(500,500),new T.MeshStandardMaterial({color:'#1a2a16',roughness:1}),0,-70,0,0,false);fl.rotation.x=-Math.PI/2;G.add(fl);
    [[5,.5],[5.5,2.6],[9,1.5],[8.5,3.7],[6,5],[9.5,5.8]].forEach(([r,a],i)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%2){const c=mesh(new T.BoxGeometry(1.6,1.1,1.1),pl,x,.55,z,a);G.add(c);block(x,z,1)}else{const s=mesh(new T.CylinderGeometry(.9,1.1,1.8,12),bark,x,.9,z);G.add(s);block(x,z,1.1)}});
    const shaft=new T.MeshBasicMaterial({color:'#fff4c8',transparent:true,opacity:.07,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide});for(let i=0;i<5;i++){const s=mesh(new T.CylinderGeometry(1.2,3.5,40,10,1,true),shaft,Math.cos(i*2.2)*9,18,Math.sin(i*2.2)*9,0,false);s.rotation.z=.35;G.add(s)}
    const sp=weather(200,'#fff8d0',.05,30,.15,{x:.3,z:.2,w:.5});sp.material.blending=T.AdditiveBlending;add(sp);upd.push((dt,c)=>sp.tick(dt,c))}
  const rim=new T.Group();
  // reflections come from this map's own sky
  let env=null;if(R){try{const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(sk.m.clone());env=pm.fromScene(es,.02).texture;pm.dispose()}catch{}}
  return{obj:G,obs,sun,M,rim,env,real:true,update:(dt,c)=>upd.forEach(f=>f(dt,c))}}
