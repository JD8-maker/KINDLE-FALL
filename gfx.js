import * as T from './three.module.js';
export {T};
const V=(x,y,z)=>new T.Vector3(x,y,z);
// Every model is faceted and built here from code. No imported art.
export class Geo{
  constructor(){this.p=[];this.c=[];this.m=new T.Matrix4()}
  at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.m.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):V(...s));return this}
  tri(a,b,c,ctr,col){const n=b.clone().sub(a).cross(c.clone().sub(a)),m=a.clone().add(b).add(c).divideScalar(3).sub(ctr);if(n.dot(m)<0)[b,c]=[c,b];
    for(const v of[a,b,c]){const w=v.clone().applyMatrix4(this.m);this.p.push(w.x,w.y,w.z);this.c.push(col.r,col.g,col.b)}return this}
  quad(a,b,c,d,ctr,col){return this.tri(a,b,c,ctr,col).tri(a,c,d,ctr,col)}
  // prof: [[radius,y],...] turned round the y axis; vary shades neighbouring facets differently
  lathe(prof,n,col,o={}){const{sx=1,sz=1,vary=.06,off=0,arc=1}=o,k=new T.Color(col),P=(i,j)=>{const a=(j/n*arc+off)*Math.PI*2;return V(Math.cos(a)*prof[i][0]*sx,prof[i][1],Math.sin(a)*prof[i][0]*sz)};
    for(let i=0;i<prof.length-1;i++)for(let j=0;j<n;j++){const s=1+(((i*7+j*13)%5)-2)*vary*.5,cc=k.clone().multiplyScalar(s),ctr=V(0,(prof[i][1]+prof[i+1][1])/2,0);
      const a=P(i,j),b=P(i,j+1),c=P(i+1,j+1),d=P(i+1,j);if(prof[i][0]<1e-4)this.tri(a,c,d,ctr.setY(prof[i+1][1]+(prof[i+1][1]>prof[i][1]?.2:-.2)),cc);else if(prof[i+1][0]<1e-4)this.tri(a,b,c,ctr.setY(prof[i][1]+(prof[i][1]>prof[i+1][1]?.2:-.2)),cc);
      else if(Math.abs(prof[i][1]-prof[i+1][1])<1e-4){const up=(prof[i+1][0]<prof[i][0])===(i>0&&prof[i][1]>prof[i-1][1]||i===0&&false);this.quad(a,b,c,d,ctr.setY(prof[i][1]+(up?-1:1)),cc)}
      else this.quad(a,b,c,d,ctr,cc)}return this}
  ring(R,t,a0,a1,n,col,taper=0){const k=new T.Color(col),f=(i,j)=>{const u=i/n,a=lerp(a0,a1,u),w=t*(1-taper*Math.pow(Math.abs(u*2-1),2)),b=j/4*Math.PI*2+Math.PI/4,r=R+Math.cos(b)*w*1.5;return V(Math.cos(a)*r,Math.sin(a)*r,Math.sin(b)*w)};
    for(let i=0;i<n;i++){const a=lerp(a0,a1,(i+.5)/n),ctr=V(Math.cos(a)*R,Math.sin(a)*R,0),cc=k.clone().multiplyScalar(1+((i*5)%3-1)*.07);for(let j=0;j<4;j++)this.quad(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),ctr,cc)}
    for(const i of[0,n]){const ctr=V(Math.cos(lerp(a0,a1,.5))*R,Math.sin(lerp(a0,a1,.5))*R,0);this.quad(f(i,0),f(i,1),f(i,2),f(i,3),ctr,k)}return this}
  // long kite plate with a ridge, used for hanging shell and spikes
  kite(L,w,th,col,top=.25){const k=new T.Color(col),a=V(0,0,0),l=V(-w,-L*top,0),r=V(w,-L*top,0),b=V(0,-L,0),f=V(0,-L*top,th),g=V(0,-L*top,-th*.4),c=V(0,-L*.4,0),d=k.clone().multiplyScalar(.82);
    return this.tri(a,l,f,c,k).tri(a,f,r,c,d).tri(l,b,f,c,k).tri(f,b,r,c,d).tri(a,g,l,c,d).tri(a,r,g,c,d).tri(l,g,b,c,d).tri(g,r,b,c,d)}
  box(x,y,z,col,tp=1){return this.lathe([[0,-y/2],[.7071,-y/2],[.7071*tp,y/2],[0,y/2]],4,col,{sx:x,sz:z,off:.125,vary:.03})}
  gem(r,col,sy=1){return this.lathe([[0,-r*sy],[r,0],[0,r*sy]],5,col,{vary:.3})}
  build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}
}
const lerp=(a,b,t)=>a+(b-a)*t;
export const shellMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.42,metalness:.08});
export const dullMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92});
export const glowMat=(c,o=1,add=true)=>new T.MeshBasicMaterial({color:c,vertexColors:true,transparent:true,opacity:o,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,fog:false});
let spr;const softTex=()=>{if(spr)return spr;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff88');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return spr=new T.CanvasTexture(c)};
export const halo=(c,s,o=.6)=>{const m=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.scale.setScalar(s);return m};

export const FINISH={bone:{n:'Old bone',a:'#d9c9ac',b:'#6b4a3a'},verdigris:{n:'Verdigris',a:'#4f8c7a',b:'#8a5a34'},soot:{n:'Soot iron',a:'#3d3846',b:'#77707f'},plum:{n:'Plum lacquer',a:'#6d2847',b:'#d3a45c'},salt:{n:'Salt white',a:'#ece7df',b:'#5c7b8f'}};
export const GRIPS={ribbed:'Ribbed',wrapped:'Cord wrap',bone:'Knuckle bone',hex:'Hex bar'},GUARDS={halo:'Open ring',claw:'Claws',fork:'Fork',none:'Bare collar'},POMMELS={spike:'Spike',lantern:'Lantern',hoop:'Hoop',block:'Weight'};
export const HUES={Ember:'#ff7a2e',Moss:'#8fe04a',Lagoon:'#2fd0c8',Dusk:'#a86bff',Rose:'#ff4d86',Gold:'#ffc933',Frost:'#dcecff',Ink:'#4a63ff'};
export const PARTS={
  grip(g,k,f,L){const y=-L/2;if(k==='wrapped')for(let i=0;i<7;i++)g.at(0,y+(i+.5)*L/7,0,.25,i*.6,0).lathe([[.014,-L/15],[.0185,0],[.014,L/15]],7,i%2?f.b:f.a);
    else if(k==='bone')for(let i=0;i<4;i++)g.at(0,y+(i+.5)*L/4,0,0,i*.8).lathe([[.013,-L/8],[.022,-L/20],[.013,0],[.021,L/18],[.013,L/8]],6,f.a);
    else if(k==='hex')g.at().lathe([[.018,y],[.0195,0],[.018,-y]],6,f.a,{vary:.2});
    else{g.at().lathe([[.0145,y],[.0145,-y]],8,f.b);for(let i=0;i<6;i++)g.at(0,y+(i+.5)*L/6,0).lathe([[.0145,-.009],[.0195,-.004],[.0195,.004],[.0145,.009]],8,f.a)}},
  guard(g,k,f){if(k==='halo'){g.at(0,.03,0,0,0,0).ring(.052,.007,-Math.PI*.38,Math.PI*1.38,14,f.b,.5)}
    else if(k==='claw')for(let i=0;i<3;i++){const a=i/3*Math.PI*2;g.at(Math.cos(a)*.022,-.005,Math.sin(a)*.022,Math.PI+Math.sin(a)*-.45,0,Math.cos(a)*-.45*-1).kite(.085,.011,.011,f.b)}
    else if(k==='fork')for(const s of[-1,1])g.at(s*.012,0,0,Math.PI,0,s*.75).kite(.095,.014,.01,f.b);
    g.at().lathe([[.016,-.014],[.025,-.004],[.025,.006],[.014,.02]],6,f.a)},
  pommel(g,k,f){if(k==='spike')g.at(0,0,0).lathe([[.02,0],[.024,-.012],[0,-.075]],5,f.b);
    else if(k==='lantern'){for(let i=0;i<4;i++){const a=i/4*Math.PI*2;g.at(Math.cos(a)*.017,-.026,Math.sin(a)*.017).box(.006,.05,.006,f.b)}g.at(0,-.054,0).lathe([[0,-.012],[.024,0],[.018,.006]],6,f.a)}
    else if(k==='hoop')g.at(0,-.03,0).ring(.024,.0055,0,Math.PI*2,10,f.b);
    else g.at(0,-.018,0).lathe([[0,-.02],[.026,-.014],[.026,.012],[.015,.018]],4,f.b)}};
// The blade is a flat slab of notched, burning glass with a dark spine.
export function shardGeo(len,w,curve=0,grow=0){const N=9,k=[],prof=[.62,.95,.8,1,.84,.96,.72,.78,.5,0];
  for(let i=0;i<=N;i++){const t=i/N,x=curve*t*t,h=w*prof[i]*.5+(i<N?grow:0);k.push([t*len+(i===N?grow*2:0),x,h,h*(.55+.25*((i*3)%2))])}
  const p=[],c=[],th=w*.14+grow*.5,push=(a,b,d,s)=>{for(const v of[a,b,d]){p.push(...v);c.push(s,s,s)}};
  for(let i=0;i<N;i++){const[y0,x0,l0,r0]=k[i],[y1,x1,l1,r1]=k[i+1],s=[1,.72,.88,.6][i%4];
    for(const z of[th,-th]){const m0=[x0+w*.05,y0,z],m1=[x1+w*.05*(i<N-1),y1,i<N-1?z:0],L0=[x0-l0,y0,0],L1=[x1-l1,y1,0],R0=[x0+r0,y0,0],R1=[x1+r1,y1,0];
      push(L0,m0,m1,s);push(L0,m1,L1,s*.9);push(m0,R0,R1,s*.7);push(m0,R1,m1,s*.62)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}
export function makeBlade(d,which,lenMul=1){ // origin in the fist, +y toward the tip
  const f=FINISH[d.finish]||FINISH.bone,col=which?d.colB:d.colA,L=d.form==='short'?.13:d.form==='broad'?.22:.17,G=new T.Group(),g=new Geo();
  PARTS.grip(g,d.grip,f,L);let h=new Geo();PARTS.guard(h,d.guard,f);let q=new Geo();PARTS.pommel(q,d.pommel,f);
  const add=(x,y)=>{const m=new T.Mesh(x.build(),shellMat);m.position.y=y;G.add(m);return m};add(g,0);add(h,L/2);add(q,-L/2);
  const len=d.len*lenMul,w=.075*d.wid*(d.form==='broad'?1.75:1),cv=d.form==='curved'?-.2*len:0,B=new T.Group();B.position.y=L/2+.02;
  const core=new T.Mesh(shardGeo(len,w,cv),glowMat(col,.94,false)),hot=new T.Mesh(shardGeo(len*.985,w*.42,cv),glowMat('#fff3dc',.5)),a1=new T.Mesh(shardGeo(len,w,cv,.012),glowMat(col,.3*d.glow)),a2=new T.Mesh(shardGeo(len,w,cv,.035),glowMat(col,.12*d.glow));
  B.add(core,hot,a1,a2);G.add(B);const s=halo(col,.3,.5*d.glow);s.position.y=L/2+.03;G.add(s);
  return{obj:G,shard:B,spark:s,len,base:L/2+.02,curve:cv,col,hilt:L}}

export const HEADS={ring:'Broken ring',tines:'Tines',disc:'Split disc',cage:'Cage'};
export const SHELLS={bone:'#e9dcc8',plum:'#6a3850',slate:'#56647a',moss:'#6c7a4c',coal:'#3a3340',clay:'#b56a4a',salt:'#f3f1ee'};
// A husk: hollow porcelain, no legs, no face. A loose ember floats where the head should be.
export function makeHusk({kind='duelist',shell='#e9dcc8',ember='#ff7a2e',head='ring',trim}){
  const R=new T.Group(),body=new T.Group();R.add(body);trim=trim||new T.Color(shell).multiplyScalar(.42).getStyle();const S=kind==='brute'?1.32:1;body.scale.setScalar(S);
  const m=(g,p=body,mat=shellMat)=>{const o=new T.Mesh(g.build(),mat);o.castShadow=true;p.add(o);return o};
  let g=new Geo();const fat=kind==='brute'?1.25:kind==='caster'?.85:1;
  g.lathe([[.05,.92],[.12*fat,.98],[.135*fat,1.08],[.2*fat,1.27],[.215*fat,1.36],[.13*fat,1.45],[.06,1.47]],9,shell,{sz:.68});
  g.at(0,1.0,0).lathe([[.13*fat,-.02],[.155*fat,0],[.14*fat,.035]],9,trim,{sz:.72});
  for(const s of[-1,1]){const n=kind==='brute'?3:kind==='caster'?1:2;for(let i=0;i<n;i++)g.at(s*(.2*fat+i*.045),1.42-i*.055,0,0,0,s*(1.05+i*.28)).kite(.2+.04*fat,.075,.07,i%2?trim:shell)}
  if(kind==='caster')for(let i=-2;i<=2;i++)g.at(i*.085,1.4,-.13,-2.6,0,i*-.28).kite(.42-Math.abs(i)*.07,.03,.025,trim);
  g.at();m(g);
  const skirts=[0,1].map(k=>{const G=new T.Group(),q=new Geo();G.position.y=.98;const n=k?6:7;for(let i=0;i<n;i++){const a=(i+k*.5)/n*Math.PI*2;q.at(Math.sin(a)*.1*fat,.02,Math.cos(a)*.085,-.2-(k?.12:.0),a,0,1).kite(k?.62+(i%3)*.07:.82+(i%2)*.1,k?.085:.075,.025,k?shell:trim,.35)}
    // plates lean outward from the waist
    m(q,G);body.add(G);return G});
  const neck=new T.Group();neck.position.y=1.66;body.add(neck);g=new Geo();
  if(head==='ring'){g.ring(.135,.017,Math.PI*.62,Math.PI*2.38,15,shell,.35)}
  else if(head==='tines')for(let i=-2;i<=2;i++)g.at(i*.052,-.11,0,Math.PI,0,i*.2).kite(.34-Math.abs(i)*.05,.024,.022,shell);
  else if(head==='disc')for(const s of[-1,1])g.at(s*.05,.0,0).ring(.09,.02,s>0?-1.25:1.9,s>0?1.25:4.4,8,shell,.2);
  else for(let i=0;i<3;i++)g.at(0,0,0,0,i*Math.PI/3,0).ring(.125,.009,-1.3,4.4,12,shell,.2);
  if(kind==='brute')g.at(0,0,-.02).ring(.205,.013,.3,Math.PI-.3,10,trim,.5);
  m(g,neck);
  const eg=new Geo().gem(.055,'#fff',1.35).build(),core=new T.Mesh(eg,glowMat(ember,1,false)),hl=halo(ember,.55,.75);neck.add(core,hl);
  const cr=new Geo();cr.at(0,1.24,.142*Math.max(1,fat*.93)).kite(.0,0,0,'#fff');const crack=new T.Mesh(shardGeo(.24,.05),glowMat(ember,.95));crack.position.set(.02,1.13,.148*fat);crack.rotation.z=.25;crack.rotation.x=.18;body.add(crack);
  const arm=()=>{const u=m(new Geo().lathe([[.02,0],[.045*fat,-.05],[.03,-.27],[.015,-.3]],6,shell)),l=m(new Geo().lathe([[.018,0],[.032,-.04],[.046*fat,-.2],[.02,-.29]],6,trim)),h=m(new Geo().box(.05,.075,.06,shell,.8));return{u,l,h}};
  return{obj:R,body,skirts,neck,core,hl,crack,armR:arm(),armL:arm(),S,fat,ember}}
const _d=V(0,0,0),_m=V(0,0,0),_dn=V(0,-1,0);
export function reachArm(a,sh,hand,bend){ // two-bone arm, everything in the husk's own space
  _d.copy(hand).sub(sh);let D=Math.min(.585,Math.max(.12,_d.length()));_d.normalize();const h=_m.copy(sh).addScaledVector(_d,D),hc=h.clone(),up=Math.sqrt(Math.max(0,.09-(D/2)**2)),pole=bend.clone().addScaledVector(_d,-bend.dot(_d)).normalize(),el=sh.clone().addScaledVector(_d,D/2).addScaledVector(pole,up);
  a.u.position.copy(sh);a.u.quaternion.setFromUnitVectors(_dn,el.clone().sub(sh).normalize());a.l.position.copy(el);a.l.quaternion.setFromUnitVectors(_dn,hc.clone().sub(el).normalize());a.h.position.copy(hc);return hc}
export function makeGlove(shell){ // the player's own hand; fingers curl from 0 open to 1 fist. Fingers point -z, palm faces -y
  const G=new T.Group(),g=new Geo();g.box(.078,.026,.085,shell,.9);g.at(0,.004,.075,Math.PI/2).lathe([[0,-.035],[.026,-.03],[.034,.02],[.03,.075],[0,.08]],7,new T.Color(shell).multiplyScalar(.5).getStyle());G.add(new T.Mesh(g.build(),shellMat));
  const fs=[];for(let i=0;i<5;i++){const th=i===4,a=new T.Group(),b=new T.Group(),L=th?.034:.04-Math.abs(i-1.3)*.003;const q=()=>{const g=new Geo();g.at(0,0,-L/2).box(.015,.016,L*.95,shell,.85);return new T.Mesh(g.build(),shellMat)};a.add(q());b.add(q());b.position.z=-L;a.add(b);if(th){a.position.set(.04,-.004,.01);a.rotation.y=-.75}else a.position.set(.028-i*.019,0,-.044);G.add(a);fs.push([a,b,th])}
  return{obj:G,curl(v,side){for(const[a,b,th]of fs){a.rotation.x=th?-v*.5:-v*1.45;b.rotation.x=-v*(th?.7:1.5)}G.scale.x=side}}}

// ---------- arenas ----------
export const MAPS={
  glasswell:{n:'Glasswell',sub:'A drowned court under the dead sun',top:'#1b1030',mid:'#6b2a4d',low:'#f0885a',fog:'#7a3550',fd:[16,70],sun:'#ffb27a',si:2.3,sky:'#8a5a9a',gr:'#7a4a66',hi:2.6,floor:['#6a5072','#7c5a78','#5a4668'],rim:'#c98a5e'},
  saltwood:{n:'Saltwood',sub:'Petrified trees on a white flat',top:'#3f6f8f',mid:'#a9c6c4',low:'#f6e6c4',fog:'#cfd6c8',fd:[18,75],sun:'#fff0cf',si:2.5,sky:'#b9d4dd',gr:'#8b7a60',hi:1.4,floor:['#dcd5c4','#cfc6b2','#e6e1d4'],rim:'#7a8c86'},
  kiln:{n:'The Kiln',sub:'Where the husks are fired',top:'#120a0a',mid:'#3a1410',low:'#8a2a12',fog:'#2a0f0d',fd:[10,46],sun:'#ff8a48',si:2.0,sky:'#6a3a30',gr:'#c2481c',hi:2.3,floor:['#40302e','#4a3431','#352827'],rim:'#e06a2a'}};
export const RADIUS=13;
export function makeArena(id,quality=1){
  const M=MAPS[id],G=new T.Group(),obs=[],r=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(id.length*7919+77),col=i=>M.floor[i%3];
  const sky=new T.Mesh(new T.SphereGeometry(140,24,14),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(M.top)},b:{value:new T.Color(M.mid)},c:{value:new T.Color(M.low)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b,c;void main(){float h=normalize(p).y;vec3 k=mix(c,b,smoothstep(-.02,.2,h));k=mix(k,a,smoothstep(.15,.75,h));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}'}));G.add(sky);
  if(id!=='kiln'){const sun=new T.Group();const disc=new T.Mesh(new T.CircleGeometry(15,28),new T.MeshBasicMaterial({color:id==='glasswell'?'#1a0d1c':'#7d8f92',fog:false}));const c=halo(M.sun,92,.75);c.position.z=-24;c.renderOrder=-1;const rg=new Geo();for(let i=0;i<9;i++){const a=i/9*6.283+.2;rg.at().ring(16.2+(i%3)*1.1,.22,a,a+.45,5,'#fff',.8)}const rm=new T.Mesh(rg.build(),glowMat(M.sun,.95));sun.add(c,disc,rm);sun.position.set(-34,34,-105);sun.lookAt(0,2,0);G.add(sun)}
  const g=new Geo(),W=V(0,-5,0);// floor: rings of cut slabs
  for(let k=0;k<7;k++){const n=k?6+k*5:6,r0=k*2,r1=k*2+2;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283-.02/(k+1),y=k>5?0:(r()-.5)*.03,c=new T.Color(col(Math.floor(r()*3))).multiplyScalar(.9+r()*.25),P=(R,t)=>V(Math.cos(t)*R,y,Math.sin(t)*R);if(k)g.quad(P(r0+.02,a),P(r1-.02,a),P(r1-.02,b),P(r0+.02,b),W,c);else g.tri(V(0,y,0),P(r1-.02,a),P(r1-.02,b),W,c)}}
  g.at(0,-.05,0).lathe([[0,0],[14,0],[14.6,-.6],[13.5,-3],[8,-7],[0,-10]],26,new T.Color(M.floor[2]).multiplyScalar(.55).getStyle(),{vary:.15});
  const block=(x,z,rad)=>obs.push({x,z,r:rad});
  if(id==='glasswell'){g.at(0,-2.2,0).lathe([[0,0],[120,0]],40,'#5a2b48',{vary:.12});
    for(let i=0;i<8;i++){const a=i/8*6.283+.35,x=Math.cos(a)*12.6,z=Math.sin(a)*12.6,h=3.2+r()*3;g.at(x,0,z,0,-a,(r()-.5)*.08).lathe([[.75,0],[.6,.25],[.42,.35],[.36,h],[.5,h+.15],[i%3?.1:.5,h+.6]],6,'#7d5a70',{vary:.16});if(i%2===0)g.at(x,h*.55,z,0,-a+Math.PI/2).ring(2.4,.17,.25,2.1+r(),9,M.rim,.4)}
    for(let i=0;i<4;i++){const a=i/4*6.283+.9,x=Math.cos(a)*5.6,z=Math.sin(a)*5.6;g.at(x,0,z,0,r()*3).lathe([[.55,0],[.42,.2],[.36,1.5+r()*1.2],[.1,2.6]],5,'#8f6680',{vary:.2});block(x,z,.62)}
    for(let i=0;i<26;i++){const a=r()*6.283,R=20+r()*48;g.at(Math.cos(a)*R,-2.4,Math.sin(a)*R,(r()-.5)*.5,r()*3,(r()-.5)*.5).lathe([[1+r()*2,0],[.7+r(),3+r()*7],[0,5+r()*12]],5,'#6a3a5a',{vary:.2})}}
  else if(id==='saltwood'){g.at(0,-.4,0).lathe([[0,0],[120,0]],40,'#d8d0bd',{vary:.05});
    const tree=(x,z,s)=>{const c='#8d9a94';g.at(x,-.3,z,(r()-.5)*.12,r()*6,(r()-.5)*.12,s).lathe([[.5,0],[.3,.5],[.2,2.6],[.13,4.6]],6,c,{vary:.2});for(let i=0;i<6;i++){const a=r()*6.283;g.at(x+(r()-.5)*.1,(2+i*.5)*s,z,Math.PI-.95*Math.cos(a),0,.95*Math.sin(a),s).kite(1.7-i*.14,.1,.09,i%2?c:'#b7c1ba',.1)}};
    for(let i=0;i<5;i++){const a=i/5*6.283+.5,R=5.2+r()*2,x=Math.cos(a)*R,z=Math.sin(a)*R;tree(x,z,.95);block(x,z,.5)}for(let i=0;i<34;i++){const a=r()*6.283,R=15.5+r()*40;tree(Math.cos(a)*R,Math.sin(a)*R,.9+r()*1.3)}
    for(let i=0;i<14;i++){const a=r()*6.283,R=14+r()*9;g.at(Math.cos(a)*R,-.3,Math.sin(a)*R,r(),r()*3,r()).lathe([[0,-.4],[.7+r()*.5,0],[0,.6]],5,'#f2eee4',{vary:.12})}}
  else{g.at(0,-1.6,0).lathe([[0,0],[60,0]],30,'#c2410f',{vary:.35});
    for(let i=0;i<18;i++){const a=i/18*6.283,x=Math.cos(a)*24,z=Math.sin(a)*24;g.at(x,-3,z,0,-a).box(1.6+r()*2,13+r()*7,8.4,'#4a2a26',.8)}
    for(let i=0;i<9;i++)g.at(0,11+i*1.4,0,Math.PI/2,0,i*.4).ring(19-i*1.8,.32,0,5.2,18,i%2?'#5a2f28':'#7a3a26',.2);
    for(let i=0;i<6;i++){const a=i/6*6.283,x=Math.cos(a)*6.3,z=Math.sin(a)*6.3;if(i%3!==2){g.at(x,0,z,0,-a).lathe([[.72,0],[.8,.3],[.62,1],[.78,1.3],[.5,1.7],[.55,1.8]],8,'#6b3a2e',{vary:.2});block(x,z,.82)}}
    for(let i=0;i<10;i++){const a=i/10*6.283+.2;g.at(Math.cos(a)*12.8,0,Math.sin(a)*12.8,0,-a).lathe([[.5,0],[.32,.3],[.28,4.5],[.6,5]],6,'#5d332b',{vary:.2})}}
  g.at();const mesh=new T.Mesh(g.build(),dullMat);mesh.receiveShadow=true;G.add(mesh);
  const e=new Geo();for(let i=0;i<20;i++){const a=i/20*6.283;e.at(0,.02,0,Math.PI/2).ring(RADIUS+.1,.03,a,a+.2,3,'#fff')}const rim=new T.Mesh(e.build(),glowMat(M.rim,.7));G.add(rim);
  const hemi=new T.HemisphereLight(M.sky,M.gr,M.hi),sun=new T.DirectionalLight(M.sun,M.si);sun.position.set(-7,10,-15);const fill=new T.DirectionalLight(M.sky,.9);fill.position.set(6,5,12);G.add(hemi,sun,fill);
  sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,far:45});sun.shadow.bias=-.002;
  return{obj:G,obs,sun,M,rim}}
