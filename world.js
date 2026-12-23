// Town, shops, guns, roaming NPCs, spaceship travel and your home. Offline, like the rest.
let E,T,V,near=null,group=null,ship=null,cockpit=null,planets=[],fly={y:0,v:0,yaw:0,speed:0,state:'ground'},spawnT=8,gunMesh=null,cool=0,reloadT=0,fadeEl,useEl,ammoEl,cabin=null,busy=false;
const rnd=(a,b)=>a+Math.random()*(b-a);
export const GUNS={spitter:{n:'Ember spitter',price:0,dmg:16,rate:.28,mag:12,n2:1,spread:.012,speed:30},
  scatter:{n:'Shard scatter',price:150,dmg:11,rate:.7,mag:6,n2:6,spread:.09,speed:26},
  longbore:{n:'Longbore',price:250,dmg:55,rate:1,mag:5,n2:1,spread:0,speed:55}};
const WORLDS=[['bazaar','Saltreach (town)'],['rime','Rime'],['stratos','Stratos'],['cinder','Cinder'],['mire','Blackwater'],['highbough','Highbough']];
const PCOL={bazaar:'#d9a866',rime:'#dfeeff',stratos:'#f09a7a',cinder:'#c2401c',mire:'#5f7a48',highbough:'#4f9a52'};
const FURN={bed:['Bed',[[1,.35,2,0,.25,0,'#7a3b4a'],[.9,.14,.4,0,.5,-.7,'#eee3d0']]],table:['Table',[[1.3,.08,.8,0,.75,0,'#8a5a34'],[.1,.75,.1,.55,.37,.3,'#5a3a22'],[.1,.75,.1,-.55,.37,.3,'#5a3a22'],[.1,.75,.1,.55,.37,-.3,'#5a3a22'],[.1,.75,.1,-.55,.37,-.3,'#5a3a22']]],
  chair:['Chair',[[.5,.08,.5,0,.45,0,'#8a5a34'],[.5,.55,.08,0,.76,-.21,'#8a5a34'],[.4,.45,.4,0,.22,0,'#5a3a22']]],lamp:['Lamp',[[.08,1.4,.08,0,.7,0,'#444'],[.34,.28,.34,0,1.5,0,'#ffd28a',1]]],
  plant:['Plant',[[.35,.35,.35,0,.18,0,'#a8674a'],[.5,.6,.5,0,.65,0,'#4f8c4a']]],rug:['Rug',[[2,.02,1.4,0,.015,0,'#2f6f78']]],shelf:['Shelf',[[1.2,1.7,.35,0,.85,0,'#6a4228'],[1.1,.06,.4,0,.6,0,'#c9a070'],[1.1,.06,.4,0,1.15,0,'#c9a070']]]};
const box=(w,h,d,c,x,y,z,glow)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.8,emissive:glow?c:'#000',emissiveIntensity:glow?1.2:0}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m};
function sign(text,y){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#1b1230';g.fillRect(0,0,512,128);g.fillStyle='#ffd9b0';g.font='bold 58px Georgia';g.textAlign='center';g.fillText(text,256,84,490);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(2.2,.55),new T.MeshBasicMaterial({map:t,side:T.DoubleSide,fog:false}));m.position.y=y;return m}
const at=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
let spots=[];
function spot(x,z,r,label,f){spots.push({x,z,r,label,f})}
// ---------- setup ----------
export function init(env){E=env;T=env.T;V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);const D=E.D;
  D.coins??=100;D.plate??=0;D.guns??=['spitter'];D.gun??='spitter';D.home??=[{k:'bed',x:-3,z:-3,r:0},{k:'lamp',x:-1.5,z:-3.5,r:0}];D.planet??='bazaar';
  fadeEl=document.createElement('div');fadeEl.style.cssText='position:fixed;inset:0;background:#05030a;opacity:0;pointer-events:none;transition:opacity .35s;z-index:4';
  useEl=document.createElement('button');useEl.className='hot';useEl.style.cssText='position:fixed;left:50%;bottom:64px;transform:translateX(-50%);display:none;z-index:3';useEl.onclick=()=>use();
  ammoEl=document.createElement('div');ammoEl.style.cssText='position:fixed;left:50%;bottom:36px;transform:translateX(-50%);font-weight:700;text-shadow:0 1px 4px #000;pointer-events:none;display:none;z-index:3;white-space:nowrap';
  document.body.append(fadeEl,useEl,ammoEl);
  menus()}
