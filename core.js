// Pure rules: no graphics in here, so node can test every line.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}),dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const mix=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)});
export const dist3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function segseg(p1,q1,p2,q2){
  const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r);let s=0,t=0;
  if(a<1e-9&&e<1e-9){}else if(a<1e-9)t=clamp(f/e,0,1);else{const c=dot(d1,r);
    if(e<1e-9)s=clamp(-c/a,0,1);else{const b=dot(d1,d2),den=a*e-b*b;s=den>1e-9?clamp((b*f-c*e)/den,0,1):0;
      t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}}}
  const a1=mix(p1,q1,s),b1=mix(p2,q2,t);return{d:dist3(a1,b1),p:mix(a1,b1,.5),s,t};
}
// A blade can cross a body between two frames, so test the path and not just where it ended.
export function sweep(A,B,r){
  const n=clamp(Math.ceil(Math.max(dist3(A.ptip,A.tip),dist3(B.ptip,B.tip))/.08),1,14);let best=null;
  for(let i=1;i<=n;i++){const u=i/n,h=segseg(mix(A.pbase,A.base,u),mix(A.ptip,A.tip,u),mix(B.pbase,B.base,u),mix(B.ptip,B.tip,u));
    if(h.d<=r&&(!best||h.d<best.d)){best=h;if(h.d<r*.4)break}}
  return best;
}
export const MIN_CUT=1.6;
export const cutDamage=(speed,mult=1)=>speed<MIN_CUT?0:Math.min(24,7+(speed-MIN_CUT)*1.1)*mult;

export const FORMS={
  single:{n:'Single blade',blades:1,speed:1,dmg:1,len:1},
  twin:{n:'Twin-ended (splits)',blades:2,speed:1.12,dmg:.85,len:.86},
  pair:{n:'Two blades',blades:2,speed:1.2,dmg:.75,len:.92},
  short:{n:'Short blade',blades:1,speed:1.5,dmg:.72,len:.62},
  curved:{n:'Curved sabre',blades:1,speed:1.12,dmg:.95,len:1},
  broad:{n:'Broadblade',blades:1,speed:.74,dmg:1.55,len:1.14}};
// Joined or split is a real state: it decides how many weapons exist and which hand owns which.
export class Weapon{
  // a coupler lets any build carry two blades that lock end to end or come apart
  constructor(form,coupler=false){this.form=form;this.coupler=coupler;this.joinable=form==='twin'||coupler;this.joined=form==='twin'||coupler&&form!=='pair';this.lit=[false,false]}
  get count(){return this.coupler?2:FORMS[this.form].blades}
  get separate(){return this.count===2&&!this.joined}
  hand(i){return i===1&&this.separate?'off':'main'}
  toggle(i){const on=!this.lit[i];if(this.joined)this.lit=[on,on];else this.lit[i]=on;if(this.count===1)this.lit[1]=false;return on}
  setAll(on){this.lit=[on,on&&this.count===2]}
  split(){if(!this.joinable||!this.joined)return false;this.joined=false;return true}
  join(gap,max=.35){if(!this.joinable||this.joined||gap>max)return false;this.joined=true;const on=this.lit[0]||this.lit[1];this.lit=[on,on];return true}
}
export const SKILLS=[
  {n:'Beginner',react:.6,guard:.12,windup:.85,rest:1.7,dmg:.55},
  {n:'Standard',react:.42,guard:.34,windup:.68,rest:1.2,dmg:.75},
  {n:'Experienced',react:.3,guard:.52,windup:.56,rest:.9,dmg:.9},
  {n:'Advanced',react:.21,guard:.68,windup:.47,rest:.68,dmg:1},
  {n:'Expert',react:.13,guard:.82,windup:.39,rest:.48,dmg:1.15}];
export const MOODS={
  balanced:{n:'Balanced',agg:1,space:0},aggressive:{n:'Aggressive',agg:1.6,space:-.2},
  defensive:{n:'Defensive',agg:.62,space:.35},tactical:{n:'Tactical',agg:.95,space:.2},
  supportive:{n:'Supportive',agg:.8,space:.1},independent:{n:'Independent',agg:1.15,space:0}};
