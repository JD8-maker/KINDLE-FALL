// All sound is made here from oscillators and noise.
let C,out,mus,noise,hums=[];export const vol={sfx:.8,music:.5};
export function wake(){if(C){if(C.state==='suspended')C.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{C=new A()}catch{return}
  const cmp=C.createDynamicsCompressor();cmp.connect(C.destination);out=C.createGain();mus=C.createGain();out.connect(cmp);mus.connect(cmp);noise=C.createBuffer(1,C.sampleRate,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;setVol();drone();setInterval(tune,600)}
export function setVol(){if(!C)return;out.gain.value=vol.sfx*.7;mus.gain.value=vol.music*.35}
export const hush=on=>{if(C)on?C.suspend():C.resume()};
let ear={x:0,z:0,r:0};export const listen=(x,z,r)=>{ear={x,z,r}};
function place(p){const g=C.createGain(),s=C.createStereoPanner();if(p){const dx=p.x-ear.x,dz=p.z-ear.z,d=Math.hypot(dx,dz);g.gain.value=1/(1+d*.22);s.pan.value=d<.3?0:Math.max(-.8,Math.min(.8,(dx*Math.cos(ear.r)-dz*Math.sin(ear.r))/d))}g.connect(s);s.connect(out);return g}
function tone(f,f2,t,g,type,to,at=0){const o=C.createOscillator(),a=C.createGain(),n=C.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);a.gain.setValueAtTime(0,n);a.gain.linearRampToValueAtTime(g,n+.006);a.gain.exponentialRampToValueAtTime(.0006,n+t);o.connect(a);a.connect(to);o.start(n);o.stop(n+t+.02)}
function hiss(t,g,f,f2,q,to,type='bandpass'){const s=C.createBufferSource(),b=C.createBiquadFilter(),a=C.createGain(),n=C.currentTime;s.buffer=noise;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+t);a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.0006,n+t);s.connect(b);b.connect(a);a.connect(to);s.start(n,Math.random()*.5);s.stop(n+t+.02)}
const FX={
  light(o){[392,523,784,1175].forEach((f,i)=>tone(f*.5,f,.5,.09,'triangle',o,i*.045));hiss(.4,.12,900,5200,2,o)},
  douse(o){[1175,784,392].forEach((f,i)=>tone(f,f*.5,.32,.07,'triangle',o,i*.04));hiss(.3,.08,3000,400,1,o)},
  swing(o,s=1){hiss(.2,.13*s,500,1900,1.4,o)},
  clash(o){const b=520+Math.random()*160;[1,1.48,2.31,3.17,4.4].forEach((m,i)=>tone(b*m,b*m*.985,.55-i*.07,.13/(i+1),'sine',o));hiss(.09,.35,4200,1500,1,o)},
  parry(o){[660,990,1485,2230].forEach((f,i)=>tone(f,f*1.01,1-i*.12,.13/(i+1),'sine',o));hiss(.12,.4,6000,2000,1,o)},
  cut(o){hiss(.16,.5,2600,500,.8,o);tone(190,70,.16,.3,'triangle',o);for(let i=0;i<3;i++)tone(1900+Math.random()*2400,900,.09,.06,'sine',o,.02+i*.03)},
  hurt(o){tone(130,48,.32,.55,'sine',o);hiss(.2,.25,500,160,.7,o)},
  shatter(o){hiss(.45,.5,3400,500,.6,o);for(let i=0;i<11;i++)tone(1100+Math.random()*3400,700,.12+Math.random()*.2,.05,'sine',o,Math.random()*.35);tone(230,45,.6,.3,'triangle',o)},
  shove(o){tone(95,32,.55,.7,'sine',o);hiss(.45,.4,240,1100,.6,o)},grab(o){tone(120,240,.5,.25,'triangle',o);hiss(.5,.12,300,800,3,o)},
  leap(o){hiss(.35,.25,300,1400,.8,o);tone(110,260,.3,.18,'sine',o)},dash(o){hiss(.24,.32,1300,260,.7,o)},
  cast(o){tone(200,820,.35,.13,'triangle',o);hiss(.3,.1,800,3000,3,o)},burst(o){hiss(.25,.35,1700,260,.7,o);tone(300,90,.25,.22,'triangle',o)},
  tick(o){tone(880,660,.06,.09,'triangle',o)},ok(o){tone(523,523,.12,.09,'triangle',o);tone(784,784,.2,.08,'triangle',o,.07)},no(o){tone(170,120,.18,.14,'triangle',o)},
  win(o){[392,494,587,784].forEach((f,i)=>tone(f,f,.7,.12,'triangle',o,i*.13))},lose(o){[392,349,294,196].forEach((f,i)=>tone(f,f*.98,.8,.12,'triangle',o,i*.18))},
  gong(o){[98,147,233,311].forEach((f,i)=>tone(f,f*.99,2.2-i*.3,.22/(i+1),'sine',o))},step(o){hiss(.06,.05,260,120,1,o)}};
export function sfx(n,pos,s){if(C&&C.state==='running'&&vol.sfx>0)FX[n](place(pos),s)}
// each lit blade sings like a rubbed glass rim, and bends up as it moves
export function hum(i,on,speed=0){if(!C)return;let h=hums[i];if(!h){if(!on)return;const g=C.createGain(),o=[1,1.503,2.01].map((m,k)=>{const q=C.createOscillator(),a=C.createGain();q.type=k?'sine':'triangle';q.frequency.value=(147+i*18)*m;a.gain.value=[.5,.3,.16][k];q.connect(a);a.connect(g);q.start();return[q,(147+i*18)*m]});g.gain.value=0;g.connect(out);h=hums[i]={g,o}}
  const n=C.currentTime,k=Math.min(1,speed/14);h.g.gain.setTargetAtTime(on?.035+.15*k:0,n,.05);for(const[q,f]of h.o)q.frequency.setTargetAtTime(f*(1+k*.55),n,.05)}
function drone(){for(const f of[55,82.5,110.4]){const o=C.createOscillator(),g=C.createGain(),l=C.createOscillator(),lg=C.createGain();o.type='triangle';o.frequency.value=f;g.gain.value=.12;l.frequency.value=.03+Math.random()*.06;lg.gain.value=.06;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(mus);o.start();l.start()}}
export const mood={heat:0};let beat=0,deg=3;const SC=[0,2,3,7,8,12,14,15];
function tune(){if(C.state!=='running'||vol.music<=0)return;beat++;if(mood.heat>0){if(beat%4===0)tone(58,36,.4,.8,'sine',mus);if(beat%4===2||beat%8===5)hiss(.12,.22,900,300,1,mus)}
  if(Math.random()<(mood.heat?.6:.34)){deg=Math.max(0,Math.min(7,deg+Math.floor(Math.random()*5)-2));const f=220*2**(SC[deg]/12);tone(f,f,1.7,.13,'sine',mus);tone(f*2.005,f*2,.8,.035,'sine',mus)}}