const coins=n=>{E.D.coins+=n;E.save()};
export const maxHp=()=>100+E.D.plate*15;
export const inWorld=()=>['town','space','home'].includes(E.G.mode);
export const onKill=()=>{coins(10);if(inWorld())E.toast('+10 sparks')};
// ---------- guns ----------
export const gun={on:false,ammo:12};
function gunModel(k){const g=new T.Group(),long=k==='longbore'?.42:k==='scatter'?.26:.2;g.add(box(.045,.055,long,'#3d3846',0,.045,-long/2+.04),box(.035,.11,.045,'#6b4a3a',0,-.02,.03),box(.02,.02,long*.9,'#ff8a4a',0,.078,-long/2+.04,1));if(k==='scatter')g.add(box(.09,.04,.1,'#8a5a34',0,.04,-long+.08));if(k==='longbore')g.add(box(.03,.03,.14,'#2fd0c8',0,.11,-.05,1));return g}
function equip(on){gun.on=on;const P=E.P;if(gunMesh){E.S.remove(gunMesh);gunMesh=null}P.guarding=false;P.swing=P.queue=null;
  if(on){gunMesh=gunModel(E.D.gun);E.S.add(gunMesh);gun.ammo=GUNS[E.D.gun].mag;reloadT=0;P.w.setAll(false)}else P.w?.setAll(true);E.syncLit()}
export function toggleGun(){if(!E.G.on||E.G.mode==='space')return;equip(!gun.on);E.A.sfx('ok');E.toast(gun.on?GUNS[E.D.gun].n+' drawn':'Blade drawn')}
export function reload(){const s=GUNS[E.D.gun];if(!gun.on||reloadT>0||gun.ammo>=s.mag)return;reloadT=1.1;E.A.sfx('douse')}
export function fire(){if(!gun.on||!E.G.on||!E.P.alive||cool>0||reloadT>0)return;const s=GUNS[E.D.gun];if(gun.ammo<=0)return reload();gun.ammo--;cool=s.rate;
  const P=E.P,o=V(),d=V(0,0,-1);if(E.R.xr.isPresenting){const h=P.hands.main;if(!h)return;gunMesh.getWorldPosition(o);d.applyQuaternion(h.bare?E.cam.getWorldQuaternion(new T.Quaternion()):h.aim)}else{E.cam.getWorldPosition(o);d.transformDirection(E.cam.matrixWorld);if(P.lock?.alive){const to=P.lock.chest().sub(o).normalize();if(to.dot(d)>.96)d.copy(to)}}
  for(let i=0;i<s.n2;i++){const dd=d.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(s.spread)).normalize();E.shoot(o.clone().addScaledVector(dd,.35),dd,{m:{ember:'#ffb02e'},skill:2,alive:true,isP:true,team:'mine'},s.speed,s.dmg)}
  P.menace=.3;E.buzz(.8,50);if(!gun.ammo)reload()}
function gunStep(dt){cool-=dt;if(reloadT>0&&(reloadT-=dt)<=0){gun.ammo=GUNS[E.D.gun].mag;E.A.sfx('light')}
  const show=gun.on&&E.G.on;ammoEl.style.display=show&&!E.R.xr.isPresenting?'block':'none';if(show)ammoEl.textContent=reloadT>0?'Reloading…':`${GUNS[E.D.gun].n}  ${gun.ammo}/${GUNS[E.D.gun].mag}`;
  if(!gunMesh)return;const P=E.P,xr=E.R.xr.isPresenting;gunMesh.visible=xr||E.G.on;if(xr){const h=P.hands.main;if(!h){gunMesh.visible=false;return}gunMesh.position.copy(h.pos);gunMesh.quaternion.copy(h.bare?E.cam.getWorldQuaternion(new T.Quaternion()):h.aim)}
  else{E.cam.updateWorldMatrix(true,false);gunMesh.position.set(.19,-.17-(reloadT>0?.1:0)+(cool>0?cool*.02:0),-.42+(cool>0?cool*.08:0)).applyMatrix4(E.cam.matrixWorld);E.cam.getWorldQuaternion(gunMesh.quaternion)}}