export function rng(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export class Brain{
  constructor(kind,skill,mood,rand=Math.random){this.kind=kind;this.sk=SKILLS[skill];this.md=MOODS[mood];this.mood=mood;this.r=rand;this.act='circle';this.t=.4+rand();this.side=rand()<.5?-1:1;this.seen=0;this.judged=false;this.style=0;this.len=1}
  go(a,t){this.act=a;this.t=this.len=t}
  flinch(t=.45){this.go('flinch',t)}
  // a blocked blow leaves the attacker open, and better fighters use that
  blocked(){if(this.act==='guard'&&this.r()<.18+this.sk.guard*.62*Math.min(1.2,this.md.agg)){this.style=1+Math.floor(this.r()*2);this.go('windup',Math.max(.24,this.sk.windup*.6))}}
  // s: {dist, reach, threat, open, hp, mayAttack, passive}
  step(dt,s){
    this.t-=dt;const out={fwd:0,side:0};
    if(s.threat){this.seen+=dt;if(this.judged&&this.act!=='guard'&&(this.again=(this.again||0)+dt)>.55){this.again=0;this.judged=false}}else{this.seen=0;this.judged=false}
    const busy=this.act==='strike'||this.act==='flinch'||this.act==='cast'&&this.t>0;
    if(!busy&&!this.judged&&this.seen>=this.sk.react&&this.act!=='guard'&&this.kind!=='caster'){
      this.judged=true;const g=this.sk.guard*(this.mood==='defensive'?1.25:this.mood==='aggressive'?.75:1);
      if(this.r()<g&&!(this.act==='windup'&&this.t<this.len*.4))this.go('guard',.45+this.r()*.4)}
    const range=this.kind==='caster'?7:s.reach*.92,rest=this.sk.rest/this.md.agg;
    switch(this.act){
      case'flinch':if(this.t<=0){if(this.kind!=='caster'&&s.dist<3.4&&!s.passive&&this.r()<this.sk.guard)this.go('guard',.5+this.r()*.4);else this.go('circle',.2)}out.fwd=-.4;break;
      case'guard':if(this.t<=0){if(s.threat)this.t=.2;else if(this.r()<.35*this.md.agg&&s.dist<range&&s.mayAttack&&!s.passive)this.wind();else this.go('circle',rest*.4)}break;
      case'windup':out.fwd=s.dist>range*.8?.9:0;if(this.t<=0)this.go('strike',this.kind==='brute'?.38:.27);break;
      case'strike':out.fwd=s.dist>range*.6?.7:0;if(this.t<=0)this.go('recover',.3+(1-this.sk.guard)*.35);break;
      case'recover':out.fwd=-.25;if(this.t<=0)this.go('circle',rest*(.6+this.r()*.6));break;
      case'cast':if(this.t<=0)this.go('circle',rest*1.4);break;
      default:{
        const want=range+this.md.space+(s.mayAttack?0:1.1)+(this.mood==='tactical'&&!s.open?.35:0);
        out.fwd=clamp((s.dist-want)*1.6,-.8,1);out.side=s.dist<want+2?this.side*.55:0;
        if(this.r()<dt*.35)this.side*=-1;
        if((this.mood==='defensive'||this.mood==='supportive')&&s.hp<.3)out.fwd=Math.min(out.fwd,s.dist<4?-.8:0);
        if(this.t<=0&&s.mayAttack&&!s.passive){
          if(this.kind==='caster'){if(s.dist<14)this.go('cast',this.sk.windup*1.3)}
          else if(s.dist<range+.55||s.open&&s.dist<range+1)this.wind()}}}
    return out;
  }
  wind(){this.style=Math.floor(this.r()*4);this.go('windup',this.sk.windup*(this.kind==='brute'?1.3:1))}
}
export const waveFor=n=>{const c=Math.min(6,1+Math.ceil(n*.7)),o=[];for(let i=0;i<c;i++)o.push({kind:n>=3&&i%4===3?'brute':n>=2&&i%3===1?'caster':'duelist',skill:clamp(Math.floor((n-1)/2.2)+(i===0&&n%3===0?1:0),0,4),mood:['balanced','aggressive','tactical','defensive'][(i+n)%4]});return o};
