import * as C from '../core.js';import assert from 'node:assert';
const V=(x,y,z)=>({x,y,z});let n=0;const ok=(m,c)=>{assert(c,m);n++;console.log('ok',m)};
ok('crossing blades touch',C.segseg(V(-1,0,0),V(1,0,0),V(0,-1,.05),V(0,1,.05)).d<.051);
const body={pbase:V(0,0,0),base:V(0,0,0),ptip:V(0,1.8,0),tip:V(0,1.8,0)};
ok('fast swing cannot skip through a body',!!C.sweep({pbase:V(-1.2,1.2,-.5),ptip:V(-1.2,1.2,.6),base:V(1.2,1.2,-.5),tip:V(1.2,1.2,.6)},body,.25));
ok('near miss is a miss',!C.sweep({pbase:V(-1.2,1.2,1),ptip:V(-1.2,1.2,2),base:V(1.2,1.2,1),tip:V(1.2,1.2,2)},body,.25));
ok('resting blade does no damage',C.cutDamage(.5)===0&&C.cutDamage(9)>C.cutDamage(3));
let w=new C.Weapon('twin');w.toggle(0);ok('joined: both ends light together, one hand',w.lit[1]&&w.hand(1)==='main');
ok('split works once',w.split()&&!w.split()&&w.hand(1)==='off');w.toggle(1);ok('halves switch independently',w.lit[0]&&!w.lit[1]);
ok('join needs hilts close',!w.join(.9)&&w.join(.2)&&w.lit[1]);ok('single cannot split',!new C.Weapon('single').split());
{const q=new C.Weapon('curved',true);ok('coupler gives any build two blades, joined',q.count===2&&q.joined&&q.split()&&q.hand(1)==='off'&&q.join(.1))}
{const q=new C.Weapon('pair',true);ok('coupled pair starts apart and can join',q.separate&&q.join(.1)&&q.joined)}
function duel(a,b,seed){const r=C.rng(seed),A=[new C.Brain('duelist',a,'balanced',r),new C.Brain('duelist',b,'balanced',r)],hp=[100,100];let d=5;
 for(let i=0;i<9000&&hp[0]>0&&hp[1]>0;i++){const ord=r()<.5?[0,1]:[1,0];for(const k of ord){const me=A[k],o=A[1-k],was=me.act,wt=me.t;
  const m=me.step(1/60,{dist:d,reach:1.6,threat:(o.act==='windup'&&d<2.4)||o.act==='strike',open:o.act==='recover'||o.act==='flinch',hp:hp[k]/100,mayAttack:true});d=Math.max(.8,d-m.fwd*2.6/60);
  if(was==='strike'&&wt>.13&&me.t<=.13&&d<1.9){if(o.act==='guard')me.flinch(.4);else{hp[1-k]-=20*me.sk.dmg;o.flinch()}}}}return hp[0]>hp[1]?0:1}
const rate=(a,b)=>{let x=0;for(let s=0;s<300;s++)x+=duel(a,b,s+1)===0;return x/300};
const r1=rate(4,0),r2=rate(3,1),r3=rate(2,2);console.log({expertVsBeginner:r1,advVsStd:r2,mirror:r3});ok('skill levels matter',r1>.85&&r2>.65&&Math.abs(r3-.5)<.12);
ok('waves grow',C.waveFor(1).length<C.waveFor(6).length&&C.waveFor(8)[0].skill>C.waveFor(1)[0].skill);console.log(n,'passed');