// ---------- places ----------
function wipe(){if(group){E.S.remove(group);group.traverse(o=>{o.geometry?.dispose()});group=null}ship=null;spots=[];planets=[];near=null;if(cockpit){cockpit.removeFromParent();cockpit=null}E.S.background=null;const a=E.arena();if(a)a.obj.visible=true}
function makeShip(){const s=new T.Group();s.add(box(1.5,.5,2.6,'#c9b9b0',0,.8,0),box(.9,.4,.9,'#2fd0c8',0,1.2,-.4,1),box(3.2,.1,.9,'#a8432a',0,.75,.5),box(.25,.6,.25,'#444',-.6,.3,.8),box(.25,.6,.25,'#444',.6,.3,.8),box(.25,.6,.25,'#444',0,.3,-.9),box(.4,.3,.2,'#ff8a4a',0,.8,1.4,1));return s}
function stall(a,name,vendorShell,open){const[x,z]=at(a,9.2),g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,-z);g.add(box(2.2,.9,.6,'#8a5a34',0,.45,.5),box(2.6,.08,1.8,'#a8432a',0,2.45,0),box(.1,2.4,.1,'#5a3a22',-1.2,1.2,.7),box(.1,2.4,.1,'#5a3a22',1.2,1.2,.7));const s=sign(name,2.75);s.position.z=.9;g.add(s);group.add(g);
  const[vx,vz]=at(a,9.6);E.spawn({kind:'duelist',x:vx,z:vz,team:'neutral',job:'vendor',unarmed:true,shell:vendorShell,head:'disc'});const[px,pz]=at(a,8);spot(px,pz,1.7,'Talk: '+name,open)}
function villager(i){const a=rnd(0,6.28),[x,z]=at(a,rnd(3,8));E.spawn({kind:'duelist',x,z,team:'neutral',job:'wander',unarmed:true,shell:['#b56a4a','#6c7a4c','#e9dcc8','#56647a','#6a3850'][i%5],sex:i%2?'female':'male'})}
function guard(i){const route=[at(i*3.14,8),at(i*3.14+1.6,8),at(i*3.14+3.2,8),at(i*3.14+4.7,8)];E.spawn({kind:'duelist',skill:2,mood:'balanced',team:'mine',job:'patrol',route,x:route[0][0],z:route[0][1],shell:'#56647a',ember:'#6fe0d0'})}
function raider(){const a=rnd(0,6.28),[x,z]=at(a,12);if(Math.hypot(x-E.P.pos.x,z-E.P.pos.z)<6)return;E.spawn({kind:Math.random()<.2?'caster':Math.random()<.15?'brute':'duelist',skill:1,mood:'balanced',team:'foe',job:'patrol',route:[at(a+1,9),at(a+2.5,11),[x,z]],x,z})}
function ground(id){wipe();E.clear();E.setMap(id);E.props();E.D.planet=id;E.save();group=new T.Group();E.S.add(group);const town=id==='bazaar';
  const[sx,sz]=at(4.71,10.2);ship=makeShip();ship.position.set(sx,0,sz);group.add(ship);spot(sx,sz,2.6,'Board your ship',board);
  if(town){stall(1.05,'Hollow Kettle','#b56a4a',()=>openMenu('food'));stall(3.14,'Shellwright','#56647a',()=>openMenu('armor'));stall(5.75,'Glass & Iron','#3a3340',()=>openMenu('armory'));
    const[hx,hz]=at(2.2,10.8),door=new T.Group();door.position.set(hx,0,hz);door.rotation.y=Math.atan2(-hx,-hz);door.add(box(1.5,2.4,.3,'#c9a070',0,1.2,0),box(.9,1.9,.34,'#2a1d22',0,.95,0));const s=sign('Your place',2.75);s.position.z=.2;door.add(s);group.add(door);const[px,pz]=at(2.2,9.6);spot(px,pz,1.6,'Go inside',()=>travel(home))}
  for(let i=0;i<(town?5:1);i++)villager(i);for(let i=0;i<(town?2:1);i++)guard(i);if(!town)for(let i=0;i<3;i++)raider();spawnT=town?18:9}
function home(){wipe();E.clear();E.props();E.clearJars();const a=E.arena();a.obj.visible=false;group=new T.Group();E.S.add(group);E.S.background=new T.Color('#1b1230');
  const floor=box(11,.2,11,'#9a6a44',0,-.1,0);floor.castShadow=false;group.add(floor,box(11,3,.2,'#d9c9ac',0,1.5,-5.5),box(11,3,.2,'#d9c9ac',0,1.5,5.5),box(.2,3,11,'#c9b9a0',-5.5,1.5,0),box(.2,3,11,'#c9b9a0',5.5,1.5,0));
  const l=new T.PointLight('#ffd9a8',25,20,1.4);l.position.set(0,2.8,0);group.add(l,new T.HemisphereLight('#fff0d8','#6a4a3a',1));
  cabin=new T.Group();group.add(cabin);furnish();
  group.add(box(1,2.1,.1,'#2a1d22',0,1.05,5.36));spot(0,4.6,1.4,'Back to town',()=>travel(()=>{ground('bazaar');E.P.pos.set(0,0,3)}));spot(4.3,-4.3,2,'Furnish',()=>openMenu('furnish'));const s=sign('Furnish here',1.9);s.position.set(4.3,1.9,-5.3);group.add(s);
  E.P.pos.set(0,0,2.5);E.P.yaw=0;E.G.mode='home'}
function furnish(){cabin.clear();for(const f of E.D.home){const g=new T.Group();for(const[w,h,d,x,y,z,c,gl]of FURN[f.k][1])g.add(box(w,h,d,c,x,y,z,gl));g.position.set(f.x,0,f.z);g.rotation.y=f.r;cabin.add(g)}}
function place(k){const P=E.P,x=Math.max(-4.8,Math.min(4.8,P.pos.x-Math.sin(P.yaw)*1.8)),z=Math.max(-4.8,Math.min(4.8,P.pos.z-Math.cos(P.yaw)*1.8));E.D.home.push({k,x,z,r:P.yaw});if(E.D.home.length>40)E.D.home.shift();E.save();furnish()}
// ---------- space ----------
function fade(mid){busy=true;fadeEl.style.opacity=1;setTimeout(()=>{try{mid()}finally{busy=false;fadeEl.style.opacity=0}},E.fast?0:380)}
function travel(f){if(busy)return;gun.on&&equip(false);E.D.coins??=0;fade(()=>{f();if(E.G.mode!=='home'&&E.G.mode!=='space')E.G.mode='town';E.recentre()})}
function cock(){const c=new T.Group(),f=(w,h,d,col,x,y,z,g)=>{const m=box(w,h,d,col,x,y,z,g);m.castShadow=false;c.add(m)};f(1.8,.08,.5,'#3d3846',0,.98,-.95);f(.5,.03,.25,'#2fd0c8',0,1.04,-.92,1);f(.07,1.3,.07,'#3d3846',-.95,1.45,-.9);f(.07,1.3,.07,'#3d3846',.95,1.45,-.9);f(2,.07,.07,'#3d3846',0,2.1,-.9);f(2.2,.1,2,'#2a2430',0,-.05,0);return c}
function board(){if(busy||!ship)return;gun.on&&equip(false);E.P.w.setAll(false);E.syncLit();fade(()=>{const from=ship.position.clone();E.clear();E.clearJars();spots=[];E.G.mode='space';fly={y:0,v:0,yaw:0,speed:0,state:'ascent',pos:V(from.x,0,from.z)};ship.visible=false;cockpit=cock();E.rig.add(cockpit);E.toast('Hold Leap (Space) to climb. Stick or A/D steers.')})}
function space(){const id=E.D.planet;wipe();E.clearJars();E.arena().obj.visible=false;group=new T.Group();E.S.add(group);E.S.fog=null;E.S.background=new T.Color('#05030f');
  const n=900,p=new Float32Array(n*3);for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(220);v.toArray(p,i*3)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(p,3));const stars=new T.Points(sg,new T.PointsMaterial({color:'#fff',size:1.6,sizeAttenuation:false,fog:false}));group.add(stars);group.userData.stars=stars;
  const sun=new T.DirectionalLight('#fff2dd',2.5);sun.position.set(1,.6,.3);group.add(sun,new T.AmbientLight('#445',1));
  WORLDS.forEach(([k,name],i)=>{const a=i/WORLDS.length*6.283,r=90,m=new T.Mesh(new T.IcosahedronGeometry(11,2),new T.MeshStandardMaterial({color:PCOL[k],flatShading:true,roughness:.9}));m.position.set(Math.cos(a)*r,((i%3)-1)*12,Math.sin(a)*r);const s=sign(name,0);s.scale.setScalar(8);s.position.copy(m.position).add(V(0,15,0));group.add(m,s);planets.push({id:k,name,m,s})});
  const h=planets.find(q=>q.id===id).m.position;fly.pos=h.clone().multiplyScalar(.7);fly.yaw=Math.atan2(h.x,h.z);fly.y=fly.pos.y;fly.speed=0;fly.v=0;fly.state='space';cockpit=cock();E.rig.add(cockpit)}
function land(id){if(busy)return;fade(()=>{ground(id);E.arena().obj.visible=true;const s=ship.position;fly={state:'descent',y:25,v:0,yaw:0,speed:0,pos:V(s.x,25,s.z)};ship.visible=false;E.G.mode='space';cockpit=cock();E.rig.add(cockpit)})}
export function flyStep(dt){const P=E.P,xr=E.R.xr.isPresenting,K=E.K,st=E.stick;
  const turn=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+st.x,fwd=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-st.y,up=(K.Space||fly.up?1:0)-(K.ShiftLeft||fly.dn?1:0);
  if(fly.state==='ascent'){fly.yaw-=turn*.8*dt;fly.v+=(up*9-fly.v)*Math.min(1,dt*2);fly.pos.y=Math.max(0,fly.pos.y+fly.v*dt);if(fly.pos.y>45&&!busy)fade(space)}
  else if(fly.state==='descent'){fly.pos.y=Math.max(0,fly.pos.y-Math.max(1.5,fly.pos.y*.45)*dt);if(fly.pos.y<=0&&!busy){fade(()=>{cockpit.removeFromParent();cockpit=null;fly.state='ground';ship.visible=true;E.G.mode='town';P.pos.set(ship.position.x,0,ship.position.z+3);P.pos.y=0;P.yaw=Math.PI;P.pitch=0;E.rig.rotation.y=0;E.cam.position.set(0,1.62,0);E.recentre();E.toast('Touchdown')})}}
  else if(fly.state==='space'){fly.yaw-=turn*.9*dt;fly.speed+=(fwd*28-fly.speed)*Math.min(1,dt*1.2);fly.v+=(up*14-fly.v)*Math.min(1,dt*2);fly.pos.x+=-Math.sin(fly.yaw)*fly.speed*dt;fly.pos.z+=-Math.cos(fly.yaw)*fly.speed*dt;fly.pos.y=Math.max(-40,Math.min(40,fly.pos.y+fly.v*dt));
    const r=Math.hypot(fly.pos.x,fly.pos.z);if(r>150){fly.pos.x*=150/r;fly.pos.z*=150/r}
    near=null;for(const q of planets){const d=q.m.position.distanceTo(fly.pos);q.m.rotation.y+=dt*.05;q.s.lookAt(fly.pos);if(d<13){const out=fly.pos.clone().sub(q.m.position).setLength(13);fly.pos.copy(q.m.position).add(out);fly.speed*=.5}if(d<30)near={label:'Land on '+q.name,f:()=>land(q.id)}}
    group.userData.stars.position.copy(fly.pos)}
  if(!cockpit)return;const eye=1.62;P.yaw=fly.yaw;
  if(xr){cockpit.position.set(E.cam.position.x,0,E.cam.position.z);cockpit.rotation.y=0;E.rig.rotation.y=fly.yaw;E.rig.position.copy(fly.pos);const h=V(E.cam.position.x,0,E.cam.position.z).applyAxisAngle(V(0,1,0),fly.yaw);E.rig.position.sub(h)}
  else{E.rig.position.copy(fly.pos);E.rig.rotation.y=fly.yaw;E.cam.position.set(0,eye,0);E.cam.rotation.set(-.05,0,0)}}
// ---------- per frame ----------
export function use(){if(near&&E.G.on&&!busy){E.A.sfx('ok');near.f();return true}return false}
export function update(dt){const G=E.G;gunStep(dt);
  if(!G.on||!inWorld()){useEl.style.display='none';return}
  if(G.mode!=='space'){near=null;for(const s of spots)if(Math.hypot(E.P.pos.x-s.x,E.P.pos.z-s.z)<s.r)near=s}
  if(G.mode==='town'){spawnT-=dt;if(spawnT<=0){spawnT=E.D.planet==='bazaar'?22:10;if(E.husks.filter(h=>h.alive&&h.team==='foe').length<(E.D.planet==='bazaar'?2:4))raider()}}
  const key=E.R.xr.isPresenting?' (lower button)':matchMedia('(pointer:coarse)').matches?'':' (E)';useEl.style.display=near&&!E.R.xr.isPresenting?'block':'none';if(near){useEl.textContent=near.label+key;if(E.R.xr.isPresenting&&near!==update.last)E.toast(near.label+key)}update.last=near}
export function leave(){wipe();gun.on=false;if(gunMesh){E.S.remove(gunMesh);gunMesh=null}ammoEl.style.display=useEl.style.display='none'}
export function enter(){E.start('town');const id=E.D.planet;ground(id);E.P.pos.set(0,0,3);E.recentre();E.toast(`${E.D.coins} sparks in your pouch`)}
export function died(){E.D.coins=Math.max(0,E.D.coins-20);E.save()}
export const shipUp=(on,dn)=>{fly.up=on;fly.dn=dn};
export const debug={ground,home:()=>travel(home),board,space,land,get fly(){return fly},get near(){return near},get spots(){return spots}};
// ---------- menus ----------
function openMenu(s){E.G.on=false;document.exitPointerLock?.();document.body.classList.remove('play');E.show(s);E.placePanel()}
function menus(){const{SC,btn,txt,cyc}=E,D=E.D,again=()=>E.paint(),out=()=>btn('Back to the game',E.resume,1);
  const buy=(price,f)=>()=>{if(D.coins<price){E.A.sfx('no');E.say('Not enough sparks. Go break some raiders.')}else{coins(-price);f();E.A.sfx('win');E.say('Sold.')}again()};
  SC.who=()=>({title:'Who are you?',items:[txt('Pick your husk. You can change it later under Your husk.'),btn('Male',()=>{D.you.sex='male';E.save();E.dress();E.show('main')},1),btn('Female',()=>{D.you.sex='female';E.save();E.dress();E.show('main')},1)]});
  SC.food=()=>({title:'Hollow Kettle',items:[txt(`Sparks: ${D.coins}`),btn('Coalcake, heal 40 (10)',buy(10,()=>{E.P.hp=Math.min(E.P.max,E.P.hp+40)})),btn('Ember stew, full health (25)',buy(25,()=>{E.P.hp=E.P.max})),btn('Kettle tea, full breath (8)',buy(8,()=>{E.P.breath=100})),out()]});
  SC.armor=()=>({title:'Shellwright',items:[txt(`Sparks: ${D.coins}. Plating level ${D.plate} of 5, max health ${maxHp()}.`),...(D.plate<5?[btn(`Add plating, +15 health (${80+D.plate*60})`,buy(80+D.plate*60,()=>{D.plate++;E.P.max=maxHp();E.P.hp+=15}),1)]:[]),...Object.entries(E.X.WEAR).map(([k,sl])=>{const o={get v(){return D.you.wear[k]||'none'},set v(x){D.you.wear[k]=x}};return cyc(sl.n,o,'v',sl.o,null,E.dress)}),out()]});
  SC.armory=()=>({title:'Glass & Iron',items:[txt(`Sparks: ${D.coins}. In the field, press V (or the Gun button) to swap between gun and blade.`),...Object.entries(GUNS).map(([k,s])=>D.guns.includes(k)?btn(`${s.n}${D.gun===k?' (carried)':': carry it'}`,()=>{D.gun=k;E.save();if(gun.on)equip(true);again()},D.gun===k):btn(`Buy ${s.n} (${s.price})`,buy(s.price,()=>{D.guns.push(k);D.gun=k;E.save()}))),out()]});
  SC.furnish=()=>({title:'Furnish your place',items:[txt('A piece appears in front of where you were facing.'),...Object.entries(FURN).map(([k,[n]])=>btn('Add '+n.toLowerCase(),()=>{place(k);E.say(n+' placed.');again()})),btn('Remove the last piece',()=>{D.home.pop();E.save();furnish();again()}),out()]})}
