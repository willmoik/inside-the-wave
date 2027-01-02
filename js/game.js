{
/* ================= setup ================= */
const VER='26'; // both screens must run the same one: raise it, and ?v= in index.html, with every release
const $=i=>document.getElementById(i),cv=$('c');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const norm=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
// times of day: the sun always sits behind the wave, so its light comes through the water
const DAYS=[
 {n:'Morning',el:25,az:36,I:3.1,sun:[1,.93,.80],zen:[.075,.25,.60],hor:[.50,.72,.90],abs:[.62,.105,.058],sca:[.07,.50,.60],body:[.010,.115,.185],land:[.16,.30,.12],cov:.50,seed:3.1,warm:.0,exp:.80},
 {n:'Late afternoon',el:13,az:33,I:3.0,sun:[1,.74,.42],zen:[.11,.24,.48],hor:[.92,.66,.42],abs:[.50,.115,.085],sca:[.14,.66,.52],body:[.012,.105,.135],land:[.20,.24,.10],cov:.43,seed:8.4,warm:.6,exp:.84},
 {n:'Sunset',el:6,az:29,I:2.7,sun:[1,.50,.24],zen:[.13,.15,.36],hor:[.98,.42,.28],abs:[.26,.105,.115],sca:[.40,.60,.46],body:[.034,.110,.170],land:[.16,.13,.12],cov:.43,seed:14.7,warm:.9,exp:1.0},
 {n:'First light',el:9,az:35,I:2.6,sun:[1,.72,.56],zen:[.15,.25,.46],hor:[.90,.68,.66],abs:[.48,.115,.075],sca:[.12,.58,.60],body:[.014,.100,.150],land:[.14,.20,.15],cov:.48,seed:21.3,warm:.4,exp:.98}];
let day=DAYS[0],SUN=[0,1,0],SUNC=[1,1,1],TA,TB,MT={},OB={},tex,skyRT,ready=false;

// one tileable texture: ripple slopes in RG, foam lace in B, soft noise in A
function noiseTex(){const n=512,h=new Float32Array(n*n),a=new Float32Array(n*n),b=new Float32Array(n*n);
  const lat=(per,seed)=>{const r=new Float32Array(per*per);let s=seed;for(let i=0;i<r.length;i++){s=(s*16807)%2147483647;r[i]=s/2147483647}return(x,y)=>{x*=per;y*=per;const i=floor(x),j=floor(y),f=x-i,k=y-j,u=f*f*(3-2*f),v=k*k*(3-2*k),q=(a,b)=>r[((b%per+per)%per)*per+((a%per+per)%per)];return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)}};
  const fa=[8,16,32,64,128].map((p,i)=>lat(p,77+i*31)),fh=[10,21,43,87,150].map((p,i)=>lat(p,177+i*13));
  const wor=(per,seed)=>{const r=[];let s=seed;for(let i=0;i<per*per*2;i++){s=(s*16807)%2147483647;r.push(s/2147483647)}return(x,y)=>{x*=per;y*=per;const i=floor(x),j=floor(y);let d1=9,d2=9;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const k=(((j+q)%per+per)%per*per+((i+p)%per+per)%per)*2,dx=i+p+r[k]-x,dy=j+q+r[k+1]-y,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}return sqrt(d2)-sqrt(d1)}};
  const w1=wor(11,5),w2=wor(26,9),w3=wor(58,15),wx=lat(9,501),wy=lat(9,733);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,k=j*n+i;let s=0,m=.5,t=0,mm=.5;for(let o=0;o<5;o++){s+=fa[o](x,y)*m;m*=.5;t+=(1-abs(fh[o](x,y)*2-1))*mm;mm*=.46}a[k]=s;h[k]=t;
    const X=x+(wx(x,y)-.5)*.09,Y=y+(wy(x,y)-.5)*.09;b[k]=cl(1-min(w1(X,Y)*2.3,1))*.55+cl(1-min(w2(X,Y)*2.2,1))*.30+cl(1-min(w3(X,Y)*1.9,1))*.15}
  const d=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,R=j*n+(i+1)%n,U=((j+1)%n)*n+i;d[k*4]=cl(.5-(h[R]-h[k])*7)*255;d[k*4+1]=cl(.5-(h[U]-h[k])*7)*255;d[k*4+2]=cl(b[k]*1.12)*255;d[k*4+3]=cl((a[k]-.48)*1.7+.5)*255}
  return STAGE.picture({data:d,width:n,height:n})}

const VS=20;let verts;
const ME={};let TC;
function buildMesh(){const ix=new Uint32Array((NU-1)*(NP-1)*6);let k=0;for(let a=0;a<NU-1;a++)for(let b=0;b<NP-1;b++){const i=a*NP+b;ix.set([i,i+1,i+NP,i+1,i+NP+1,i+NP],k);k+=6}const index=new THREE.BufferAttribute(ix,1);
  for(const [name,lo,hi] of [['calm',TC,TB],['breaking',TB,TA]]){const v=new Float32Array(NU*NP*VS);for(let a=0;a<NU;a++)for(let b=0;b<NP;b++){const i=a*NP+b;v.set([US[a],hi.Q[i*2],hi.Q[i*2+1],lo.Q[i*2],lo.Q[i*2+1],hi.nor[i*3],hi.nor[i*3+1],hi.nor[i*3+2],lo.nor[i*3],lo.nor[i*3+1],lo.nor[i*3+2],0,hi.ao[i],hi.tau[i],hi.foam[i],0,lo.ao[i],lo.tau[i],lo.foam[i],TS[b]],i*VS)}
    ME[name]={v,lo,hi,geo:STAGE.packed(v,{aU:1,aP:4,aNA:3,aNB:3,aA:4,aB:4,aR:1},index,{live:1})}}}
function setDay(d){day=d;const e=d.el*PI/180,a=d.az*PI/180;SUN=[cos(e)*cos(a),sin(e),cos(e)*sin(a)];SUNC=d.sun.map(v=>v*d.I);
  const m=hypot(SUN[1],SUN[2]);for(const T of [TA,TB,TC])shade(T,[[-SUN[2]/m,SUN[1]/m]],0);
  for(const M of Object.values(ME)){for(let i=0;i<NU*NP;i++){M.v[i*VS+11]=M.hi.th[i]/m;M.v[i*VS+15]=M.lo.th[i]/m}M.geo.buf.needsUpdate=true}
  STAGE.pass(MT.bake,{uSun:SUN,uSunC:SUNC,uHor:d.hor,uZen:d.zen,uLand:d.land,uCov:d.cov,uSeed:d.seed,uKind:d.kind||0,uTex:tex},skyRT,24)}

/* render targets */
let RT={},W=0,H=0,scale=1,samples=4;try{scale=min(1,max(.45,(+localStorage.getItem('awe-scale')||1)*1.05))}catch(e){}
function size(){const dpr=min(devicePixelRatio||1,2),cw=innerWidth,ch=innerHeight,base=min(dpr,sqrt(1150000/(cw*ch))),k=base*scale;W=round(cw*k);H=round(ch*k);STAGE.R.setSize(W,H,false);
  for(const r of Object.values(RT).flat())r.dispose();const T_=STAGE.target,bl=[];let w=W,h=H;for(let i=0;i<5;i++){w=max(2,w>>1);h=max(2,h>>1);bl.push(T_(w,h))}
  RT={main:T_(W,H,{depthBuffer:true,resolveDepthBuffer:false,samples:STAGE.HDR&&!STAGE.R.extensions.has('EXT_color_buffer_float')?0:samples}),bl,ray:T_(max(2,W>>2),max(2,H>>2))}}

/* ================= surfing ================= */
// positions are in the frame of the wave: x runs down the line from the curl, q toward the beach, y up
const G=9.8;let T=0,Hw=3.4,hol=.6,amp=1,xc=0,lab=0,c0=9,phase='title',tPhase=0,vp=7,ride=null,wetLens=0,fade=0,awe=0,slow=1,expo=1,curlOn=0;
const S={u:60,r:CREST,vx:0,vs:0,th:0,om:0,label:0,crouch:.2,stall:0,drive:0,lean:0,tube:0,tubeT:0,best:0,t:0,v:0,g:0,hit:0};
const inp={x:0,y:0,down:0};
const colOf=uh=>{let a=0,b=NU-1;while(b-a>1){const m=(a+b)>>1;US[m]<=uh?a=m:b=m}return a};
let form=0;
function get(u,r){const c=form<1,TA_=c?TB:TA,TB_=c?TC:TB,hm=c?form:hol;const uh=u/Hw,a=min(colOf(uh),NU-2),f=cl((uh-US[a])/(US[a+1]-US[a])),b=min(floor(r),NP-2),k=r-b;const s=(T,i)=>lerp(lerp(T[a*NP+b],T[a*NP+b+1],k),lerp(T[(a+1)*NP+b],T[(a+1)*NP+b+1],k),f);
  const q2=(T,d)=>lerp(lerp(T.Q[(a*NP+b)*2+d],T.Q[(a*NP+b+1)*2+d],k),lerp(T.Q[((a+1)*NP+b)*2+d],T.Q[((a+1)*NP+b+1)*2+d],k),f);
  return{q:lerp(q2(TB_,0),q2(TA_,0),hm)*Hw,y:lerp(q2(TB_,1),q2(TA_,1),hm)*Hw*amp+chop(u,lerp(q2(TB_,0),q2(TA_,0),hm),lerp(s(TB_.tau),s(TA_.tau),hm)*Hw),tau:lerp(s(TB_.tau),s(TA_.tau),hm)*Hw,th:lerp(s(TB_.th),s(TA_.th),hm)*Hw,ao:lerp(s(TB_.ao),s(TA_.ao),hm)}}
const chop=(u,q,tau)=>{const X=u+xc,Y=tau+lab;return sm(1.5,9,abs(q))*sm(44,30,abs(q))*(.20*sin(X*.0429515+Y*.0859029+T*.85)+1.1*SEA.height(X,Y))};
function rowAt(u,tau){let a=0,b=NP-1;for(let i=0;i<15;i++){const m=(a+b)/2;get(u,m).tau<tau?a=m:b=m}return(a+b)/2}
// height comes from the two mesh rows either side, so whatever floats sits on the water you can see
function frame(u,r){const p=get(u,r),r0=floor(r),y0=get(u,r0),y1=get(u,min(NP-1.01,r0+1)),qk=y1.q-y0.q;if(phase!='drop'&&abs(qk)>.4)p.y=lerp(y0.y,y1.y,cl((p.q-y0.q)/qk));const a=get(u,max(0,r-.7)),b=get(u,min(NP-1.01,r+.7)),dq=a.q-b.q,dy=a.y-b.y,l=hypot(dq,dy)+1e-6,e=.4,c=get(u+e,r),d=get(u-e,r);const up=[0,dy/l,-dq/l],n2=[0,-dq/l,-dy/l];
  const tx=norm([2*e,c.y-d.y,-(c.q-d.q)]);let n=norm(cross(tx,up));if(dot(n,n2)<0)n=n.map(v=>-v);return{p,pos:[u,p.y,-p.q],up,n,tx,ds:l/1.4,sl:dy/l}}
const tubeAt=u=>hol*sm(.2,-1.2,u/Hw)*sm(-5.6,-4.9,u/Hw);
const DOWN=-1.15; // how far off the line of the wave the board points at takeoff: nearly straight at the beach
const STROKE=2.7,rnd=(a,b)=>a+random()*(b-a);
function paddleWake(dt){if(random()<dt*30&&bd.hands)for(const [h,o] of bd.hands){const s=sin(T*STROKE*2+o);if(s<.05&&s>-.75)drops.push({p:add(h,[rnd(-.05,.05),.03,rnd(-.05,.05)]),v:[rnd(-.9,.1),rnd(.3,1.3),rnd(-.4,.4)],s:rnd(.03,.09),a:rnd(.25,.6),t:0,l:rnd(.25,.55),q:random()*60,sea:1})}
  trail(S.u+xc-.38,S.label-.82,dt)}
function trail(x,l,dt){const n=wake.length;if(n>1&&T-wake.at.t<.028){wake[n-1].x=x;wake[n-1].l=l}else{wake.push({x,l,w:.1});wake.at={t:T};if(wake.length>70)wake.shift()}}
let wv=null,nth=0,big=0;
// five breaks. mir -1 is a left: the whole picture and the controls are flipped, the physics never knows
const SPOTS=[
 {n:'Pipeline',w:'Oahu',d:'Heavy barrels. Goes left',mir:-1,land:0,day:0,tube:1,over:{}},
 {n:'Waikiki',soft:1,w:'Oahu',d:'Small, slow and mellow',mir:1,land:1,day:1,H:[1.85,2.15],peel:.86,len:44,hol:[.0,.06],over:{sca:[.10,.66,.60],body:[.012,.150,.190],land:[.20,.24,.13],cov:.56}},
 {n:'Malibu',w:'California',d:'Long, clean walls to carve',mir:1,land:2,day:1,H:[2.35,2.75],peel:.84,len:46,hol:[.05,.16],over:{body:[.016,.100,.115],sca:[.16,.56,.42],land:[.40,.29,.13],cov:.66,zen:[.10,.25,.50],hor:[.86,.70,.52]}},
 {n:'Jeffreys Bay',w:'South Africa',d:'Fast, with short barrels',mir:1,land:3,day:3,H:[2.95,3.4],peel:1.0,tube:.5,over:{land:[.34,.31,.20],cov:.60}},
 {n:'Nazaré',w:'Portugal',d:'Giant. Survive the drop',mir:1,land:4,day:2,H:[6.4,7.6],peel:.84,len:28,hol:[.10,.22],over:{el:12,sun:[1,.80,.62],zen:[.14,.21,.32],hor:[.66,.66,.66],abs:[.60,.13,.10],sca:[.08,.40,.40],body:[.012,.075,.095],land:[.30,.22,.14],cov:.40,warm:.2,exp:1.0}}];
let STEER=+(/[?&]steer=(\d)/.exec(location.search)||[0,4])[1];
let AHEAD=.32;
const RIG=makeRig();
let awesomeDolph=/[?&]dolphins/.test(location.search);
let spot=0;try{spot=cl(floor(+(localStorage.getItem('awe-spot')??1)||0),0,4)}catch(e){}
const SP=()=>SPOTS[spot],qs=()=>spot?sqrt(Hw/3.4):1; // big waves are faster in the same shape
function showSpot(){if(role!='board'&&lined)showLine();marks();cv.style.transform=SP().mir<0?'scaleX(-1)':'';}
function setSpot(i){i=cl(floor(+i||0),0,4);if(i==spot&&phase=='title')return;spotNext=i;if(phase=='title'){goSpot();startSet();phase='title';light(0);cam.cut=1}else{again()}}
let spotNext=-1;function goSpot(){if(spotNext<0)return;spot=spotNext;spotNext=-1;nth=0;big=0;try{localStorage.setItem('awe-spot',spot)}catch(e){}showSpot()}
// every wave is its own shape: how tall, how fast it runs, where it opens and where it shuts
function newWave(){const P=SP(),k=nth%4;if(P.hol){const H=rnd(...P.H)+min(big,4)*.04*P.H[0],w={H,kind:k,peel:10.75*Math.pow(H/3.4,.5)*P.peel*rnd(.98,1.02),plan:[],len:P.len*rnd(.9,1.1),far:(nth?56:66)*max(.8,H/3.4)};
   // no barrel here: it stands up and backs off in long sections
   w.sec=[];for(let t=0;t<w.len;){const a=rnd(3.6,5.2),b=rnd(3.2,4.4),h=rnd(...P.hol);w.plan.push([t,t+a,h]);t+=a;w.plan.push([t,t+b,min(.33,h+.13)]);w.sec.push([t,t+b]);t+=b}nth++;return w}
  const H=P.H?rnd(...P.H):cl([2.95,3.35,3.15,4.15][k]+big*.24+rnd(-.10,.16),2.9,5.2),w={H,kind:k,peel:10.75*Math.pow(H/3.4,.5)*([.95,1.05,.98,1.0][k])*(P.peel||1)*rnd(.98,1.02),plan:[],len:0};let t=0;
  const [n,a0,a1,b0,b1]=P.tube<1?[4,2.6,4.2,6,8.5]:[[3,4.2,5.5,5.5,7.5],[3,6.5,8.5,3,4],[2,10,13,5,6.5],[3,8,10.5,3.4,4.6]][k];if(P.tube<1||k==0||k==2){const b=rnd(3,4.5);w.plan.push([0,b,rnd(.14,.24)]);t=b}
  for(let i=0;i<n;i++){const a=rnd(a0,a1);w.plan.push([t,t+a,k==0&&P.tube==1?rnd(.72,.86):rnd(.9,1)]);t+=a;if(i<n-1){const b=rnd(b0,b1);w.plan.push([t,t+b,rnd(.14,.3)]);t+=b}}w.len=t;w.sec=w.plan.filter(p=>p[2]>.6).map(p=>[p[0],p[1]]);w.far=nth?[62,46,46,50][k]:58;nth++;return w}
function startSet(){CLIP.reset();CLIP.clearFile();$('end').hidden=true;wv=newWave();wv.first=!tries;if(wv.first)wv.far*=1.35;wv.dolph=awesomeDolph||random()<1/7;Hw=wv.H;lab=0;ride=null;S.label=wv.far;amp=.5;hol=0;form=0;xc=random()*200;c0=sqrt(1.2*2*G*Hw);S.u=6.8*Hw;Object.assign(S,{hints:{},hush:0,passive:0,act:0,low:0,claim:0,wob:0,cueT:0,vx:0,vs:0,th:0,om:0,t:0,tubeT:0,best:0,tube:0,hit:0,lean:0,w:0,aim:0,was:0,made:0,held:0,far:0,trip:0,why:'',wd:0,n0:0,flow:0,glide:0,miss:0,dig:0,hang:0,lift:0,psi:DOWN,set:0,str:0,turns:0,same:0,step:0,lastK:'',idleF:0,base:0,extra:0,moves:0,mv:'',mvT:-9,bestM:0,bestN:'',fl:0,fe:0,feB:0,feT:-9,fanT:0,fanQ:0,topY:0,topU:9,topV:0,deep:0,deepNow:0,burst:0,bal:0,rideIn:0,foamT:0,foIn:0,fo:0,rh:0,rhP:0,rhB:0,rhN:0,rhC:0,rhT:0,rhLog:null,up_:0,done:0,dolph:0,top:0,ps:null,pump:null,combo:0});phase='wait';tPhase=0;curlOn=0;S.rode=S.beat=S.load=S.kick=S.pts=S.pumps=S.still=S.full=0;S.beat_=-9;PW.sit=1;PW.stand=PW.low=PW.prone=0;wake.length=0;RIG.drop();bd.ar=null;bd.f=null;S.newSea=1;S.r=rowAt(S.u,S.label);cam.cut=1}
function catchIt(){phase='drop';tPhase=0;S.t=0;ride={on:0,t0:0};S.vx=1.8;{const tl=!!inp.a,h=tl?(STEER==2?-1.2:swing_(inp.h||0)):0;S.psi=tl?0:DOWN;S.h0=inp.h||0;S.aim=tl?min(h,-.95):DOWN;S.th=S.aim-.1;S.yt=S.aim}S.set=0;S.str=0;S.commit=0;const f=frame(S.u,S.r);S.vs=c0*sqrt(max(1-f.p.y/Hw*KAP,.12))*.75;ox=px;oy=py;inp.x=inp.y=0;S.dth=0;S.hi=S.lo=undefined;S.out=0;S.dig=0;S.hang=0;S.miss=0;keys();swellSound()}
// how well the board is set to be picked up: nose down, flat across, pointing at the beach and not along the wave
// one steering input from the twist and the lean together, as a share of a full 40 degree turn
const wheel=()=>{const u=(inp.h||0)+.6*(inp.a?past(inp.a[0],2.5):0);return Math.sign(u)*min(1.5,abs(u)/.70)};
// fine near the middle, stronger the further you turn, and calmer the faster you go
const curve=(w,m)=>Math.sign(w)*(m*abs(w)+(1-m)*w*w);
// turns get sharper as a session goes on: each good turn or made barrel adds a little, and a new surfer starts over
let skill=0;const CB=[1.45,2.0],CC=[1.05,1.35],learn=k=>skill=min(1,skill+k);
const swing_=h=>STEER==1||STEER>2?1.2*curve(wheel(),.45)*lerp(1.12,.86,sm(5,14,(S.v||6)/qs()))*(1+.2*cl(-(S.w||0))):h*(1.25+.35*abs(h)),entry=a=>sm(2,6.5,a[1]*57.3)*sm(-.20,-.36,a[2])*sm(-2,-1.7,a[2])*sm(.7,.45,abs(a[0]));
const tl_=()=>!!inp.a;
/* ---- in the whitewater ----
   small foam does not throw you on contact. it is half air, so the fins and rails grip less and the board answers slowly; it shakes the board, takes your speed along
   the wave, and shoves you at the beach. what throws you is being caught side on, or with weight on the nose. weight back and the nose at the beach and you can ride it in.
   fo is how deep in it you are, bal how near you are to losing it */
// the same foam you can see, read off the wave under the tail of the board
const foamAt=(u,r)=>{const a=colOf(u/Hw),b=min(round(r),NP-1),i=min(a,NU-1)*NP+b;return lerp(TB.foam[i],TA.foam[i],hol)};
function foamy(dt,uh,back,fwd,mag){const touch=SP().soft&&S.t>2?sm(.3,.8,max(foamAt(S.u,S.r),foamAt(S.u-.55*cos(S.th),S.r+.55*sin(S.th)/max(.02,frame(S.u,S.r).ds)))):0,fo=S.fo=damp(S.fo||0,touch*lerp(.4,1,sm(.2,-1.6,uh)),9,dt);if(fo<.02){S.bal=max(0,(S.bal||0)-dt*.9);if(uh>-1.2)S.foamT=0;else S.foamT=(S.foamT||0)+dt;S.foIn=uh>.3?0:S.foIn;return 0}
  const side=abs(cos(S.th));if(!S.foIn&&fo>.12){S.foIn=1;S.bal=(S.bal||0)+.10+.22*side*sm(4,11,S.v)+.12*fwd;S.kick=max(S.kick||0,.5);boom(.35);for(let i=0;i<22;i++)drops.push({p:add(man?man.pos:[S.u,0,0],[rnd(-.7,.7),.1,rnd(-.4,.4)]),v:[rnd(-3,2),rnd(1.5,5),rnd(-4,1)],s:rnd(.06,.3),a:rnd(.25,.55),t:0,l:rnd(.4,.9),q:random()*60})}
  // a board coming round off the foam is being turned by it, not tripped by it
  const turning=sm(.7,1.8,abs(S.om));S.bal=max(0,S.bal+dt*fo*(.16+.95*side*(1-.6*turning)+.60*fwd+.15*mag*(1-turning)-.50*back-.46*(1-side)));
  S.foamT=uh<-1.7?(S.foamT||0)+dt:max(0,(S.foamT||0)-dt*2);
  const q=T*1.0,b=fo*(.5+S.bal);S.om+=dt*b*(9*sin(q*11.3)+7*sin(q*17.9+1.3));
  S.vx-=dt*fo*(.55*max(0,S.vx)+1.1);if(uh>-2&&S.v<11)S.vx+=dt*fo*9*back*sm(.2,.8,cos(S.th));if(random()<dt*26*fo)drops.push({p:add(man?man.pos:[S.u,0,0],[rnd(-.9,.9),.05,rnd(-.3,.4)]),v:[rnd(-3,1),rnd(.8,3),rnd(-3,1)],s:rnd(.05,.22),a:rnd(.2,.45),t:0,l:rnd(.3,.7),q:random()*60});
  return fo}
// two clocks. PACE slows the sea: the curl, the lip, the water, foam and spray. once you are up, the surfer keeps normal time,
// so there is more time to see what the wave is doing and no less quickness to answer it
let PACE=.85;const wk=()=>phase=='drop'?PACE:1;
function step(dt){const wd=dt*wk();
  T+=wd;if(phase!='title')lab+=c0*wd;tPhase+=dt;S.t+=dt;S.wt=S.t<.1?0:(S.wt||0)+wd;
  if(phase=='title'||phase=='wait'){
    // floating: you are a piece of the water until the wave takes you
    const near=sm(70,20,S.label-lab);amp=phase=='title'?0:lerp(.5,1,near)*sm(0,3,tPhase);if(S.paddle>.02){const v=S.paddle*(1.9+.9*sin(T*STROKE*2)**2);xc+=v*.41*dt;S.pv=v*.41;S.label+=v*.91*dt;paddleWake(dt)}S.r=rowAt(S.u,S.label-lab);const p=get(S.u,S.r);S.v=0;
    S.paddle=damp(S.paddle||0,inp.down&&phase=='wait'?1:0,3,dt);
    
    if(phase=='wait'){const lift=p.y/Hw,A=inp.a,up_=S.label-lab>0;S.lift=lift;if(!A){if(lift>.50&&up_&&S.paddle>.25)return catchIt()}else if(up_&&lift>.1){const d=A[1]*57.3,on=S.paddle>.25;S.glide=damp(S.glide||0,on?entry(A):0,8,dt);S.miss=!on?3:A[2]>-.28?2:abs(A[0])>.55?4:d<6?1:S.miss||1;S.dig=on&&d>33?(S.dig||0)+dt:0;if(S.dig>.3&&lift>.3)return wipe('Too steep');if(lift>.46&&S.glide>.5)return catchIt()}else if(!up_)S.glide=0;if(S.label-lab<-16&&!trans)after()}
    return}
  if(phase=='under'){if(tPhase<TUMBLE&&RIG.rag){xc+=(S.tv||0)*dt;if(T-profT>.03){profT=T;S.u=RIG.rag.p.thL[0];profile(S.u)}RIG.tumble(dt,swirl);S.rough=damp(S.rough,.35,.45,dt);
      const h=RIG.rag.p;if(random()<dt*50){const k=['nk','thL','knR','wrL','bn','bt'][floor(random()*6)],p=h[k];if(surfaceAt(-p[2])-p[1]>-.25)drops.push({p:[p[0],max(p[1],surfaceAt(-p[2])),p[2]],v:[rnd(-3,1),rnd(1,4.5),rnd(-2.5,1.5)],s:rnd(.10,.55),a:rnd(.2,.5),t:0,l:rnd(.4,.9),q:random()*60})}return}
    S.held+=dt;if(S.held>2.2)after();return}
  if(phase=='over'&&S.rideIn){S.u-=vp*dt;xc+=vp*wd*0;S.th=damp(S.th,-1.45,2,dt);S.om=0;S.w=damp(S.w,-.3,3,dt);S.lean=damp(S.lean,0,3,dt);S.r=damp(S.r,rowOf(18.6),1.2,dt);const f=frame(S.u,S.r);if(random()<dt*22)drops.push({p:add(f.pos,[rnd(-.9,.9),.05,rnd(-.3,.4)]),v:[rnd(-3,1),rnd(.8,3),rnd(-3,1)],s:rnd(.05,.22),a:rnd(.2,.4),t:0,l:rnd(.3,.7),q:random()*60});if(tPhase>2.8)after();return}
  if(phase=='over'){ // you have flicked off the back and drift as the wave runs on
    S.r=rowAt(S.u,S.label-lab);if(tPhase<7)S.u-=vp*dt*.55;amp=1;if(tPhase>2.8)after();return}
  // the peak runs up to you first; from then on the wave keeps its own speed and shape
  const t=S.t;let want=.6,left=99;if(!ride.on){if(S.u<1.9*Hw||t>6.5){ride.on=1;ride.t0=S.wt}}
  else{const q=S.wt-ride.t0;want=q>wv.len?0:.2;for(const [a,b,h] of wv.plan)if(q>=a&&q<b){want=h;if(h>.6)left=b-q}if(q>wv.len+1)amp=damp(amp,.3,.4,wd);
    // a section is on its way: wind tears spray off the lip where it is about to go, a few seconds before it does
    let fe=0,nx=99;for(const [a,b] of wv.sec||[]){if(q<a)nx=min(nx,a-q);if(q>a-3.2&&q<b)fe=max(fe,q<a?sm(3.2,1.0,a-q):SP().hol?sm(b,b-.8,q):sm(a+2.2,a+.6,q))}S.fe=damp(S.fe||0,fe,5,dt);if(nx<2.6&&!S.feB){S.feB=1;boom(.28);S.feT=T}if(nx>3.3)S.feB=0;
    for(let k=S.fe*(SP().hol?330:380)*dt;k>0&&drops.length<1100;k--)if(random()<k){const u=Hw*(.25+3.3*random()**1.25),c=get(u,CREST+1),z=random()<.35;drops.push({p:[u+rnd(-.1,.1),c.y+.03,-c.q+rnd(-.15,.1)],v:[rnd(-1.2,.8),rnd(1.6,4.6)*(.7+.1*Hw),rnd(.4,3.2)],s:z?rnd(.03,.07):rnd(.16,.52),a:(z?rnd(.5,.8):rnd(.40,.75))*S.fe,t:0,l:rnd(.45,1.05),q:random()*60})}}
  form=max(form,sm(.1,1.25,t));if(form<1)want=0;hol=damp(hol,want,want>hol?1.5:.95,wd);ride.warn=left<2.4&&S.u<-.4*Hw?1:0;if(ride.warn&&!ride.w1){ride.w1=1;boom(.6)}if(left>5)ride.w1=0;
  vp=ride.on?damp(vp,wv.peel+cl(SP().hol?(S.u-1.5*Hw)*(S.u<1.5*Hw?1.1:.28)/qs():(S.u-(SP().land?.8:.3)*Hw)*(SP().land?.3:.12),S.idle>(tl_()?1.2:3)?0:(SP().hol?-3.9*qs():SP().land?-2:-1.1)*(1-sm(8,16,S.still||0))+1.8*qs()*sm(11,19,S.still||0),SP().hol?3.2:SP().land?2:1.2),2.5,dt):t<2.2?lerp(2.4*Hw,S.vx+cl((S.u-1.6*Hw)*.6,0,5),sm(.6,2.2,t)):damp(vp,S.vx+cl((S.u-1.6*Hw)*.6,.6,5),4,dt);
  curlOn=damp(curlOn,1,1.2,dt);S.pk=ride.on&&S.t>2.2?damp(S.pk??1,PACE,2.2,dt):1;xc+=vp*S.pk*dt;
  const f=frame(S.u,S.r),yh=f.p.y/Hw,up=c0*sqrt(max(1-yh*KAP,.10)),uh=S.u/Hw,inTube=tubeAt(S.u);
  S.cy2=yh;S.cy_=S.cy_>.46?(yh<.40?0:S.cy_):(yh>.52?1:S.cy_||0);
  // your weight on the board. Forward: faster, longer turns. Back: slower, tighter turns. Side to side: lean on that rail
  const tl=!!inp.a;S.w=damp(S.w,inp.y,tl?18:8,dt);S.wd=damp(S.wd||0,inp.y,3,dt);S.n0=damp(S.n0||0,inp.y,1.1,dt);
  const nose=cl((inp.y-S.n0)*(tl?2.1:1.3),-1,1); // the rock itself, with any steady lean taken out
  S.lean=damp(S.lean,inp.x,tl?26:11,dt);const fwd=cl(S.w),back=cl(-S.w),mag=abs(S.lean);S.idle=mag+fwd+back>.12?0:(S.idle||0)+dt;const flat=tl?sm(1.1,2.8,S.idle):sm(3,6,S.idle); // stand there flat-footed and the board bogs
  // how fast a board comes round, from boards measured under four surfers: cutbacks at 2.25 rad/s for an intermediate up to 3.25 for a tour pro, bottom turns near 1.8 for all
  // only a turn off the top that you hold on to gets this fast. turning up any quicker just sends you over the lip. taps and corrections stay as gentle as they were.
  // the big one off the top needs open face ahead of the curl, which is when surfers use it: close to the curl it would only turn you into the foam
  S.hold=mag>.7&&S.lean*(S.holdS||0)>=0?(S.hold||0)+dt:max(0,(S.hold||0)-dt*5);S.holdS=Math.sign(S.lean);const full_=S.full_=sm(.14,.42,S.hold)*(S.lean<0?max(sm(.24,.40,yh),sm(-1.1,-1.5,S.th))*sm(1.1,2.0,uh):0),quick=lerp(1,S.lean<0&&yh>.26?lerp(CB[0],CB[1],skill)*lerp(.2,1.3-.3*sm(-.9,-.4,S.aim),sm(-3.0,-2.4,S.aim)):1,full_)*(S.lean>.5&&S.aim<-.5?lerp(1,1.9,sm(-.5,-1.3,S.aim)):1),turn=quick*(1.75+1.75*back-.95*fwd)*sm(1.5,8,S.v+3)*lerp(1,.8,inTube);if(!tl||!STEER)S.aim+=S.lean*turn*dt;
  // you drop pointing at the beach and keep going that way until you swing the board round along the wave
  if(!S.set&&(tl?t>.3&&(inp.h||0)>max(-.26,S.h0*.55):t>.9)){S.set=1;S.setT=t}
  if(S.set&&S.psi<0){const o=S.psi;S.psi=min(0,damp(S.psi,.06,2,dt));S.aim+=S.psi-o}
  if(!S.set&&yh<.16&&t>1.6){S.str+=dt;if(S.str>1.5)return wipe('Turn along the wave sooner')}
  if(tl&&STEER==2){const w=wheel(),q=S.yt||0,back_=S.set?1.7:4.5;S.yc=cl(abs(w)<.10?damp(q,0,back_,dt):q+(curve(w,.35)*3.4*lerp(1.15,.85,sm(5,14,S.v/qs()))*(1+.35*back)-(q*w<0?q*1.6:0))*dt,-1.3,1.3)}
  const yw=tl?(STEER==2?S.yc:S.set?swing_(inp.h||0):min(-.95,swing_(inp.h||0))):0,dy=cl(yw-(S.yt||0),-9*dt,9*dt);S.yt=(S.yt||0)+dy;if(STEER<3||!tl||!S.set)S.aim+=dy;
  // with your weight centred the board runs straight and settles: slowly down an open face, toward the middle in the tube
  S.wob=damp(S.wob||0,SEA.height((S.u+xc)*.9,T*3.1)*3.2,3,dt);const settle=inTube>.25?(tl?cl((yh-.27)*2.1+S.wob*.5+(yh<.27?-.14:.14)*sm(.5,1.4,S.passive||0),-.95,.95)*sm(.3,1.4,S.tubeT)+cl((.26-yh)*2.2,-.6,.6)*sm(1.4,.3,S.tubeT):cl((.31-yh)*2.2,-.6,.6)):cl((.08-yh)*.7,-.22,.10);if(tl&&STEER==4&&S.set){
    // how far you turn is how steeply you climb or drop. Straight means stay at this height.
    // the last stretch below the lip and above the flats goes soft, so turning too far costs speed and not the wave.
    // a full twist is yours alone: over the lip, or straight at the beach
    const w=wheel(),c=curve(min(1,abs(w))*Math.sign(w),.62),see=yh+S.vs*AHEAD/Hw,hi=lerp(.86,.55,max(inTube,sm(1.3,.4,uh)*sm(.30,.6,hol))),lo=lerp(.10,.15,inTube),room=cl((c>0?hi-see:see-lo)/lerp(.30,.20,inTube),-.35,1),
      drift=(yh<.27?-.16:.16)*inTube*sm(.5,1.4,S.passive||0)*2.4+S.wob*.7*inTube+cl(lerp(lerp(.40,.17,sm(4,10,S.still=abs(w)<.13?(S.still||0)+dt:0)),.28,inTube)-yh,-.3,.3)*lerp(.34,.55,inTube),keep=cl(-S.vs/max(S.v,5)*1.1+drift,-.5,.5),
      line=(c>0?1.22:1.02)*c*room+keep*(1-min(1,abs(c)*2.2)),raw=(yh>.68&&c<-.12&&(S.vs-=dt*20*abs(c)*sm(.68,.9,yh)),sm(1.10,1.30,abs(w)))*sm(.45,.8,S.full=abs(w)>1.15?(S.full||0)+dt:0);S.aim=damp(S.aim,lerp(line,S.yt,raw),lerp(7,12,min(1,abs(w)))*(1+.5*back-.2*fwd),dt);
    // keep the phone twisted right over with open face ahead and the board carries on round, back toward the curl. ease it off and you come round again
    S.bh=w<-.88&&t>2.5&&inTube<.2&&uh>1.0?(S.bh||0)+dt:0;S.bk=cl((S.bk||0)+dt*(S.bh>lerp(.22,.12,back)?1.9*(1+1.0*back-.3*fwd):w>-.5||uh<.7?-3:0),0,1);if(S.bk>.01)S.aim=lerp(S.aim,damp(S.aim_??S.aim,-2.9,8*(1+.7*back-.25*fwd),dt),S.bk);S.aim_=S.aim}
  else if(tl&&STEER==3&&S.set){
    // turning the phone picks a height on the wave, and the board carves there and settles by itself.
    // a full twist is yours alone: it goes where you point, over the lip or straight at the beach
    const w=wheel(),c=curve(w,.55),mid=lerp(.42,.28,inTube)+S.wob*.30*inTube+(yh<.27?-.16:.16)*inTube*sm(.5,1.4,S.passive||0),to=cl(mid+c*lerp(w>0?.40:.34,.24,inTube),.07,.86),lim=.40+.72*min(1,abs(c)),
      line=cl((to-yh-S.vs*AHEAD/Hw)*3.4,-lim,lim),raw=sm(1.18,1.45,abs(w));S.aim=damp(S.aim,lerp(line,S.yt,raw),lerp(6.5,11,min(1,abs(w))),dt)}
  else S.aim+=(settle*(1-S.psi/DOWN)+S.psi+S.yt-S.aim)*(1-cl(mag*1.6))*lerp(tl?2.4:.75,tl?2.8:2.1,inTube)*dt;
  S.commit=yh>.80&&(SP().hol?S.yt>1.25&&S.lean>.3:S.lean>.5||S.yt>.85)&&uh>.7?S.commit+dt:0;
  if(inTube>.25)S.aim=cl(S.aim,-.95,min(.95,(TS[floor(S.r)]-14.7)*.6,tl?(.60-yh)*3.2:9));                 // the ceiling is right there
  else if(yh>.80&&(S.commit<.6||t<4))S.aim=min(S.aim,(.93-yh)*6);                    // the lip turns you unless you commit
  if(hol>.4&&uh<1.4&&(S.commit<.6||t<4))S.aim=min(S.aim,(TS[floor(S.r)]-14.2)*.6);
  S.aim=cl(S.aim,uh>.9?-3.05:-2.75,1.5);if(S.set&&yh<.09&&S.aim<0&&S.aim>-1.3&&!(tl&&S.yt<-1.1))S.aim+=(.05-S.aim)*3.2*dt;     // the flats turn you back along the wave
  // rocking tips the board down the face and back up it, so the rhythm that works is the one the board can follow
  const aim=S.aim-(yh>.76?max(0,nose):nose)*(tl?.58:.46)*(1-(tl?.45:1)*inTube)*sm(1.6,3,t);
  // five points on the board, each at its own depth: nose, tail, both rails and the middle.
  // depth comes from the shape of the water under that point and how the board is held over it
  const pd=tl?inp.a[1]:S.w*.13,rl=tl?inp.a[0]:S.lean*.34,ct=cos(S.th),st_=sin(S.th),dep=(a,b)=>{const u=S.u+ct*a-st_*b,rr=cl(S.r-(st_*a+ct*b)/f.ds,2,NP-3),w=get(u,rr),d=[u-f.pos[0],w.y-f.pos[1],-w.q-f.pos[2]];return cl(dot(d,f.n),-.3,.3)};
  const dn=dep(.85,0)*.6+.85*sin(pd)-.125,dt_=dep(-.75,0)*.6-.70*sin(pd)+.05,dl=-.23*sin(rl)+.02+dep(0,-.23)*.5,dr=.23*sin(rl)+.02+dep(0,.23)*.5;
  S.pt=[dn,dt_,dl,dr];const bury=cl(dn/.10),loose=cl(-dt_/.16),set=cl(max(dl,dr)/.10); // nose buried, tail out of the water, rail set
  const fo=foamy(dt,uh,back,fwd,mag);if(S.bal>1)return wipe(S.w>.3?'Nose under in the foam. Weight back':'Foam knocked you over. Weight back, face the beach');
  let rx=S.vx,ry=S.vs-up,s=hypot(rx,ry)+.01;const wantTh=atan2(sin(aim)*s-up,cos(aim)*s),agree=tl&&STEER>2?0:tl?cl(S.lean*Math.sign(S.om)*sm(.2,.8,abs(S.om)),-1,1):0,rate=(1-.40*fo)*(1.6+min(s,16)*.17)*(1+(tl?.75:.5)*back-.25*fwd)*(1+.35*agree)*lerp(1,S.dth<0&&yh>.26?lerp(tl?1:CC[0],tl?1.25:CC[1],skill):1,full_);
  let d=wantTh-S.th;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;S.dth=d;S.om+=(tl?cl(d*9*(1+.4*back),-rate*1.3,rate*1.3)-S.om:cl(d*6,-rate,rate)-S.om)*min(1,dt*(tl?18:9));S.th+=S.om*dt;
  const hx=cos(S.th),hy=sin(S.th),al=rx*hx+ry*hy,sd=-rx*hy+ry*hx,grip=46*(1-.45*fo)*(1-.45*back*mag)*(tl?(.74+.42*set)*(1-.42*loose):1),lat=cl(-sd*(!tl&&S.lean<0&&S.om<0?11+13*full_:S.th<-1.2?22:11),-grip,grip);
  const kb=cl(-S.wd)*(1-.75*(S.flow||0)),k=.0215/qs()**2*(1+3.1*kb*kb+.5*kb)*(1-.50*cl(S.wd))*(1+1.5*sm(.12,.02,yh)*(t>3?1:0)+.9*flat+(tl?1.1*sm(5,12,S.still||0)*(1-inTube):0)+2.6*max(0,-agree))*lerp(1,.8,inTube),D=k*al*abs(al)+abs(lat)*(tl&&STEER>2?.011:S.lean<0&&S.om<0&&yh>.2?lerp(.024,.010,full_):.024);
  // a buried nose digs like a brake. A rail set on the side the board is sliding toward catches
  const slip=cl(abs(sd)/1.4)*cl((sd>0?dr:dl)/.07),drag=tl?(bury*bury*5.5*(1-cl(inTube*3))*(S.out>.6?0:1)+slip*(STEER>2?1:2.6)):0;S.trip=tl?max(0,(S.trip||0)+dt*(slip>(STEER>2?.98:.9)&&S.v>7&&t>2&&inTube<.2&&abs(rl)>.2?1:-2)):0;
  S.vx+=(-(D+drag)*hx-lat*hy)*dt;S.vs+=(-D*hy+lat*hx-G*f.sl)*dt;
  // legs: pressing through the bottom of a turn, and again over the top, turns rhythm into speed
  // the same work done at the wrong moment takes speed away, so aimless wiggling cannot win
  const beat=S.om*(sm(.62,.15,yh)-sm(.42,.75,yh));if(abs(beat)>.12&&back<.4)S.vx+=(tl?.4:1)*cl(beat,-1.6,1.6)*(beat<0?1:sm(17,11,S.v/qs()))*3.4*max(hx,.2)*dt;
  S.kick=damp(S.kick||0,0,5,dt);S.hi=max(yh,(S.hi??yh)-dt*.16);S.lo=min(yh,(S.lo??yh)+dt*.16);S.swg=S.hi-S.lo;
  // pumping: press the nose as you fall from the top of the face, lift it as you rise off the bottom
  S.va=damp(S.va||0,(S.vs-(S.vp??S.vs))/dt,9,dt);S.vp=S.vs;const tb=tl?inTube:0,fall=cl(tl?-(S.vs+.22*S.va)/lerp(2.2,1.3,tb):-S.vs/3,-1,1),match=nose*fall,spot=tl?(nose>0?sm(lerp(.24,.12,tb),lerp(.50,.30,tb),yh):sm(lerp(.66,.50,tb),lerp(.38,.26,tb),yh)):fall>0?sm(.20,.46,yh):sm(.68,.36,yh),swing=tl?sm(.05,lerp(.20,.11,tb),S.swg||0):1,work=match>0?match*(tl?(spot*1.25-.25)*lerp(.12,1,swing):spot):match*1.2,near=sm(6.5,2,abs(uh))*(1-(tl?.15:1)*inTube)*sm(1.6,3,t);
  if(tl&&t>1.6){const sg=nose>.42?1:nose<-.42?-1:0,q=S.ps,tellp=(k,why)=>{S.combo=k>0?S.combo+1:0;S.pump={k,n:S.combo,id:(S.pump?.id||0)+1,at:T,why};stAt=0;if(k>0){pip(S.combo);S.kick=1;S.pumps=(S.pumps||0)+1;for(let i=0;i<16;i++)drops.push({p:add(add(f.pos,f.tx,-hx*.8),f.up,-hy*.8),v:add(add(add([0,0,0],f.n,rnd(1.5,5)),f.up,rnd(-3,3)+S.vs*.3),f.tx,rnd(-6,-1)),s:rnd(.05,.22),a:rnd(.3,.6),t:0,l:rnd(.4,.9),q:random()*60})}};
    if(q&&sg!=q.s){if(!q.paid&&q.n>.4&&q.d>.05&&T-(S.beat_||-9)<3)tellp(-1,q.d<.17?'Slower':q.s>0?'Wait for the drop':'Wait for the climb');S.ps=null}
    if(sg){const z=S.ps||(S.ps={s:sg,w:0,d:0,n:0});z.w+=work*dt;z.d+=dt;z.n=max(z.n,near);if(!z.paid&&z.w>.030&&z.n>.4&&z.d>.05){z.paid=1;if(T-(S.beat_||-9)<2.4)tellp(1,'');S.beat_=T}}}
  {const h=atan2(S.vs,max(S.vx,.5));const sr=tl?(inp.h||0)*1.4+S.lean*.6:S.lean;if(h>.2&&yh>.36&&t>2&&sr>.3){S.up_=T}if(S.up_){if(!(S.topY>yh)){S.topY=yh;S.topU=uh;S.topV=S.v}}else S.topY=0;if(S.up_&&h<-.12&&sr<-.3&&inTube<.3){if(T-S.up_<1.8&&yh>.30&&S.v>5.5&&S.swg>.22){S.turns++;learn(.06);S.vx+=1.5*qs()*(SP().hol?1:.5);S.turnAt=T;
      // how late he left it: how high up the face, how near the breaking part, how fast, and whether the lip was going
      const q=sm(.60,.92,S.topY)*(.42+.40*sm(4.3,.9,S.topU)+.18*(S.fe||0))*(.45+.55*sm(6,12,S.topV/qs())),big_=q>.5;S.kick=max(S.kick||0,.5+.6*q);S.fanQ=q*(1+.3*(S.fl||0));S.fanT=.26;
      if(q>.24){move('lip',big_?'Hit the lip!':'Snap!',20+80*q,S.t);S.load=1;slash();boom(.15+.55*q);if(big_)S.om-=.9*q}else{move('turn','',15);slash()}}S.up_=0}}// all the way back and round again: the foam gives you a push if you wait for it
  if(t>2&&S.th<-1.75&&!S.rh){S.rh=T;S.rhU=uh}if(S.rh)S.rhU=min(S.rhU,uh);if(S.rh&&S.lean>.2&&S.om>.2){S.vx+=7*dt;S.vs+=3*dt*sm(.3,.0,yh)}if(S.rh&&S.th>-.6){if(T-S.rh<4&&T-S.rh>.25&&inTube<.3){const foam_=uh<1.9;S.vx+=(foam_?4.2:2.6)*qs();S.vs+=foam_?1.2:0;S.rhT=T;S.rhN=(S.rhN||0)+1;S.turns++;{const c=S.rhC=sm(RH0,RH1,S.rhU);S.rhLast=30+round(c*14)*5;S.rhP=(S.rhP||0)+S.rhLast-30;S.rhB=max(S.rhB||0,S.rhLast);S.fanQ=.35+.5*c;S.fanT=.2;move('round',c>.85?'Off the foam!':c>.4?'In the pocket!':'Roundhouse!',S.rhLast,S.t-.8);(S.rhLog??=[]).push([+S.rhU.toFixed(2),S.rhLast]);if(c>.4&&!calm)S.kick=1+c*.6}learn(.08);S.kick=1;slash();for(let i=0;i<40;i++)drops.push({p:add(f.pos,f.tx,rnd(-.9,.2)),v:add(add(add([0,0,0],f.n,rnd(1,4)),f.up,rnd(1,6)),f.tx,rnd(-5,1)),s:rnd(.03,.28),a:rnd(.25,.6),t:0,l:rnd(.5,1.1),q:random()*60})}S.rh=0}
  fan(dt);S.idleF=S.tube>.3?0:(S.idleF||0)+dt;if(S.idleF>5.5&&S.step>0){S.step--;S.idleF=2.5}S.fl=damp(S.fl||0,(S.step||0)/3,1.4,dt);
  S.top=max(S.top||0,S.v);S.load=damp(S.load||0,cl((abs(lat)-7)/24)*sm(5,12,S.v),14,dt);
  S.flow=cl((S.flow||0)+(work>.08?work*1.5:work*2.2-.16)*dt*near-(1-near)*.5*dt);
  S.vx+=work*(work>0?(tl?4.6+19*S.flow:3.4+11*S.flow)*sm(18.5,13,S.v/qs()):4.6)*near*max(hx,.2)*dt;
  if(tl){const race=cl(inTube*2.2)*sm(.12,.55,fwd);S.vx+=race*sm(19,14,S.v/qs())*3.4*dt;S.vx-=4.2*sm(8,16,S.still||0)*sm(.3,.08,S.flow||0)*(1-inTube)*dt;S.vx-=(cl(inTube*2)*2.2+(t>2.5?2.6:0)*(1-cl(inTube*2)))*sm(.25,.85,cl(-S.wd))*dt}
  S.hit_=damp(S.hit_||0,work>.25?1:0,7,dt);if(tl&&work>.3&&S.flow>.25&&random()<dt*46)for(let i=0;i<8;i++)drops.push({p:add(add(f.pos,f.tx,-hx*.8),f.up,-hy*.8),v:add(add(add([0,0,0],f.n,rnd(1.5,4.2)),f.up,rnd(-2.2,2.2)+S.vs*.3),f.tx,rnd(-5,-1)),s:rnd(.014,.075),a:rnd(.35,.8),t:0,l:rnd(.35,.8),q:random()*60});
  if(t<1.5)S.vs-=dt*lerp(7,0,t/1.5);                                             // the drop
  // gravity wins over the pull of the lip unless you mean to go over it
  S.vs-=dt*(inTube*max(0,yh-.42)*(tl?80:46)+(hol>.4&&uh<1.5&&S.commit<.6?max(0,15-TS[floor(S.r)])*22:0));S.vx=max(S.vx,-7);S.slide=max(0,abs(sd*11)-grip);
  S.u+=(S.vx-vp*(S.pk??1))*dt;S.r=cl(S.r-S.vs*dt/f.ds,2,NP-3);if((t<4||S.commit<.6)&&S.r<CREST+4&&uh>(SP().hol?-1.2:.5)){S.r=CREST+4;S.vs=min(S.vs,0);S.aim=min(S.aim,-.15)}S.v=hypot(S.vx,S.vs);S.g=abs(lat);
  // how near the lip is to where his head would be if he stood up. any lip, on any wave
  {let d=9;if(TS[floor(S.r)]>14.3&&t>1.2){const B=norm(add([0,1,0],f.n,.55)),h1=add(f.pos,B,1.55),h2=add(f.pos,B,1.15);for(const du of [-.7,0,.5])for(let q=rowOf(10.6);q<rowOf(13.7);q+=1.5){const L=get(S.u+du,q);if(L.y<f.pos[1]+.45)continue;const off=(1-sm(-.45,.10,L.q+f.pos[2]))*1.3;for(const h of [h1,h2])d=min(d,off+hypot(du*.6,L.y-h[1],L.q+h[2]))}}
   const k=sm(1.30,.50,d);S.duck=damp(S.duck||0,k,k>(S.duck||0)?8:1.5,dt)}
  S.crouch=damp(S.crouch,max(inTube*.95,S.duck*.95,.22+.45*fwd+.12*back+.5*sm(6,30,abs(lat))),6,dt);
  S.tube=damp(S.tube,uh<-.55&&uh>-6&&hol>.4&&inTube>.25?1:0,5,dt);if(S.tube>.5){S.tubeT+=dt;S.deep=(S.deep||0)+dt*sm(-.5,-2.6,uh);S.deepNow=damp(S.deepNow||0,sm(-.5,-2.6,uh),3,dt);if(random()<dt*1.7)tone('sine',rnd(900,1700),rnd(500,800),.10,.035);S.best=max(S.best,S.tubeT);S.was=1}else if(S.was&&uh>-.45){S.was=0;wetLens=1;if(S.tubeT>.8){const dp=S.deep/S.tubeT;move('barrel',dp>.5?'Deep barrel!':'Barrel!',S.tubeT*55*(1+1.3*dp),S.t-.35);S.burst=1;for(let i=0;i<4;i++)pip(i,.05+i*.09);spit();if(S.tubeT>1.5){S.claim=1.25;S.hush=5;S.out=3}S.made=max(S.made,S.tubeT);S.vx+=1.2;learn(.10)}S.tubeT=0;S.deep=0;S.deepNow=0}
  // the parts of the sim that hurt
  const tt=TS[floor(S.r)];
  if(tl){const d=inp.a[1]*57.3;S.cue=0;
    if(t<.5){S.hang=d<1?S.hang+dt:0;if(S.hang>.32){phase='over';tPhase=0;S.label=lab+get(S.u,S.r).tau;ends(1);endLine='Nose up too soon. Hold it down';return}}
    if(t>1.1){S.out=max(0,(S.out||0)-dt);const deep=inTube<.2&&!(S.out>.6)&&t>.6&&!(ride.warn&&uh<.2)&&dn>.070&&yh<.28&&S.th<-.10&&S.v>4;S.dig=max(0,S.dig+dt*(deep?(.55+dn*5)*(t<3?.6:1):-2));if(S.trip>.6)return wipe('Caught an edge. Lean with the turn');S.cueT=max(0,(S.cueT||0)-dt);if((deep||t<4.5&&yh<.66&&d>7)&&S.flow<.4)S.cueT=max(S.cueT,1);S.cue=S.cueT>0?1:0;if(d<16)S.dig=min(S.dig,.7);if(S.dig>.85)return wipe('Nose under. Lift it sooner')}}
  if(t>3){
    if(uh<(tl?.5:-.8)&&hol>.4){const head=add(f.pos,f.n,lerp(1.25,.8,S.crouch));let m=9;for(let r=rowOf(10.8);r<rowOf(13.6);r+=1){const L=get(S.u,r);m=min(m,hypot(L.q+head[2],L.y-head[1]))}S.hit=max(0,S.hit+dt*(m<.24?1.5:-.7))}else S.hit=max(0,S.hit-dt);
    if(SP().soft&&S.foamT>2.6){phase='over';tPhase=0;S.label=lab+get(S.u,S.r).tau;ends(4);S.rideIn=1;return}
    if(S.hit>.45||uh<(SP().soft?-14:-5.5)||!SP().soft&&((hol<.36&&uh<-1.8)||(uh<-1.9&&tt>18.9))||(hol>.4&&uh<.5&&tt<12))return wipe(S.tubeT<.4&&S.best<.4?(yh<.25?'Too low. Turn up sooner':'Foam caught you. Pump for speed'):hol<.4?'It shut on you. Race out sooner':uh<-5.2?'Too deep. Pump sooner':tt>18.9?'Too low. Turn up sooner':tt<13?'Too high. Turn down sooner':'The lip got you. Stay lower');
    if(!tl&&fwd>.8&&yh<.16&&S.aim<-.75&&t>3)return wipe('Nose under. Lift it sooner');
  }
  if(tl){const q=abs(inp.x)+abs(inp.h||0)*1.4;S.act=damp(S.act||0,cl(abs(q-(S.q0||0))/dt*.25)+(q>.10&&abs(inp.h||0)<1.1?.35:0)+(abs(nose)>.3?.4:0),2.2,dt);S.q0=q;S.passive=inTube>.3&&!(S.out>0)&&S.act<.16?(S.passive||0)+dt:max(0,(S.passive||0)-dt*2);
    S.low=uh<-.5&&hol>.4&&yh<.07?(S.low||0)+dt:0;if(S.low>1.5)return wipe('Too low. Turn up sooner');if(S.passive>2.4)return wipe('Keep steering in there')}
  if(tt<8.9&&t>2.2){phase='over';tPhase=0;S.label=lab+get(S.u,S.r).tau;ends(0)}
  else if((S.far=ride.on&&uh>5?(S.far||0)+dt:0)>3.2||amp<.52){phase='over';tPhase=0;S.label=lab+get(S.u,S.r).tau;ends(S.far>3.2?3:1)}
  // wake and rail spray
  trail(S.u+xc-hx*1.0,lab+get(S.u,min(NP-2,S.r+hy*1.0/f.ds)).tau,dt);
  if(tl&&bury>.25&&random()<dt*70){const o=add(add(f.pos,f.tx,hx*.85),f.up,hy*.85);for(let i=0;i<3;i++)drops.push({p:o,v:add(add(add([0,0,0],f.n,rnd(1,4)*bury),f.up,rnd(-3,3)),f.tx,rnd(-3,2)),s:rnd(.02,.12),a:rnd(.3,.7),t:0,l:rnd(.3,.7),q:random()*60})}
  const pw=cl((abs(lat)-7)/24)*sm(5,12,S.v)*(1+.6*(S.fl||0));if(random()<pw*2.2*dt*120/2)for(let i=0;i<11;i++){const s=lat>0?-1:1,o=f.pos,b=rnd(-.7,.3);drops.push({p:add(add(o,f.tx,hx*b),f.up,hy*b),v:add(add(add([0,0,0],f.n,rnd(1,4.5)*pw+1),f.up,s*hx*rnd(1.5,6)*pw+S.vs*.3),f.tx,-rnd(1,4)),s:rnd(.014,.06)*(i==6?4:1),a:i==6?.10:rnd(.2,.5),t:0,l:rnd(.3,.9),q:random()*60})}
}
/* ---- moves, and the flow between them ----
   every move pays what it is worth, whatever happens next. a different move from the last one lifts the flow a step, and the same one again only holds it.
   flow makes each move worth more, but that extra is only yours if you finish on your feet. there is no meter: the light, the spray and the music carry it */
const MUL=[1,1,1.5,2];
function move(kind,name,base,tm){const raw=base;if(kind!='turn'){S.same=kind==S.lastK?(S.same||0)+1:0;base*=max(.45,1-.18*S.same)}base=round(base/5)*5;const st=S.step||0;S.step=kind=='turn'?max(1,st):kind==S.lastK?max(1,st):min(3,st+1);if(kind!='turn')S.lastK=kind;S.idleF=0;const ex=kind=='turn'?0:round(base*(MUL[S.step]-1)/5)*5;S.base=(S.base||0)+base;S.extra=(S.extra||0)+ex;
  if(kind!='turn'){S.moves=(S.moves||0)+1;S.mv=name+' +'+base;S.mvT=T;if(base>(S.bestM||0)){S.bestM=base;S.bestN=name}pip(S.step+1);if(S.step>1)pip(S.step+2,.11)}CLIP.mark(tm??S.t,raw*(1+.1*S.step)*(kind=='barrel'?1.5:1),name,kind)}
// the sheet of water a board throws: thin and curved off the tail, up and out to sea, then beads, then mist
function fan(dt){if(!(S.fanT>0))return;S.fanT-=dt;const q=S.fanQ,f=frame(S.u,S.r),hx=cos(S.th),hy=sin(S.th),o=add(add(f.pos,f.tx,-hx*.75),f.up,-hy*.75+.05),w=1-S.fanT/.26;for(let k=dt*(520+1300*q);k>0;k--)if(random()<k){const a=rnd(-.5,.5),pw=(4.2+7.2*q)*rnd(.45,1),mist=random()<.42;if(drops.length>1380)break;
    drops.push({p:add(o,f.tx,rnd(-.25,.25)),v:[(.5-1.9*w+a)*pw*.55,pw*(.62+.5*random()),pw*(.20+.45*random()+.2*w)],s:mist?rnd(.16,.30+.35*q):rnd(.03,.08),a:mist?rnd(.45,.8):rnd(.6,.9),t:0,l:rnd(.7,1.6),q:random()*60})}}
const wake=Object.assign([],{at:{t:0}}),drops=[];let profT=0;
function spit(){for(let i=0;i<70;i++)drops.push({p:[-1.2*Hw+rnd(-2,1),Hw*rnd(.2,.65),-Hw*rnd(.1,.9)],v:[rnd(4,13),rnd(-.5,2),rnd(-3,.5)],s:rnd(.4,1.5),a:rnd(.08,.26),t:0,l:rnd(.7,1.7),q:random()*60});boom(.5)}
function wipe(why=''){letGo(why);S.why=why;S.held=0;phase='under';tPhase=0;fade=.0;profT=0;wetLens=.5;boom(1);ends(2)}

/* ================= camera and body ================= */
// is a point inside the water, or closer to it than m? works on the true cross-section, folds and all
const secs=new Map();function sect(x){const k=round(x*8);let s=secs.get(k);if(!s){s=[];const lo=rowOf(6.5),hi=rowOf(21);for(let b=lo;b<=hi;b+=b>CREST-3&&b<rowOf(17)?1.5:3){const p=get(k/8,b);s.push(p.q,p.y)}secs.set(k,s)}return s}
function wetAt(x,y,q,m){const s=sect(x);let c=0,n=s.length,near=m*m;for(let i=0;i<n;i+=2){const l=i+2>=n,ax=s[i],ay=s[i+1],bx=l?s[0]:s[i+2],by=l?s[1]:s[i+3];if(l){for(const [px,py,qx,qy] of [[ax,ay,ax,-99],[ax,-99,bx,-99],[bx,-99,bx,by]])if((py>y)!=(qy>y)&&q<(qx-px)*(y-py)/(qy-py)+px)c^=1;break}
  if((ay>y)!=(by>y)&&q<(bx-ax)*(y-ay)/(by-ay)+ax)c^=1;const dx=bx-ax,dy=by-ay,t=cl(((q-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-9)),ex=ax+dx*t-q,ey=ay+dy*t-y;if(ex*ex+ey*ey<near)return 1}return c}
// how much of the way from the surfer to the lens is clear, 0 to 1
function clear_(a,b){const n=9;for(let i=2;i<=n;i++){const t=i/n,p=mix3(a,b,t);if(wetAt(p[0],p[1],-p[2],lerp(.05,.30,t)))return(i-1)/n}return 1}
let FOLLOW=/[?&]cam=swing/.test(location.search);const cam={p:[0,2,-60],l:[0,1,0],f:60,roll:0,sh:0};let eyes=0;
const basis=(e,t,roll)=>{const f=norm(add(t,e,-1));let r=norm(cross(f,[0,1,0])),u=cross(r,f);const c=cos(roll),s=sin(roll);const R=add(r.map(v=>v*c),u,s),U=add(u.map(v=>v*c),r,-s);return{r:R,u:U,b:f.map(v=>-v)}};
/* ---- behind him, stood back ----
   behind and out toward the beach, far enough back that the curl chasing him is in the picture, so he can turn into it and away again.
   it always faces the same way: when he heads back it slides and draws back to make room, and never swings. in the barrel it closes in */
let ZOOM=1,AZ=1.06;const RH0=1.5,RH1=-.9; // curl distance, in wave heights, for none and all of the closeness points

function wide(dt,P){const land=W>H,d_=dt||1,back=sm(.2,-.8,cos(S.th)),mid=get(S.u,rowOf(16.5)),far=cl(S.u/Hw,0,4);
  const aim_={D:((land?4.5:6.0)+(land?.85:1.0)*Hw+.4*far+1.4*back)*ZOOM,sl:lerp(.9,-1.3,back)-.16*min(S.u,9),y:lerp(P[1],Hw*.42,.45)+1.25+.24*Hw,ty:lerp(P[1]+.8,Hw*.5,.4),z:lerp(P[2],-mid.q,.5)},c=cam.sp_??={...aim_};if(!dt||!cam.sd)Object.assign(c,aim_);
  for(const k in aim_)c[k]=damp(c[k],aim_[k],k=='sl'?1.8:k=='D'?1.3:k=='z'?3.5:4,d_);
  const e=[P[0]+c.sl-sin(AZ)*c.D,c.y,c.z-cos(AZ)*c.D];let up=0;secs.clear();while(up<2.4&&(wetAt(e[0],e[1]+up,-e[2],.6)||clear_(add(P,[0,1.1,0]),[e[0],e[1]+up,e[2]])<1))up+=.2;const soon=clear_(add(P,[-1.5-cl(-(S.du||0),0,6)*.35,.9,0]),[e[0]-.6,e[1]+.6,e[2]])<1&&S.u<1.2*Hw;cam.blk=up>1.2||soon?(cam.blk||0)+d_:0;cam.ok=up<.7&&!soon?(cam.ok||0)+d_:0;up=min(up,1.2);cam.su=damp(cam.su||0,up,up>(cam.su||0)?9:1.6,d_);e[1]+=cam.su;return{e,t:[P[0]+c.sl-cos(AZ)*c.D*(land?.17:.10),c.ty+cam.su*.3,c.z+sin(AZ)*c.D*(land?.17:.10)],f:(land?58:70)+(calm?0:cl(S.v-9,0,10)*.9+(S.flow||0)*4)}}
let man=null;
function camera(dt){
  if(dt){S.du=damp(S.du||0,(S.u-(S.u0_??S.u))/dt,5,dt);S.u0_=S.u}
  const w_=(phase=='drop'||phase=='over'&&S.rideIn)&&!eyes&&bd.C&&!(awesome.eye&&awesome.eye.length>6);
  if(w_){const P=frame(S.u,S.r).pos;cam.bt=S.tube>.35?(cam.bt||0)+dt:0;if((cam.bt>.08||cam.blk>.05&&S.t>1.5)&&!cam.bOn){cam.bOn=1;if(!(cam.bz>0))cam.cut=1}if(S.tube<.25&&cam.ok>.25&&cam.bOn)cam.bOn=0;cam.bz=cl((cam.bz||0)+(cam.bOn?dt/.5:-dt/.95));
    if(!cam.sd){cam.blk=cam.ok=0}if(!cam.sd)cam.w0=[add(cam.p,P,-1),add(cam.l,P,-1),cam.f];const b=wide(dt,P);cam.sd=min(1,(cam.sd||0)+dt/1.6+1e-6);
    const g=sm(0,1,cam.sd),p=mix3(add(P,cam.w0[0]),b.e,g);let l=mix3(add(P,cam.w0[1]),b.t,g),fv=lerp(cam.w0[2],b.f,g);cam.rl=damp(cam.rl||0,calm?0:inp.a?-cl(S.om*.02+S.lean*.03,-.05,.05):-S.lean*.035-S.om*.016,6,dt||1);
    if(cam.bz>0){cameraB(dt);const q=[cam.p,cam.l,cam.f,cam.roll],z0=sm(0,1,cam.bz);let z=z0,n=0,w=0;const at=z=>mix3(p,q[0],z);while(z<1&&z>0&&n++<40&&(a=>wetAt(a[0],a[1],-a[2],.25))(at(z))){z=cam.bOn?min(1,z+.03):max(0,z-.03);w=1}if(w)wetLens=max(wetLens,.55);
      const e=at(z),a=norm(add(l,p,-1)),b_=norm(add(q[1],q[0],-1)),me=norm(add(add(P,man.n,.8),e,-1));l=add(e,norm(mix3(mix3(a,b_,z0),me,.7*sin(PI*z0))),6);cam.p=e;cam.l=l;cam.f=lerp(fv,q[2],z0);cam.roll=lerp(cam.rl,q[3],z0);return}
    cam.p=p;cam.l=l;cam.f=fv+(S.kick>.01&&!calm?3*S.kick:0);cam.roll=cam.rl;cam.b=[...P];cam.v=[0,0,0];cam.last=P;cam.o=add(p,P,-1);cam.q=add(l,P,-1);man=frame(S.u,S.r);return}
  if(phase!='under'&&phase!='over'){cam.bz=0;cam.bOn=0}cam.sd=0;cameraB(dt)}
function cameraB(dt){
  const land=W>H,f=frame(S.u,S.r),loose=phase=='under'&&RIG.rag&&bd.hip,P=loose?bd.hip:f.pos,k=S.tube,uh=S.u/Hw;let e,t,fov=land?58:70,sp=3.2,roll=0;man=f;
  if(cam.cut||!cam.b||!dt){cam.b=[...P];cam.v=[0,0,0];cam.last=P;cam.cut=0;cam.snap=1}
  for(let i=0;i<3;i++){cam.v[i]=damp(cam.v[i],(P[i]-cam.last[i])/(dt||1),i==1?7:14,dt);cam.b[i]=damp(cam.b[i]+cam.v[i]*dt,P[i],i==1?3.5:7,dt)}cam.last=P;
  if(phase=='title'&&lined){const m=SP().mir;e=[P[0]-(land?.6:.15),1.15+P[1]*.8+.05*sin(T*.5),P[2]+(land?3.6:4.3)];t=[P[0]+(land?1.25*m:.1),(land?.62:.35)+P[1]*.8,P[2]];fov=land?42:46}
  else if(phase=='title'){const a=T*.035;e=[P[0]-3.4+sin(a)*.8,1.35+sin(T*.6)*.10,P[2]-5.0];t=[P[0]+2.4,1.25,P[2]+6];fov=land?52:64}
  else if(phase=='wait'){const s=sm(40,4,S.label-lab);e=[P[0]-lerp(3.0,4.2,s),P[1]*.75+1.15+.35*s,P[2]-lerp(4.6,3.4,s)];t=[P[0]+lerp(1.4,4,s),P[1]*lerp(.9,.8,s)+lerp(.9,.6,s),P[2]+lerp(5,1.5,s)];fov=land?54:66;const q=inp.a?S.paddle||0:0;if(q>.01){e=mix3(e,[P[0]-4.8,P[1]*.85+1.7,P[2]-.5],q);t=mix3(t,[P[0]+4.6,P[1]*.8+.7,P[2]-1.7],q);fov=lerp(fov,land?60:70,q)}}
  else if(loose){const k2=sm(0,1.6,tPhase),ey=max(P[1]+lerp(1.5,1.1,k2),1.0);e=[P[0]+lerp(-3.6,2.2,k2),ey,P[2]-lerp(3.4,5.0,k2)];t=[P[0]-lerp(-.8,.6,k2),max(P[1],.2)+.30,P[2]+.8];sp=2.4;fov=land?56:68}
  else if(phase=='drop'||phase=='under'){
    // look where the board is pointing
    cam.t=damp(cam.t||0,inp.a?1:0,4,dt||1);const tk=cam.t*(1-k*.7),yw=cl(S.aim*(inp.a?.20:.42),-.75,.5)*(1-k*.65)-tk*(.22+.12*sm(2.4,.6,S.t)),back=lerp(4.6,3.7,k)+tk*.3,ce=max(S.u-back*cos(yw),min(S.u-2.5,.55*Hw));const wall=get(ce,rowOf(16)),flo=get(ce,rowOf(18.6)),tip=get(ce,TIP),roof=get(ce,rowOf(13.6));
    let q=-P[2]+lerp(1.75,.35,k)*(1-tk*.65)+back*sin(yw)*.85,y=P[1]+tk*.6*(1-k)+lerp(1.45,.62,k)-yw*.7*(1-tk*.6)+tk*.25;
    y+=sm(.66,1,f.p.y/Hw)*1.5*(1-k);
    if(ce<-.15*Hw&&hol>.3){const kk=sm(-.15,-.9,ce/Hw);q=lerp(q,min(q,lerp(wall.q,tip.q,.58)),kk);y=lerp(y,cl(y,flo.y+.75,lerp(flo.y,roof.y,.66)),kk)}
    // never let the lens go through the water
    for(let r=rowOf(ce<.3*Hw&&hol>.3?10.4:14.4);r<rowOf(20.5);r+=1){const w=get(ce,r),dq=q-w.q,dy=y-w.y,d=hypot(dq,dy);if(d<.6&&d>0){q=w.q+dq/d*.6;y=w.y+dy/d*.6}}
    if(get(ce,rowOf(16)).q+.6>q&&y<Hw)q=wall.q+.6;
    e=[ce,max(y,flo.y+.55),-q];
    t=[S.u+lerp(6,8,k)*cos(yw),lerp(P[1]*.55+Hw*.27-tk*.35,P[1]+.95,k)+yw*2.2*(1-tk*.6),P[2]+lerp(.9,.25,k)*(1-tk)+6*sin(yw)*.8];sp=lerp(4.5,8,k);fov=(land?62:74)+(calm?0:cl(S.v-9,0,10)*1.1+(S.flow||0)*5)+k*8;roll=calm?0:inp.a?-cl(S.om*.03+S.lean*.045,-.07,.07)*(1-.6*k):-S.lean*.05-S.om*.025;
    if(eyes&&phase=='drop'){const h=lerp(1.45,1.0,S.crouch);e=add(add(P,f.n,h*.75),[0,h*.28,0]);const fw=add(f.tx.map(v=>v*cos(S.aim*.7)),f.up,sin(S.aim*.7)*.7);t=add(add(e,fw,6),[0,lerp(-1.9,-.7,k),0]);sp=16;fov=land?78:88;roll*=2.2}
    if(S.t<1.4)sp=lerp(1.6,sp,S.t/1.4);
    // turn back toward the curl and the view comes round behind the board, so you can see the foam and when to turn again
    const a=cl(S.th+S.om*.20,-2.9,.6),on0=FOLLOW&&phase=='drop'&&S.set&&S.t>1.9&&!eyes&&k<.3?sm(-.78,-1.6,a):0;if(!dt)cam.fw=0;// it follows the board through the turn, then settles looking back along the wave at the foam
      if(!dt)cam.ret=0;if(cam.fw>.5&&cam.fa<-1.9&&S.om>.35&&!cam.ret)cam.ret=1;if(cam.ret&&(S.om<-.6&&a<-1.0||cam.fw<.03)){cam.ret=0;if(cam.fw<.03)cam.fa=a;else if(cam.fa<-1.25*PI)cam.fa+=2*PI}
      // coming round again it swings past on the beach side, where no water is in the way
      const near_=cam.ret&&cam.fa<-2*PI+.55,va=cam.ret?-2*PI+.1:lerp(a,-PI+.12,sm(-1.15,-1.85,a)),on=near_?0:cam.ret?1:on0,fa0=cam.fa??a;cam.fa=cam.fw>.02||cam.ret?fa0+cl(damp(fa0,va,5,dt||1)-fa0,-3.3*(dt||1),3.3*(dt||1)):a;cam.fw=damp(cam.fw||0,on,on>(cam.fw||0)?3.6:2.4,dt||1);
    if(cam.fw>.01){secs.clear();const g=cam.fw,d=[cos(cam.fa),0,sin(cam.fa)],bw=sm(-1.5,-2.8,cam.fa)*sm(-6.0,-5.2,cam.fa),bk=(land?5.6:6.4),head=add(P,f.n,1.0),e2=add(add(add(P,d,-bk),[0,1,0],lerp(2.6,1.9,bw)),[0,0,-1],1.5*bw);let y=0;while(y<8&&(wetAt(e2[0],e2[1]+y,-e2[2],.6)||clear_(head,[e2[0],e2[1]+y,e2[2]])<1))y+=.25;cam.fy=damp(cam.fy??y,y,y>(cam.fy||0)?10:2.5,dt||1);e2[1]+=cam.fy;
      const t2=add(add(P,d,2.6),[0,1,0],.75);e=mix3(e,e2,g);t=mix3(t,t2,g);sp=lerp(sp,10,g);fov=lerp(fov,land?64:76,g);roll*=1-g}else cam.fy=0}
  else{const h=sm(0,3.5,tPhase);e=[P[0]-6-2*h,P[1]+2.2+3.6*h,P[2]-1+5*h];t=[P[0]+14,P[1]+.5+1.2*h,P[2]-3-3*h];sp=1.6;fov=land?56:68}
  const snap=dt===0||cam.snap;cam.snap=0;cam.o??=[0,0,0];cam.q??=[0,0,0];for(let i=0;i<3;i++){const a=e[i]-P[i],b=t[i]-P[i];cam.o[i]=snap?a:damp(cam.o[i],a,sp,dt);cam.q[i]=snap?b:damp(cam.q[i],b,sp*1.1,dt);cam.p[i]=cam.b[i]+cam.o[i];cam.l[i]=cam.b[i]+cam.q[i]}
  if(phase=='wait'&&(S.paddle||0)>.02){secs.clear();let up=0;while(up<4&&wetAt(cam.p[0],cam.p[1]+up,-cam.p[2],.45))up+=.15;cam.w=snap?up:damp(cam.w||0,up,up>(cam.w||0)?9:2,dt);cam.p[1]+=cam.w}else cam.w=0;
  if(phase=='drop'||loose){secs.clear();const a=loose?null:add(P,f.n,lerp(1.15,.85,S.crouch));
    if(loose){let n=0;while(n++<14&&wetAt(cam.p[0],cam.p[1],-cam.p[2],.4))cam.p[1]+=.3}
    else if(!(eyes&&phase=='drop')){let best=[0,0,0],ok_=-1;const last=cam.g||[0,0,0];
      // straight behind if it can, else a little higher or further out toward the beach
      for(const o of (cam.fw||0)>.25?[[0,0,0],[.8,0,0],[1.8,0,0]]:[[0,0,0],[.6,0,0],[1.2,-.4,0],[.4,-1.1,0],[1.1,-1.8,0],[2,-1.2,0],[.8,-3,.6],[1.6,-3.6,1.4],[1.0,-4.4,2.8],[2.6,.4,0],[2.8,-2.4,.8]]){const c=clear_(a,add(cam.p,[o[2],o[0],o[1]]));const sc=c-(abs(o[0])+abs(o[1]))*.035-hypot(o[0]-last[0],o[1]-last[1],o[2]-last[2])*.02;if(sc>ok_){ok_=sc;best=o}}
      cam.g=best;cam.h??=[0,0,0];const kk=ok_<.8||hypot(...best)>hypot(...cam.h)?7:2;cam.h=snap?[...best]:cam.h.map((v,i)=>damp(v,best[i],kk,dt));
      const e2=add(cam.p,[cam.h[2],cam.h[0],cam.h[1]]),c=clear_(a,e2);cam.k=snap?c:c<(cam.k??1)?c:min(c,(cam.k??1)+dt*1.6);let m=max(cam.k,.68),up=0;cam.y??=0;while(up<1.6&&wetAt(...(q=>[q[0],q[1]+up,-q[2]])(mix3(a,e2,m)),.14))up+=.2;if(up>=1.6){up=0;while(m>.34&&(q=>wetAt(q[0],q[1],-q[2],.12))(mix3(a,e2,m)))m-=.05}cam.y=snap||up>cam.y?up:damp(cam.y,up,3,dt);e2[1]+=cam.y/m;while(m>.34&&(q=>wetAt(q[0],q[1],-q[2],.08))(mix3(a,e2,m)))m-=.04;cam.p=mix3(a,e2,m);cam.l=mix3(add(a,f.tx,2.5),cam.l,sm(.25,.9,m))}}
  cam.f=snap?fov:damp(cam.f,fov,2.5,dt);cam.roll=damp(cam.roll,roll,6,dt);if(S.kick>.01&&!calm)cam.f+=3.5*S.kick;
  if(awesome.eye&&awesome.eye.length>6&&bd.C){const q=awesome.eye;cam.p=add(bd.C,q.slice(0,3));cam.l=add(bd.C,q.slice(3,6));cam.f=q[6];cam.roll=0}else if(awesome.eye&&bd.C){const q=awesome.eye;cam.p=add(add(add(bd.C,bd.F,q[0]),[0,1,0],q[1]),bd.R,q[2]);cam.l=add(add(bd.C,bd.N,q[4]??.55),bd.F,q[5]||0);cam.f=q[3]||40;cam.roll=0}}
// joints in board space: [along, up, toward the wave]
const POSE={
 // hips over the board, chest up and open to the nose, back knee tucked in toward the front one
 stand:{hip:[-.13,.60,-.05],ch:[-.03,1.03,.04],nk:[.00,1.20,.06],hd:[.06,1.34,.08],eL:[.27,.98,.20],hL:[.50,1.00,.26],eR:[-.30,.92,.13],hR:[-.44,1.06,.34],kL:[.25,.44,.20],aL:[.36,.09,-.02],tL:[.44,.07,.16],kR:[-.22,.38,.20],aR:[-.46,.09,-.05],tR:[-.43,.07,.15]},
 low:{hip:[-.19,.36,-.07],ch:[-.02,.74,.06],nk:[.03,.90,.09],hd:[.12,1.03,.11],eL:[.28,.70,.22],hL:[.53,.66,.27],eR:[-.28,.66,.20],hR:[-.38,.78,.44],kL:[.30,.44,.20],aL:[.38,.09,-.04],tL:[.46,.07,.14],kR:[-.13,.28,.22],aR:[-.48,.09,-.08],tR:[-.44,.07,.12]},
 sit:{hip:[-.22,.17,0],ch:[-.24,.62,0],nk:[-.21,.77,0],hd:[-.17,.91,0],eL:[-.08,.40,-.27],hL:[.12,.22,-.19],eR:[-.08,.40,.27],hR:[.12,.22,.19],kL:[.18,.10,-.33],aL:[.10,-.32,-.36],tL:[.22,-.42,-.38],kR:[.18,.10,.33],aR:[.10,-.32,.36],tR:[.22,-.42,.38]},
 prone:{hip:[-.18,.17,0],ch:[.26,.24,0],nk:[.44,.33,0],hd:[.57,.44,0],eL:[.52,.14,-.32],hL:[.60,-.06,-.40],eR:[.52,.14,.32],hR:[.60,-.06,.40],kL:[-.58,.15,-.08],aL:[-.95,.17,-.09],tL:[-1.12,.13,-.09],kR:[-.58,.15,.08],aR:[-.95,.17,.09],tR:[-1.12,.13,.09]}};
/* ---- motion capture ----
   MOCAP holds real people on a skateboard, swimming and getting up. The game decides what happens; these decide how a body does it.
   Each frame is ten vectors in board space: hip, pelvis up, chest up, hip line, shoulder line, gaze, hands and elbows from the shoulder. */
const MO=(()=>{const C={};for(const k in MOCAP){const [n,a]=MOCAP[k];C[k]={n,a:Float32Array.from(a,x=>x/1000)}}
  const at=(k,f,loop)=>{const c=C[k];if(loop)f=((f%c.n)+c.n)%c.n;else f=cl(f,0,c.n-1.001);const i=floor(f),j=loop?(i+1)%c.n:min(c.n-1,i+1),w=f-i,o=new Array(30);for(let q=0;q<30;q++)o[q]=c.a[i*30+q]*(1-w)+c.a[j*30+q]*w;return o},
   mixM=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w),v=(m,i)=>[m[i*3],m[i*3+1],m[i*3+2]];
  const Z={tb:0,tf:0,cut:0,cp:0,carve:0,tu:null,w:0,c:0,f:0,n:0,off:null,last:null,at:0};
  // turn: toward the top of the wave is positive. crouch 0 to 1. returns one blended frame
  function ride(dt,turn,crouch,tube,yh){Z.f+=dt*14*(.8+.5*cl(S.v/14));
    // a hard turn off the top is a cutback: fold, then swing the chest all the way round and let the board follow
    const hardDn=turn<-.40&&yh>.30&&tube<.4,hardUp=turn>.40&&yh<.62&&tube<.4;Z.carve=damp(Z.carve,hardUp?1:0,hardUp?6:4,dt);
    const cutting=Z.tu&&Z.tu.c=='cut',cp=cutting?Z.tu.f/C.cut.n:0;Z.cut=damp(Z.cut,cutting?Z.w:0,9,dt);Z.cp=cp;
    Z.c=damp(Z.c,max(crouch,Z.carve*.50,cutting?.62*Z.w*sm(.0,.12,cp)*sm(.95,.45,cp):0),cutting?11:9,dt);Z.tb=damp(Z.tb,tube,tube>Z.tb?4.5:3,dt);Z.tf+=dt*14;let m=at('glide',Z.f,1);const m0=m.slice();m=mixM(m,at('tuck',Z.c*11,0),sm(.02,.45,Z.c));if(Z.tb>.01)m=mixM(m,at('tube',Z.tf,1),sm(0,.75,Z.tb));
    const k=turn>0?1:-1,a=abs(turn);if(a>.13&&(!Z.tu||Z.tu.k!=k&&Z.tu.f>4)){Z.n++;Z.sw=1;Z.tu={k,f:0,c:hardDn?'cut':(k>0?['up','up2']:['down','down2'])[Z.n&1]}}else if(hardDn&&Z.tu&&Z.tu.k<0&&Z.tu.c!='cut'){Z.sw=1;Z.tu={k:-1,f:0,c:'cut'}}
    if(Z.tu){const c=C[Z.tu.c],big=Z.tu.c=='cut',hold=c.n*(big?.52+.38*cl((a-.36)/.20):.55),same=Z.tu.k==k&&a>(big?.16:.10);Z.tu.f=min(c.n-1.01,Z.tu.f+dt*15*(same&&Z.tu.f>hold?(big?.06:.25):1));Z.w=damp(Z.w,same?(big?1:cl(a*3.2,.35,.95)):0,same?8:big?3.6:4.5,dt);const q=at(Z.tu.c,Z.tu.f,0);m=mixM(m,q,Z.w*(big?1:1-.45*sm(.3,.9,Z.c))*(1-.85*sm(.2,.8,Z.tb)));if(!same&&Z.w<.03)Z.tu=null}
    // one clip hands over to the next by carrying the difference and letting it fade, so nothing ever jumps
    if(T-Z.at>.3)Z.off=Z.last=null;Z.at=T;if(Z.sw&&Z.last)Z.off=Z.last.map((x,i)=>x-m[i]);Z.sw=0;if(Z.off){const e=Math.exp(-6.5*dt);Z.off=Z.off.map(x=>x*e);m=m.map((x,i)=>x+Z.off[i])}Z.last=m.slice();
    return{m,bob:m0[1]-1.04}}
  return{C,at,mixM,v,ride,Z}})();
/* ---- weight ----
   Where a surfer's weight has to be is not a choice: it lies along the push of the board, which is gravity and the force of the turn together.
   That line (B) sets how far the board goes over on its rail and where the hips hang. Body shapes come from slow-motion footage:
   line: folded over the front knee, back heel up, back arm trailing. carve: hips inside the turn, front arm at the target, back hand to the water.
   cut: sat right back off the heels with the front leg long and the back arm high, then the arms open and the body unwinds. */
const WT={v:null,a:[0,0,0],B:[0,1,0],g:0,line:0,carve:0,cut:0,open:0,hi:0,rise:0,fall:0,home:0,
 step(f,dt){const on=phase=='drop'&&S.t>.5,vw=add(f.tx.map(x=>x*(S.vx-vp)),f.up,S.vs);if(dt>.002){if(WT.v&&on){const a=vw.map((x,i)=>(x-WT.v[i])/dt),l=hypot(...a),k=l>34?34/l:1;WT.a=WT.a.map((x,i)=>damp(x,a[i]*k,10,dt))}else WT.a=WT.a.map(x=>damp(x,0,6,dt));WT.v=vw}
  const e=[WT.a[0]*.9,max(4.5,WT.a[1]*.6+9.8),WT.a[2]*.9],h=hypot(e[0],e[2]),m=e[1]*2.3,k=h>m?m/h:1;const B=norm([e[0]*k,e[1],e[2]*k]);WT.B=dt?norm(WT.B.map((x,i)=>damp(x,B[i],13,dt))):B;WT.g=hypot(...e)/9.8;
  const Z=MO.Z,d=dt||1,ld=sm(2.5,15,hypot(WT.a[0],WT.a[2])),dn=S.om<-.35;
  WT.cut=damp(WT.cut,on&&dn&&S.tube<.5?max((.35+.65*sm(1.5,9,hypot(...WT.a)))*sm(-.35,-1.35,S.om),Z.cut*.35):0,dn?11:4.5,d);WT.carve=damp(WT.carve,on&&S.om>.3&&S.tube<.5?(.45+.55*sm(1.5,9,hypot(...WT.a)))*sm(.3,1.0,S.om)*sm(.80,.55,f.p.y/Hw):0,8,d);
  // once the worst of the load is past the arms come open and round
  WT.hi=max(WT.cut,WT.hi-d*.5);WT.open=damp(WT.open,WT.hi>.35&&(WT.cut<WT.hi*.86||S.om>-1.1)?1:0,WT.hi>.35?7:3,d);
  // climbing out of a bottom turn the legs drive straight and the weight goes to the back foot. dropping in, it sits over the front one
  WT.rise=damp(WT.rise,on&&S.tube<.4?sm(1.0,3.6,S.vs)*sm(1.5,.65,abs(S.om))*sm(.10,.24,f.p.y/Hw)*(1-WT.cut):0,10,d);WT.fall=damp(WT.fall,on&&S.tube<.4?sm(-1.0,-3.5,S.vs)*(1-max(WT.cut,WT.carve)):0,6,d);
  WT.home=damp(WT.home,on&&S.tube<.5?sm(-1.30,-1.95,S.th)*(1-.45*WT.cut*sm(-.8,-2.2,S.om))*(1-.6*WT.carve):0,11,d);
  WT.line=damp(WT.line,on?max(S.tube,(S.duck||0)*.95,cl(S.w)*.9,sm(7,12,S.v)*.72)*(1-max(WT.cut,WT.carve)*.8)*(1-.85*WT.rise):0,5,d)}};
const PW={stand:0,low:0,sit:1,prone:0};let bd={};
function pose(dt){
  if(phase=='under'&&RIG.rag){bd.hip=RIG.limp();bd.box=bd.hip;return}
  const f=man,riding=phase=='drop'||(phase=='over'&&(S.rideIn||tPhase<1.2)),want={stand:0,low:0,sit:0,prone:0};
  if(riding){const c=cl(S.crouch),pu=phase=='drop'?sm(.75,.25,S.t):0;want.prone=pu;want.low=(1-pu)*c;want.stand=(1-pu)*(1-c)}else{const p=phase=='wait'?S.paddle||0:0;want.prone=p;want.sit=1-p}
  for(const k in PW)PW[k]=damp(PW[k],want[k],dt?8:1e9,dt||1);const sum=PW.stand+PW.low+PW.sit+PW.prone,J={};
  for(const k in POSE.stand){const v=[0,0,0];for(const q in PW)for(let i=0;i<3;i++)v[i]+=POSE[q][k][i]*PW[q]/sum;J[k]=v}
  const st=(PW.stand+PW.low)/sum,pr=PW.prone/sum,si=PW.sit/sum,go=phase=='wait'?pr:0,sw=T*STROKE*2;
  for(const [e,h,o,sd] of [['eL','hL',0,-1],['eR','hR',PI,1]]){const c=-cos(sw+o),u=sin(sw+o),air=max(0,u); // u>0: hand in the air, swinging forward
    J[h][0]+=go*(c*.46-.02);J[h][1]+=go*(air*.36+min(0,u)*.20+.06);J[h][2]+=go*sd*(air*.10-.05);J[e][0]+=go*(c*.24-.02);J[e][1]+=go*(air*.30+min(0,u)*.04+.05);J[e][2]+=go*sd*air*.08}
  // sitting to lying down: [knee, ankle, toes, where the kneecap faces], left side mirrored
  const lb=cl(pr/max(pr+si,1e-4)),kp={L:null,R:null};{const K=[[[.18,.10,.33],[.10,-.32,.36],[.24,-.42,.38],[.6,.7,.15]],[[-.13,-.21,.37],[-.38,-.56,.38],[-.37,-.72,.38],[1,-.05,.1]],[[-.55,-.06,.31],[-.93,-.10,.29],[-1.08,-.16,.29],[.3,-1,.05]],[[-.58,.15,.08],[-.95,.17,.09],[-1.12,.13,.09],[0,-1,0]]],
    x=lb<.38?lb/.38:lb<.76?1+(lb-.38)/.38:2+(lb-.76)/.24,n=min(2,floor(x)),e=x-n,at=k=>mix3(K[n][k],K[n+1][k],e*e*(3-2*e)*.5+e*.5),q=1-st;
    if(q>.001)for(const [c,sd] of [['L',-1],['R',1]]){const m=v=>[v[0],v[1],v[2]*sd];J['k'+c]=mix3(J['k'+c],m(at(0)),q);J['a'+c]=mix3(J['a'+c],m(at(1)),q);J['t'+c]=mix3(J['t'+c],m(at(2)),q);kp[c]=m(at(3))}}
  J.hd[1]+=go*.03;J.ch[2]+=go*sin(sw)*.025;J.hd[2]+=go*sin(sw)*.02;
  // waiting: hands trail in the water, the body gives with the swell
  J.hL[0]+=si*sin(T*.9)*.05;J.hR[0]+=si*sin(T*.8+2)*.05;J.hL[2]-=si*.05;J.hR[2]+=si*.05;J.ch[0]+=si*sin(T*.85)*.012;J.hd[2]+=si*.03*sin(T*.3);
  const bob=sin(T*1.7)*.012;J.hL[1]+=st*(sin(T*3.1)*.03+S.lean*.10);J.hR[1]+=st*(sin(T*2.7+1)*.03-S.lean*.12);J.hd[1]+=bob;J.ch[1]+=bob*.6;
  for(const [k,a] of [['hip',.17],['ch',.20],['nk',.21],['hd',.22],['eL',.16],['eR',.16],['hL',.12],['hR',.12],['kL',.09],['kR',.09]])J[k][0]+=st*S.w*a;J.hip[1]-=st*abs(S.w)*.05;const tw=st*cl(S.om*.10+S.lean*.08,-.28,.28);J.hL[2]+=tw;J.hR[2]-=tw*.7;J.ch[2]+=tw*.25;J.hd[2]+=tw*.35;
  // board follows the water, rolls onto its rail
  const riding2=phase=='drop'||phase=='over',th=riding2?S.th:-PI/2,b0=riding2?1:0;bd.k=damp(bd.k??0,b0,5,dt||1);
  let F=norm(add(f.tx.map(v=>v*cos(th)),f.up,sin(th))),N=f.n;if(!riding2){F=[.45,0,.893];F=norm(add(F,N,-dot(F,N)));if(phase=='wait'&&S.paddle>.05){const a=S.paddle;{const h=sm(0,1,a),y0=atan2(.893,.45),y=y0+((inp.a?-.30:DOWN)-y0)*h;F=[cos(y),0,sin(y)]};F=norm(add(F,N,-dot(F,N)))}}
  if(riding2&&inp.a){const w=.62*bd.t*(1-S.tube*.4);N=norm(mix3(N,[0,1,0],w));F=norm(add(F,N,-dot(F,N)*.8))}
  if(bd.f&&dt)F=norm([0,1,2].map(i=>damp(bd.f[i],F[i],riding2?(inp.a?26:14):5,dt)));bd.f=F;
  // tilt play: the picture takes the phone's own angles, and the physics catches up underneath
  bd.t=damp(bd.t||0,inp.a?1:0,9,dt||1);const pa=bd.pa=(bd.pa||[0,0,0]).map((v,i)=>damp(v,inp.a?inp.a[i]:0,30,dt||1)),live=bd.t*(phase=='over'||phase=='under'?0:1);
  if(live>.01){const y=riding2?(cl(S.dth||0,-.4,.4)*.75+.42*(1-S.tube*.5)*(1-sm(-.3,-1,S.yt||0)))*st:pa[2],R0=norm(cross(F,N));F=norm(add(F.map(v=>v*cos(y*live)),R0,sin(y*live)))}
  if(st>.5)F=norm(add(F,N,-S.w*.085*(1-live)));if(live>.01)F=norm(add(F,N,-Math.tan(cl(pa[1]*1.2,-.45,.34))*live*(riding2?st:.9)));
  if(!dt)WT.v=null;WT.step(f,dt||0);const load_=max(WT.cut,WT.carve);
  // weight on the tail through a turn: the nose comes up and the tail digs
  if(riding2&&st>.3)F=norm(add(F,N,st*(.21*WT.cut+.08*WT.carve-.03*WT.line)*(1-.5*live)));
  let R=norm(cross(F,N));N=cross(R,F);bd.F=F;
  // the board tips until its deck faces the line of his weight. running straight across a steep face that puts the inside rail in the wall
  const lay=atan2(dot(WT.B,R),max(.05,dot(WT.B,N))),phys=riding2&&phase=='drop'?cl(lay*lerp(.50,.90,load_)*(1-.45*S.tube)+.10*WT.carve,-1.12,1.0):cl(S.om*.16+S.lean*.24,-.55,.55);phys_=riding2&&phase=='drop'?lerp(phys,min(phys,-.98),WT.cut*(1-.45*WT.open)):phys;bd.rl=dt?damp(bd.rl||0,phys_,14,dt):phys_;
  const roll=lerp(st*bd.rl,cl(pa[0]*(riding2?st*.85:1)+(riding2?bd.rl*.55*st:0),-1.1,1.1),live);
  const cht=riding2&&phase=='drop'?SEA.height((S.u+xc)*2.6,(f.p.tau+lab)*2.6)*cl(S.v/14):0;
  const N2=add(N.map(v=>v*cos(roll+cht*.35)),R,sin(roll+cht*.35)),R2=norm(cross(F,N2)),C=add(add(f.pos,[0,0,0]),N,(riding2?-.005+.085*abs(sin(roll))*(1-live):lined&&phase=='title'?.035:.02)+cht*.28+live*(abs(sin(roll))*.03+abs(pa[1])*.08));bd.N=N2;bd.R=R2;bd.C=C;bd.roll=roll;
  // the body balances between straight up and the pull of the turn
  const lean=st*.55,pk_=sm(.30,.85,abs(F[1]));let U=norm(add(N2.map(v=>v*lerp(1,.25+.95*pk_,st)),[0,1,0],st*(.85-.40*pk_)));U=norm(add(U,R,st*(.16+cl(S.om*.12+S.lean*.26,-.5,.5))));if(phase=='drop')U=norm(mix3(U,norm(mix3(WT.B,N2,.25)),st*.85));
  if(st>.5&&phase=='drop'&&S.t>1){let best=1,sc=99,dk=0;const tall=lerp(1.5,1.05,cl(S.crouch));
      for(const [l,d] of [[0,0],[.3,0],[.55,0],[.8,0],[1,0],[.55,.25],[.8,.25],[1,.25],[.8,.45],[1,.45]]){const V=norm(mix3(U,N,l));let bad=0;for(const [h,m] of [[.45,.16],[.75,.24],[1,.20]]){const q=add(C,V,h*tall*(1-d));if(wetAt(q[0],q[1],-q[2],m))bad++}const s=bad*3+l*.5+d;if(s<sc){sc=s;best=l;dk=d}if(!bad)break}
      bd.ln=dt?damp(bd.ln||0,best,9,dt):best;bd.dk=dt?damp(bd.dk||0,dk,9,dt):dk;U=norm(mix3(U,N,bd.ln))}else{bd.ln=bd.dk=0}
  const w=k=>{const j=J[k],h=max(0,j[1]-.09)*(1-(bd.dk||0)*.8);return add(add(add(add(C,F,j[0]),N2,min(j[1],.09)),U,h),R2,j[2])},q=Object.fromEntries(Object.keys(J).map(k=>[k,w(k)]));
  // shoulders open into the turn before the hips do
  const turn=cl(S.om*.16+S.lean*.30,-.6,.6)*st,neg=R2.map(v=>-v),shAx=norm(add(mix3(neg,F,st),R2,turn)),hipAx=norm(add(mix3(neg,F,st*.80),R2,turn*.45)),sL=add(add(q.ch,shAx,.165),U,.05),sR=add(add(q.ch,shAx,-.165),U,.05);
  // knees soak up what the water does under the board; the chest stays level
  bd.cy=dt?damp(bd.cy??C[1],C[1],4.5,dt):C[1];const soak=cl((C[1]-bd.cy)*.5,-.13,.17)*st,air=PW.stand/sum;let hip=add(add(q.hip,U,((.11*air+.05*PW.low/sum)*(1-2*(bd.dk||0))-.17*cl(-S.w)+.07*cl(S.w)-.05*(S.hit_||0))*st-soak),R2,-.05*st);
  // ---- what a real body does with all that
  const popT=phase=='drop'?S.t:9,wPop=riding2?sm(.14,.30,popT)*sm(.98,.70,popT):0,wRide=st*(1-wPop)*(phase=='over'?.8:1),wPad=go*(1-st),fx=norm(add(F,U,-dot(F,U))),fz=cross(fx,U),W3=a=>add(add(add([0,0,0],fx,a[0]),U,a[1]),fz,a[2]);let mc=null,wm=0;
  if(wRide>.01){const r=MO.ride(dt||0,turn/max(st,.2),cl((S.crouch-.24)/.62+.45*cl(S.w)+.42*pk_),phase=='drop'?S.tube:0,f.p.y/Hw);mc=r.m;wm=wRide;hip=add(add(add(hip,fx,mc[0]*RIG.LL*.55*wRide),fz,mc[2]*RIG.LL*.30*wRide),U,r.bob*RIG.LL*.55*wRide);
    // surfers carry their hands wider and a little higher than skaters do
    mc=mc.slice();const Z=MO.Z,o=(.20+.16*cl(abs(turn)*2))*(1-.9*Z.cut)*(1-.35*Z.tb);for(const [i,s] of [[6,1],[8,-1]]){mc[i*3]+=s*o;mc[i*3+1]+=(.20+.10*cl(abs(turn)*2))*(1-.8*Z.cut)*(1-Z.tb)}
    // in the tube the front hand points the way out
    if(Z.tb>.01){mc[18]+=.42*Z.tb;mc[20]-=.06*Z.tb}}
  if(wPop>.01){const p=MO.at('pop',lerp(7,72,cl((popT-.14)/.70)),0);mc=mc?MO.mixM(mc,p,wPop):p;wm=max(wm,wPop);const d=dot(add(hip,C,-1),N2),y=.10+p[1]*RIG.LL*.95;hip=add(hip,N2,(max(d,y)-d)*wPop)}
  let mp=null;if(wPad>.01){mp=MO.at('crawl',((sw-PI)/(2*PI))*MO.C.crawl.n,1)}
  // ---- hands on the water: the back hand trails in the face inside a barrel and through a bottom turn, the front hand is the pivot of a cutback
  const Zm=MO.Z,hold_={L:null,R:null};if(wRide>.2&&phase=='drop'){
    const up_=(du,y)=>{const u=S.u+du;let r=S.r;for(let n=0;n<36&&r>ROOF1+1;n++){if(get(u,r).y>=y)break;r-=1.4}return frame(u,max(r,ROOF1+1))},
     down_=(du,d)=>{const u=S.u+du;let r=S.r;for(let n=0;n<24&&r<NP-3;n++){const q=get(u,r);if(hypot(q.y-C[1],-q.q-C[2])>=d)return frame(u,r);r+=1.4}return frame(u,min(r,NP-3))};
    const set=(k,q,w,deep)=>{if(w<.02)return;const rel=add(add(q.pos,q.n,-deep),C,-1),s=(bd.hw??={})[k],p=s&&T-s.t<.2?s.p.map((x,i)=>damp(x,rel[i],14,dt||0)):rel;bd.hw[k]={p,t:T};hold_[k]={p:add(C,p),w:cl(w),n:q.n,tx:q.tx}};
    if(Zm.tb>.02)set('R',up_(-.28+.10*sin(T*1.7),C[1]+.66+.07*sin(T*2.3)),Zm.tb*wRide,.05);
    else if(Zm.carve>.02)set('R',up_(-.12,C[1]+.34),sm(.25,.9,Zm.carve)*wRide*.9,.03);
    if(Zm.cut>.02)set('L',down_(.34,.62),Zm.cut*sm(.10,.34,Zm.cp)*sm(1.02,.80,Zm.cp)*wRide*.9,.02)}
  const touch=(k,s0,v)=>{const q=hold_[k];if(!q)return v;const d=add(q.p,s0,-1),l=hypot(...d),m=RIG.AL*.985,w=q.w*sm(1.75,1.15,l/m);if(w<.01)return v;const p=l>m?add(s0,d,m/l):q.p;
    // where skin meets moving water it throws a little fan
    if(dt&&l<m*1.06&&w>.5&&random()<dt*(38+5*S.v))for(let i=0;i<2;i++)drops.push({p:add(p,[rnd(-.04,.04),rnd(-.03,.05),rnd(-.04,.04)]),v:add(add([-rnd(1.5,4.5),rnd(.2,1.8),0],q.n,rnd(.5,2)),[0,0,rnd(-.6,.6)]),s:rnd(.014,.06),a:rnd(.35,.8),t:0,l:rnd(.25,.6),q:random()*60});
    return mix3(v,p,w)};
  const armM=(k,i,f0)=>s0=>{let v=f0(s0);if(mc&&wm>.01){const d=W3(MO.v(mc,i));v=mix3(v,add(s0,d.map(x=>x*RIG.AL)),wm*.88)}
      // pushing up, both hands stay flat on the deck until the feet are under him
      if(wPop>.01){const k_=wPop*sm(.72,.52,popT);if(k_>.01){const c=add(v,C,-1),z=k=='L'?-1:1,x=cl(dot(c,F),.12,.50),p=add(add(add(C,F,x),N2,.115+.075*x*x),R2,z*.17);v=mix3(v,p,k_)}}
      if(mp){const h=MO.v(mp,i),z=k=='L'?-1:1;let p=add(s0,W3(h).map(x=>x*RIG.AL*.97)),dz=dot(add(p,C,-1),R2)*z,dy=dot(add(p,C,-1),N2);if(dy<.12&&dz<.37)p=add(p,R2,z*(.37-dz));if(dy<-.42)p=add(p,N2,-.42-dy);v=mix3(v,p,wPad*.92)}return touch(k,s0,v)},
   poleM=(k,i,f0)=>s0=>{let v=f0(s0);if(mc&&wm>.01)v=mix3(v,add(s0,W3(MO.v(mc,i+1)).map(x=>x*.9)),wm*.8);if(mp)v=mix3(v,add(s0,W3(MO.v(mp,i+1)).map(x=>x*.9)),wPad*.9);return v},
   shA=(()=>{let a=shAx;if(mc)a=mix3(a,W3(MO.v(mc,4)),wm*max(.72,.95*Zm.cut));if(mp)a=mix3(a,add(R2.map(x=>-x),U,MO.v(mp,4)[1]*.8),wPad*.8);return norm(a)})(),hpA=mc?norm(mix3(hipAx,W3(MO.v(mc,3)),wm*(.45+.20*Zm.cut))):hipAx;
  const rock=x=>.075*(x/.95)**2*(x>0?1.5:.55),foot=(x,z)=>add(add(add(C,F,x),N2,.105+rock(x)),R2,z),fL=foot(.32,-.085),fR=foot(-.42,-.075);if(st>.01){ // hips stay over the board however hard he leans: that is what keeps the legs under him
    const d=add(hip,C,-1),x=dot(d,F),y=dot(d,N2),z=dot(d,R2),lo=lerp(.60,.44,cl(S.crouch)),h=add(add(add(C,F,cl(x,-.17,.06)),N2,cl(y,lo,.86)),R2,cl(z,-.20,.03));hip=mix3(hip,h,st);
    if(wRide>.01&&phase=='drop'){const c=WT.cut,v=WT.carve,l=WT.line*(1-.6*max(c,v)),t=S.tube,up_=norm(add(mix3(mix3(WT.B,U,.35+.5*t),N2,.30+.25*c),R2,-.30*c*(1-.5*WT.open))),hm_=WT.home,hh=-.10*hm_*(1-c)+lerp(lerp(lerp(lerp(lerp(.64,.50,l),.46,WT.fall*.8),.64,0),.37,v*(1-.95*WT.rise)),lerp(.36,.46,WT.open),c)+.27*WT.rise-.05*t-.17*(S.duck||0)*(1-.6*c)+.10*(mc?mc[1]-1:0),along=-.10+.05*hm_+.03*l+.09*WT.fall-.05*v-.08*WT.rise-.15*c*(1-.5*WT.open);
      let p=add(add(C,F,along),N2,.10);p=add(p,up_,hh);p=add(p,R2,-.035-.13*c*(1-.5*WT.open)+.05*v);hip=mix3(hip,p,wRide*.88)}}
  const heel=wRide*(phase=='drop'?cl(max(WT.line*.9,WT.home*.62)+WT.carve*.35-WT.cut):0);
  const up=norm(add(q.ch,hip,-1)),cu=norm(add(add(up,norm(add(q.nk,q.ch,-1)),.8),U,.3*st));
  // arms follow a beat behind, like weight on a string
  const trailing=(k,p)=>{const o=add(p,C,-1),s=(bd.ar??={})[k]??={p:o,v:[0,0,0]};if(!dt){s.p=o;s.v=[0,0,0]}else for(let i=0;i<3;i++){const e=lerp(260,95,st);s.v[i]+=((o[i]-s.p[i])*e-s.v[i]*lerp(30,13,st))*dt;s.p[i]+=s.v[i]*dt}return add(C,s.p)};
  S.claim=dt?damp(S.claim||0,0,.55,dt):S.claim||0;const clm=sm(.30,.75,S.claim)*st,arm=(h,e,s,k)=>[s0=>{let v=add(h,s,-1).map(x=>x*1.12);const l=hypot(...v);v=mix3(v,norm([v[0],v[1]*.25-.10,v[2]]).map(x=>x*l),st*.85);if(clm>0)v=mix3(v,add(U,shAx,k=='L'?.35:-.35).map(x=>x*.56),clm);return trailing(k,add(s0,v))},s0=>add(add(s0,add(e,s,-1),1.1),U,-.22*st),null];
  const top_=norm(add(add([0,0,0],N2,cos(lb*PI)),F,sin(lb*PI)+.02)),leg=(a,t,k,f,open,kx,kd)=>[mix3(a,f,st),norm(mix3(norm(add(t,a,-1)),norm(add(R2,F,open)),st)),norm(add(mix3(top_,N2,st),F,sin(PI*st)*.6)),a=>mix3(kd?add(add(add(k,F,kd[0]*.4),N2,kd[1]*.4),R2,kd[2]*.4):k,add(add(add(a,R2,.85),F,kx),N2,.25),st)];
  const aL=arm(q.hL,q.eL,sL,'L'),aR=arm(q.hR,q.eR,sR,'R');let pu_=norm(add(up,mix3(U,N2,.3),1.1*st)),cu_=cu;if(mc){pu_=norm(mix3(pu_,W3(MO.v(mc,1)),wm*.55));cu_=norm(mix3(cu,W3(MO.v(mc,2)),wm*.66))}
  // the trunk: folded along the board on a fast line, over the toes in a bottom turn, and held upright while the legs lie over in a cutback
  const shape=phase=='drop'?wRide:0,sl=shape*WT.line*(1-max(WT.cut,WT.carve)),sv=shape*WT.carve,hm=shape*WT.home,sc_=shape*WT.cut*(1-.7*WT.home);
  if(shape>.01){const Y=[0,1,0],a=(x,y,z,k=U)=>norm(add(add(k.map(q=>q*y),F,x),R2,z));cu_=norm(mix3(cu_,a(.80,.66,.16),sl*.78));pu_=norm(mix3(pu_,a(.50,.86,.05),sl*.7));const dk_=shape*(S.duck||0)*(1-max(WT.cut,WT.carve)*.6);cu_=norm(mix3(cu_,a(.78,.62,.14),dk_*.7));pu_=norm(mix3(pu_,a(.62,.78,.05),dk_*.6));
    cu_=norm(mix3(cu_,a(.60,.62,.50),sv*.75));const ri=shape*WT.rise;cu_=norm(mix3(cu_,a(.16,.97,.16),ri*.6));pu_=norm(mix3(pu_,a(.06,.99,.08),ri*.5));pu_=norm(mix3(pu_,a(.22,.90,.34),sv*.6));
    const ct=norm(add(add(Y.map(q=>q*.95),U,.35),F,lerp(.05,.30,WT.open)));cu_=norm(mix3(cu_,ct,sc_*.72));pu_=norm(mix3(pu_,norm(add(ct,U,.35)),sc_*.6));cu_=norm(mix3(cu_,a(.46,.84,.20,norm(add(Y,U,.8))),hm*.82));pu_=norm(mix3(pu_,a(.24,.95,.10,norm(add(Y,U,.8))),hm*.7))}
  // arms as the footage has them, over the top of the captured swing
  const reach=(h,k)=>[s0=>{let v=h[0](s0);if(shape<.01)return v;const Y=[0,1,0],L_=k=='L',to=(x,y,z,l,w)=>{if(w>.01)v=mix3(v,add(s0,norm(add(add(add([0,0,0],F,x),Y,y),R2,z)),RIG.AL*l),w)};
      if(L_){to(.72,-.62,.22,.80,sl*.75);to(.95,-.05,.22,.94,sv*.75);to(.78,.60,.16,.95,shape*WT.rise*.75);to(.55,-.90,.05,.90,sc_*(1-WT.open)*.85);to(.60,.28,-.62,.95,shape*max(WT.cut,WT.open*.5)*WT.open*.75*(1-WT.home)**2);to(.88,-.34,.16,.84,hm*.85)}
      else{to(-.90,-.02,-.10,.95,sl*.75*(1-S.tube));to(-.20,.95,.18,.96,sc_*(1-WT.open)*.85);to(-.55,.45,.50,.92,shape*max(WT.cut,WT.open*.5)*WT.open*.7*(1-WT.home)**2);to(-.50,-.30,.52,.80,hm*.85)}
      const q=hold_[k];return q?touch(k,s0,v):v},s0=>{const p=h[1](s0);if(shape<.01||k!='L')return p;const w=sc_*(1-WT.open)*.9+sl*.5*(1-sc_);return mix3(p,add(add(add(s0,F,.15),R2,-.75),[0,1,0],-.25),w)},h[2]];
  RIG.stand({neck:phase=='drop'||phase=='over'?st:0,dt:dt||0,hip,up:pu_,left:norm(mix3(hpA,add(F.map(x=>x*.92),R2,-.38),hm*.7)),chestUp:cu_,chestLeft:norm(mix3(shA,add(F.map(x=>x*.80),R2,-.60),hm*.85)),look:(()=>{let a=norm(add(add(F,R2,.25*st+turn*.6),U,-.05+.03*st+.10*Zm.tb*st));const w=Zm.cut*sm(.12,.5,Zm.cp)*st*.72;if(w>.01){const b=norm(add(add([0,0,0],F,-.55),R2,-.85));a=norm(add(mix3(a,b,w),R2,-.25*w))}if(hm>.01)a=norm(mix3(a,norm(add(F.map(x=>x*.45),[-1,.10,0],.8)),hm*.9));return a})(),headUp:norm(mix3(norm(add(U,F,.06*st)),N2,pr)),hands:{L:reach([armM('L',6,aL[0]),poleM('L',6,aL[1]),null],'L'),R:reach([armM('R',8,aR[0]),poleM('R',8,aR[1]),null],'R')},feet:{L:leg(q.aL,q.tL,q.kL,fL,.55,.62,kp.L),R:(g=>{if(heel<.01)return g;const e=heel;return[add(add(g[0],N2,.085*e),R2,.035*e),norm(add(g[1],N2,-.75*e)),norm(add(g[2],R2,.75*e)),a=>add(add(g[3](a),F,.45*e),N2,-.30*e)]})(leg(q.aR,q.tR,q.kR,fR,.12,.30,kp.R))}});
  RIG.board(C,F,N2,R2);const Q=RIG.P;bd.hands=[[Q.wrL,0],[Q.wrR,PI]];bd.box=add(q.hip,U,.12);bd.st=st;bd.hip=Q.hip;{const h=Q.he;bd.hp=dt&&bd.hp?bd.hp.map((v,i)=>damp(v,h[i],7,dt)):[...h];const d=bd.hp.map((v,i)=>v-h[i]),l=hypot(...d)||1,m=min(l,.22)/l;bd.sw=d.map(v=>v*m)}}
/* ---- wipeout: what the water does to a loose body ---- */
const TUMBLE=2.5;let prof=null;
function profile(u){prof=[];for(let b=0;b<NP;b++){const p=get(u,b);if(p.q>-9*Hw&&p.q<14*Hw)prof.push([p.q,p.y,TS[b]])}}
function surfaceAt(q){let y=0,hit=0;for(let i=prof.length-1;i>0;i--){const a=prof[i-1],b=prof[i];if(b[2]<15.2)break;if((a[0]-q)*(b[0]-q)<=0){y=lerp(a[1],b[1],(q-a[0])/(b[0]-a[0]||1e-6));hit=1;break}}
  if(!hit)for(let i=1;i<prof.length;i++){const a=prof[i-1],b=prof[i];if(b[2]>9.6)break;if(q>=a[0]&&q<=b[0]){y=lerp(a[1],b[1],(q-a[0])/(b[0]-a[0]||1e-6));hit=1;break}}
  return hit?y:q>0&&q<.5*Hw?Hw*.6:0}
function swirl(p,v,k){const q=-p[2],ys=surfaceAt(q),wet=sm(-.10,.22,ys-p[1]),dq=q-.85*Hw,dy=p[1]-.42*Hw,near=sm(1.5*Hw,.45*Hw,hypot(dq,dy))*S.rough*sm(2.6,.8,p[0]/Hw),w=3.1*near,n=near*2.6,bo=k[0]=='b';
  const vw=[-(S.tv||0)*.8+n*sin(T*7+p[1]*3),-w*dq+n*sin(T*5.3+p[0]*2.2+1)+(p[1]<-1?2:0),-(w*dy)+n*sin(T*6.1+p[1]*2.7+2)],dr=(bo?2.2:3.4)*wet;
  return[(vw[0]-v[0])*dr-v[0]*.05,-G*(1-wet*(bo?1.9:k=='he'?1.75:k=='nk'||k[0]=='s'?1.45:1.18))+(vw[1]-v[1])*dr,(vw[2]-v[2])*dr-v[2]*.05]}
function letGo(why){if(!RIG.P.hip||!bd.C||phase=='under')return;const f=frame(S.u,S.r),ride_=phase=='drop';S.tv=ride_?vp:0;S.rough=ride_?1:.55;const v=add(add(f.tx.map(x=>x*(ride_?S.vx-vp:1)),f.up,ride_?S.vs:-2.5),f.n,1.6),nose=/nose|steep|edge/i.test(why);
  const sp=add(bd.R.map(x=>-x*(nose?6.5:rnd(-3,4))),bd.F,nose?rnd(-1,1):rnd(-4,4));profile(S.u);RIG.fall(bd,nose?add(v,bd.F,2.2):v,sp,1/110)}

/* ================= drawing ================= */
const persp=(f,a,n,z)=>{const t=1/Math.tan(f*PI/360);return[t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]},mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
function foamStep(dt){const f=S.flow||0;SEA.foam({uH:Hw,uMix:form<1?form:hol,uHol:form<1?0:hol*amp},dt,[S.u+xc,get(S.u,S.r).tau+lab],xc,lab,ME[form<1?'calm':'breaking'].geo,S.newSea,wake,phase=='wait'?.16:.20+.16*f+.10*cl(abs(S.lean)),phase=='drop'?.62+.34*f:.40);S.newSea=0}
let cloth={};const hex=h=>[1,3,5].map(i=>Math.pow(parseInt((h||'#888888').slice(i,i+2),16)/255,2.2));
function meshBody(){const m=RIG.mesh(),geo=STAGE.packed(m.v,{aP:3,aN:3,aJ:4,aW:4,aM:2,aQ:3},m.i);
  // under the surface he shows through it, fading with depth
  OB.sunk=STAGE.mesh(geo,STAGE.material(VBODY,FBODY,{...STAGE.FADE,depthFunc:THREE.GreaterDepth,side:THREE.FrontSide}),3);OB.him=STAGE.mesh(geo,STAGE.material(VBODY,FBODY,{alphaToCoverage:true}),4);
  SH.scene=new THREE.Scene();SH.scene.matrixWorldAutoUpdate=false;SH.him=STAGE.mesh(geo,STAGE.material(VBODY,FSHD,{colorWrite:false,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4}),0,SH.scene);
  cloth={uO:[...BODY.colors[5],...['#efe8d8','#a07a50','#efe8d8','#efe8d8'].flatMap(hex)]}}
// ---- his pictures, and two small views of him from the sun and from straight above, which is where shadows come from
const SKN={};let SH=null;const SHN=1024;
async function loadSurfer(){const img=(k,u,m)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{SKN[k]=STAGE.picture(i);ok()};i.onerror=no;i.src='assets/'+u+'?v=26'});
  await Promise.all([img('uSuit','suit.jpg'),img('uSuitN','suit-n.jpg'),img('uSkin','skin.jpg'),img('uHair','hair.webp')]);BODY.bin=Uint8Array.from(atob(BODY.b),c=>c.charCodeAt(0)).buffer;BODY.b='';
  SH={s:STAGE.shadowMap(SHN),u:STAGE.shadowMap(SHN),eye:STAGE.view()}}
// a flat view of a box around him, looking along -d
const ortho=(c,d,w,z)=>{const r=norm(cross(abs(d[1])>.95?[1,0,0]:[0,1,0],d)),u=cross(d,r);return[r[0]/w,u[0]/w,-d[0]/z,0,r[1]/w,u[1]/w,-d[1]/z,0,r[2]/w,u[2]/w,-d[2]/z,0,-dot(r,c)/w,-dot(u,c)/w,dot(d,c)/z,1]};
function castHim(){const o=SH.o={uSh:SH.s.depthTexture,uUp:SH.u.depthTexture},c=bd.C?add(bd.hip||bd.C,bd.N,.0):[0,-999,0];o.uSM=ortho(c,SUN,1.45,6);o.uUM=ortho(c,[0,1,0],1.45,3);if(!rm())return o;STAGE.set(SH.him.material,{uB:RIG.mats,uSw:bd.sw||[0,0,0],uHair:SKN.uHair});
  for(const [t,m] of [[SH.s,o.uSM],[SH.u,o.uUM]]){STAGE.look(m,I4,SH.eye);STAGE.render(SH.scene,SH.eye,t)}return o}
const I4=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const NPART=1300,NDROP=1400;
function buildScene(){const M=STAGE.material,F=STAGE.FADE,far={depthWrite:false};
  for(const [k,f] of [['bake',FSKYBAKE],['down',FDOWN],['rays',FRAYS],['post',FPOST]])MT[k]=M(VQ,f,{depthTest:false,depthWrite:false});MT.up=M(VQ,FUP,STAGE.GLOW);
  OB.wave=STAGE.mesh(ME.calm.geo,M(VWAVE,FWAVE,{side:THREE.BackSide}),0);OB.sky=STAGE.mesh(STAGE.tri,M(VQ,FSKY,far),5);OB.deep=STAGE.mesh(STAGE.tri,M(VQ,FUNDER,{depthTest:false,depthWrite:false}),-1);
  OB.rib=STAGE.mesh(STAGE.strip(new Float32Array(200*6),{aS:4,aD:2},100),M(VRIB,FRIB,F),6);const at=SPRAY.atlas(),part=(d,live,o)=>{const m=M(VPART,FPART,F);STAGE.set(m,{uAt:at,uKind:live});return STAGE.mesh(SPRAY.quad(d,live),m,o)};
  OB.mist=part(new Float32Array(NPART*12).map(random),0,8);OB.mist.geometry.instanceCount=NPART;OB.drop=part(new Float32Array(NDROP*12),1,9);
  SPRAY.layers(ME);OB.foam=STAGE.mesh(ME.calm.foam,M(VSHELL,FSHELL,{alphaToCoverage:true}),4.5)}
function draw(dt){
  const a=W/H,vf=a<1?cam.f:cam.f*lerp(1,.92,cl(a-1.4)),b=basis(cam.p,cam.l,cam.roll),e=cam.p,near=.12,far=6000,Pm=persp(vf,a,near,far),V=[b.r[0],b.u[0],b.b[0],0,b.r[1],b.u[1],b.b[1],0,b.r[2],b.u[2],b.b[2],0,-dot(b.r,e),-dot(b.u,e),-dot(b.b,e),1],VP=mul(Pm,V),C3=[...b.r,...b.u,...b.b],ty=Math.tan(vf*PI/360),tan=[ty*a,ty];
  const com={uSky:skyRT.texture,uTex:tex,uSun:SUN,uSunC:SUNC,uHor:day.hor,uZen:day.zen,uEye:e,uT:T,uH:Hw,uHol:form<1?0:hol,uMix:form<1?form:hol,uForm:sm(.3,1,form),uAmp:amp,uXc:xc%1024,uLab:lab%1024,uCam:C3,uTan:tan,uAbs:day.abs,uSca:day.sca,uBody:day.body,uMv:phase=='title'?0:hypot(c0,phase=='drop'?vp:0)*PACE*slow*min(period,1/30)};
  const under=phase=='under'&&tPhase>TUMBLE;SEA.run(T);
  if(!under)foamStep(dt);Object.assign(com,{uSea:SEA.tex,uFm:SEA.foamTex,uFo:SEA.off(xc,lab)});
  Object.assign(com,castHim());
  const show=o=>{for(const k in OB)OB[k].visible=o.includes(k)};
  if(under){show(['deep']);DOLPHIN.hide();STAGE.set(OB.deep.material,{...com,uA:sm(.1,2.4,tPhase-TUMBLE),uAsp:a,uKind:SP().land,uTn:.72});
    const uA=sm(.1,2.4,tPhase-TUMBLE),rl=(1-uA)**2*2.4*sin(T*.9)+.12*sin(T*.4),c=cos(rl),q=sin(rl),Pu=persp(2*Math.atan(.72)*180/PI,a,.2,60),Vu=[c,-q,0,0,q,c,0,0,0,0,1,0,0,0,0,1],wt=day.abs.map((v,i)=>(day.zen[i]*.5+SUNC[i]*.13)*exp(-v*5)*.62);
    STAGE.look(Pu,Vu);LIFE.below(SP().land,tPhase-TUMBLE,wv.dolph,{uEye:[0,0,0],uSun:norm([.25,1,.35]),uT:T,uTex:tex,uLit:SUNC.map((v,i)=>v*.70*exp(-day.abs[i]*1.2)),uAmb:day.zen.map((v,i)=>(v*.55+day.hor[i]*.25)*exp(-day.abs[i]*.8)),uAbs:day.abs,uDen:.085,uCau:.9,uFog:wt,uGhost:0})}
  else{
    const ob=['wave','sky','mist','foam'];LIFE.hide();STAGE.look(Pm,V);OB.wave.geometry=ME[form<1?'calm':'breaking'].geo;STAGE.set(OB.wave.material,com);OB.foam.geometry=ME[form<1?'calm':'breaking'].foam;STAGE.set(OB.foam.material,com);if(form<.25)ob.pop();STAGE.set(OB.sky.material,com);
    // light reaching the surfer: tinted by however much wave stands between him and the sun
    const lp=get(S.u,S.r),tk=lp.th*.8,lit0=SUNC.map((c,i)=>c*lerp(exp(-day.abs[i]*tk*1.2)*(i==0?.55:.8),1,exp(-tk*1.5))*.9),lm=dot(lit0,[.3,.6,.1]),lit=lit0.map((v,i)=>lerp(v,lm*SUNC[i]/dot(SUNC,[.3,.6,.1]),.50)),wht=lit0.map((v,i)=>lerp(v,lm*SUNC[i]/dot(SUNC,[.3,.6,.1]),.80)+SUNC[i]*.05),amb=[0,1,2].map(i=>(day.zen[i]*.75+day.hor[i]*.45)*(.35+.65*lp.ao)*(CLIP.on?1.55:1)+(CLIP.on?SUNC[i]*.10:0)),bnc=[0,1,2].map(i=>day.sca[i]*.32*SUNC[i]*.8+day.body[i]*.8);
    dolphins(com,lit,amb,bnc);
    if(rm()){const wt=phase=='title'||phase=='wait',bu={...com,...cloth,...SKN,uSw:bd.sw||[0,0,0],uB:RIG.mats,uC:bd.C,uF:bd.F,uNn:bd.N,uRr:bd.R,uLit:lit,uAmb:amb,uBnc:bnc,uWet:phase=='title'?.55:1,uWp:wt&&man?man.pos:[0,-999,0],uWn:wt&&man?man.n:[0,1,0],uBelow:0};ob.push('him');STAGE.set(OB.him.material,bu);
      if(wt){ob.push('sunk');STAGE.set(OB.sunk.material,{...bu,uBelow:1})}}
    const pl=SUNC.map(v=>v*.55);
    if(wake.length>3){const d=[];for(let i=0;i<wake.length;i++){const w=wake[i],age=1-i/(wake.length-1),u=w.x-xc,r=rowAt(u,w.l-lab);const ts=TS[floor(r)];if(ts<15.1)continue;const fr=frame(u,cl(r,1,NP-3)),nx=wake[min(i+1,wake.length-1)],pv=wake[max(0,i-1)],du=nx.x-pv.x,dl=pv.l-nx.l;const m=hypot(du,dl)+.001,wd=.10+age*.42,sx=-dl/m,su=du/m;for(const s of [-1,1]){const p=add(add(add(fr.pos,fr.tx,s*wd*sx),fr.up,s*wd*su),fr.n,.035);d.push(...p,s,w.l,max(age,sm(17.4,15.1,ts)))}}
      if(d.length>12){ob.push('rib');const q=OB.rib.geometry;q.buf.array.set(d.slice(0,1200));q.pairs(min(100,d.length/12));STAGE.set(OB.rib.material,{...com,uAl:phase=='wait'?.30:.16+.20*(S.flow||0)+.26*(S.fl||0)+.30*(S.load||0),uLit:lit.map(v=>v*(1+1.5*(S.kick||0)))});}}
    const px=H/ty;STAGE.set(OB.mist.material,{...com,uVp:vp,uPx:px,uKind:0,uMe:add(P_me(),[0,.6,0]),uLit:pl,uCurl:phase=='wait'||phase=='title'?0:curlOn});
    if(drops.length){ob.push('drop');const q=OB.drop.geometry,d=q.buf.array,n=min(NDROP,drops.length),L=drops.length-n;
      // small bits are thrown water, big soft ones are mist
      for(let i=0;i<n;i++){const p=drops[L+i],o=i*12,g=p.t/p.l,mist=p.s>=.10,lone=!mist&&p.q%1<.4;d[o]=p.p[0];d[o+1]=p.p[1];d[o+2]=p.p[2];d[o+3]=mist?p.s*(.55+g):lone?.05+p.s*1.6:(.06+p.s*3.0)*(.6+1.5*g);d[o+4]=p.v[0];d[o+5]=p.v[1];d[o+6]=p.v[2];d[o+7]=p.q;d[o+8]=mist?p.a*1.3:min(1,p.a*1.25)*(1-g*g);d[o+9]=g;d[o+10]=mist?.75:.12;d[o+11]=mist||lone?8+floor(p.q*5%4):floor(p.q*7%8)}
      q.buf.needsUpdate=true;q.instanceCount=n;STAGE.set(OB.drop.material,{...com,uPx:px,uKind:1,uLit:wht,uCurl:1});}
    show(ob)}
  STAGE.render(STAGE.scene,STAGE.cam,RT.main);
  // glow: halve the picture five times, then add it back up
  let src=RT.main;RT.bl.forEach((t,i)=>{STAGE.pass(MT.down,{uSrc:src.texture,uPx:[1/src.width,1/src.height],uFirst:i?0:1},t);src=t});
  const sp=project(VP,add(e,SUN,1000)),vis=sp[2]>0?cl(1.5-max(abs(sp[0]),abs(sp[1]))*.55):0;STAGE.pass(MT.rays,{uSrc:RT.bl[2].texture,uS:[sp[0]*.5+.5,sp[1]*.5+.5],uK:under?0:vis*(.09+.10*S.tube)},RT.ray);
  for(let i=RT.bl.length-1;i>0;i--){const s=RT.bl[i];STAGE.pass(MT.up,{uSrc:s.texture,uPx:[1/s.width,1/s.height],uK:.9},RT.bl[i-1])}
  STAGE.pass(MT.post,{uSrc:RT.main.texture,uBl:RT.bl[0].texture,uRay:RT.ray.texture,uTex:tex,uR:[W,H],uExp:expo*day.exp,uWet:wetLens,uT:T%100,uFade:1-fade,uSpd:calm?0:cl((S.v-8)/14)*(phase=='drop'?1:0),uWarm:min(1,day.warm+(phase=='drop'?.30*(S.fl||0):0))})}
const P_me=()=>phase=='drop'&&bd.C?bd.C:[0,-999,0],rm=()=>!(eyes==2)&&bd.C,project=(m,p)=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w,w]};

/* ---- company ---- */
// how the dolphins meet this wave: the water nearest a point, and a place on the face by its height
let podL=[];function podStep(dt){if(!wv.dolph||phase!='drop'&&phase!='over'||S.t<2.6){if(DOLPHIN.D.length)DOLPHIN.reset();podL=[];return}S.dolph=1;
  const lo=rowOf(6.5),hi=rowOf(18.5),face=rowOf(14.6);
  const rowFor=(u,sh)=>{let a=face,b=hi;for(let n=0;n<11;n++){const m=(a+b)/2;get(u,m).y/Hw>sh?a=m:b=m}return a},
   near=(p,o)=>{let best=1e9,br=face;const a=o&&o.row!=null?max(lo,o.row-10):lo,b=o&&o.row!=null?min(hi,o.row+10):hi;for(let r=a;r<=b;r+=o&&o.row!=null?2.5:3){const q=get(p[0],r),d=(q.y-p[1])**2+(q.q+p[2])**2;if(d<best){best=d;br=r}}for(const r of [br-1.5,br+1.5]){const q=get(p[0],r),d=(q.y-p[1])**2+(q.q+p[2])**2;if(d<best){best=d;br=r}}if(o)o.row=br;return frame(p[0],cl(br,1,NP-3))};
  podL=DOLPHIN.pod({su:max(S.u,1.2),Hw,t:S.t,vp,c0,frame,rowFor,near},dt||0,(kind,p,F,n,sp,len)=>{
    if(kind=='breath'){for(let i=0;i<16;i++)drops.push({p:add(p,[rnd(-.03,.03),0,rnd(-.03,.03)]),v:add(add([rnd(-.5,.5),rnd(1.2,3.2),rnd(-.5,.5)],n,rnd(.5,1.4)),F,-.6),s:rnd(.05,.20),a:rnd(.10,.26),t:0,l:rnd(.35,.8),q:random()*60});return}
    const big=kind=='in',N_=big?120:60,at=add(p,F,len*(big?.34:.18));for(let i=0;i<N_;i++){const a=rnd(0,6.283),k=rnd(.3,1),side=add([Math.cos(a)*k,0,Math.sin(a)*k],n,0),up_=big?rnd(1.2,4.6):rnd(.6,3.2);drops.push({p:add(add(at,F,rnd(-.55,.35)),side,.16),v:add(add(side.map(x=>x*(big?2.1:1.2)),n,up_),F,big?rnd(-.5,1.6):rnd(.2,2.4)),s:rnd(.015,.085)*(i%9?1:4),a:i%9?rnd(.35,.85):.16,t:0,l:rnd(.4,1.05),q:random()*60})}})}
function dolphins(com,lit,amb,bnc){DOLPHIN.draw(podL,{...com,uLit:lit,uAmb:amb,uBnc:bnc,uDen:0,uCau:0,uFog:day.body.map((v,i)=>v*.9)},1)}

/* ================= sound ================= */
let ac,A={},mute=0;const SR=32000,PCM={};
function makeSound(){for(const [k,sec,f] of [['low',4,(w,l)=>l*1.5],['hi',3,(w,l,m)=>m*.5],['ir',4,(w,l,m,q)=>w*Math.pow(1-q,2.6)]])PCM[k]=[0,1].map(()=>{const n=SR*sec,X=4000,d=new Float32Array(n+X);let l=0,m=0;for(let i=0;i<n+X;i++){const w=random()*2-1;l=l*.985+w*.05;m=m*.7+w*.3;d[i]=f(w,l,m,min(1,i/n))}if(k!='ir')for(let i=0;i<X;i++)d[i]=d[i]*(i/X)+d[n+i]*(1-i/X);return d.slice(0,n)})}
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)();const N=k=>{const b=ac.createBuffer(2,PCM[k][0].length,SR);PCM[k].forEach((d,c)=>b.copyToChannel(d,c));const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.start();return s};
  const out=ac.createGain();out.gain.value=.9;const lim=ac.createDynamicsCompressor();out.connect(lim).connect(ac.destination);A.out=out;
  const ch=(src,type,f,q=.7)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const v=ac.createGain();v.gain.value=0;src.connect(b).connect(v).connect(out);return{b,v}};
  const low=N('low'),hi=N('hi');A.sea=ch(low,'lowpass',420);A.roar=ch(low,'lowpass',200);A.body=ch(hi,'bandpass',900,.5);A.air=ch(hi,'highpass',3600);A.hol=ch(low,'bandpass',150,3.2);A.carve=ch(hi,'bandpass',900,.9);
  // a slow chord that opens up as the wave does
  const ir=ac.createBuffer(2,PCM.ir[0].length,SR);PCM.ir.forEach((d,c)=>ir.copyToChannel(d,c));const rv=ac.createConvolver();rv.buffer=ir;const pf=ac.createBiquadFilter();pf.type='lowpass';pf.frequency.value=400;const pg=ac.createGain();pg.gain.value=0;pf.connect(pg);pg.connect(out);pg.connect(rv);const rg=ac.createGain();rg.gain.value=.75;rv.connect(rg).connect(out);A.pf=pf;A.pg=pg;
  A.osc=[73.42,110,146.83,185,220,329.63].map((f,i)=>[-1,1].map(s=>{const o=ac.createOscillator(),v=ac.createGain();o.type=i<2?'triangle':'sawtooth';o.frequency.value=f;o.detune.value=s*(5+i);v.gain.value=[.30,.22,.09,.07,.055,.04][i];o.connect(v).connect(pf);o.start();return o}))}catch(e){ac=null}}
const CH=[[73.42,110,146.83,185,220,329.63],[61.74,92.5,146.83,185,220,293.66],[98,146.83,196,246.94,293.66,369.99],[110,164.81,220,246.94,329.63,369.99]];let chI=0,chT=0;
function swellSound(){boom(.35)}
// rewards sit inside the music: a note from the chord that is playing, and a thump you feel
function tone(type,f0,f1,sec,gain,attack=.01,at=0){if(!ac||mute)return;const t=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+sec);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(v).connect(A.out);o.start(t);o.stop(t+sec+.05)}
function pip(n,at=0){const f=CH[chI][min(5,1+n)]*2;tone('triangle',f,f,.5,.10,.01,at);if(!at)tone('sine',170,85,.12,.25)}
function slash(){if(!ac||mute)return;const t=ac.currentTime,b=ac.createBuffer(1,PCM.hi[0].length,SR);b.copyToChannel(PCM.hi[0],0);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(700,t+.28);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.25,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+.34);s.connect(f).connect(v).connect(A.out);s.start(t,random()*2);s.stop(t+.4);tone('sine',150,75,.2,.30)}
function boom(k){tone('sine',180,90,.35,.35*k,.02);if(!ac||mute)return;const t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(75,t);o.frequency.exponentialRampToValueAtTime(26,t+1.4);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.7*k,t+.04);v.gain.exponentialRampToValueAtTime(.0001,t+1.8);o.connect(v).connect(A.out);o.start();o.stop(t+2)}
function mix(dt){if(!ac)return;const t=ac.currentTime,set=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),r=phase=='drop',u=phase=='under'&&tPhase>TUMBLE,k=S.tube,near=phase=='wait'?sm(60,0,S.label-lab):r?1:phase=='over'?sm(3.5,0,tPhase)*.6:0,sp=r?cl(S.v/15):0;
  set(A.out.gain,mute||paused?0:.9,.1);set(A.sea.v.gain,u?.05:(.22+.08*sin(T*.5))*(1-.75*k));set(A.roar.v.gain,u?1.1:near*(.35+.75*curlOn)*(1-k*.72)*(1+.5*(S.burst||0))*(1-.25*(r?S.load||0:0)));set(A.roar.b.frequency,u?110:180+near*340+curlOn*260-k*330);
  set(A.body.v.gain,u?0:near*curlOn*.34*(1-k*.86));set(A.air.v.gain,u?0:(.012+.09*(S.flow||0)*sp+.10*sp*sp+.05*cl(S.g/30)*sp)*(1-k*.8));set(A.carve.v.gain,r?.30*(S.load||0):0,.04);set(A.carve.b.frequency,900+1500*(S.load||0),.04);set(A.hol.v.gain,k*(1.15+.5*(S.deepNow||0)),.12);set(A.hol.b.frequency,130+S.v*4);
  chT+=dt;if(chT>(r?6.5:11)){chT=0;chI=(chI+1)%4;A.osc.forEach((p,i)=>p.forEach(o=>o.frequency.setTargetAtTime(CH[chI][i],t,.5)))}
  set(A.pg.gain,.055+.16*awe,.6);set(A.pf.frequency,300+2300*awe*awe+(u?-150:0),.5)}

/* ================= words, touch, loop ================= */
let paused=0,rides=0,learned={};try{learned=JSON.parse(localStorage.getItem('awe-learned2')||'{}')}catch(e){}
// a word stays up long enough to read, unless something urgent replaces it
const side=t=>SP().mir<0?t.replace(/left|right/gi,m=>({left:'right',right:'left',Left:'Right',Right:'Left'})[m]):t;
// how to hold the phone for each word: lean, nose down, turn, in degrees
const HOLD={'Point left':[0,0,-45],'More left':[0,0,-45],'Too far left':[0,0,-45],'Level out':[0,0,-45],'Nose down':[null,16,null],'Nose up':[null,-14,null],'Swing right':[0,-3,0],'Turn left':[null,null,-24],'Turn right':[null,null,24],'Carve up':[null,null,32],'Carve down':[null,null,-32],'Thumb down to paddle':[0,0,0,1],'Pump out!':'pump','Pump!':'pump','Pump':'pump','Drop and pump':'pump','Lift to stall':[null,-15,null],'Right climbs':[null,null,28],'Left drops':[null,null,-24],'Missed. Point left':[0,0,-45],'Missed. Nose down more':[0,18,-45]};
const PLAIN={'Point left':'Turn left','Carve down':'Turn left','Swing right':'Turn right','Carve up':'Turn right','Too far left':'Turn right','Thumb down to paddle':'Hold to paddle','Missed. Point left':'Missed. Turn left first','Missed. Nose down more':'Missed. Nose down sooner'};
const say=(t,hot)=>{const e=$('say'),n=performance.now(),g_=(T-(say.gt||0))*1000;if(say.k===t){if(t&&say.done==null&&$('gd').classList.contains('ok')&&phase=='drop'&&!/ump/.test(t)&&g_>250)say.done=T;return}if(!hot&&say.k&&g_>=0&&g_<1200&&n-(say.at||0)<4000&&say.done==null)return;if(t&&say.last==t&&T-say.off<2.5&&!/issed/.test(t)&&phase=='drop')return;if(say.k){say.last=say.k;say.off=T}say.k=t;say.at=n;say.gt=T;say.done=null;if(t)e.textContent=side(PLAIN[t]||t);$('cue').classList.toggle('on',!!t);$('cue').classList.remove('ok');let h=HOLD[t];if(Array.isArray(h)&&phase=='wait'&&t=='Nose down')h=[0,16,-45];if(t=='Hold it')h=[0,14,-45];say.h=t?h:null;$('gd').hidden=!say.h||!tilting()};
// orange is where to hold it, white is where you are holding it now, green means they match
const lay=(e,a)=>{e.style.transform=`rotateX(38deg) rotateZ(${a[2].toFixed(1)}deg) rotateX(${(a[1]*2.1).toFixed(1)}deg) rotateY(${(a[0]*1.3).toFixed(1)}deg)`};
function guide(){const h=say.h;if(!h||$('gd').hidden)return;const n=(performance.now()-say.at)/1000,m=SP().mir,a=(inp.a||[0,0,0]).map((v,i)=>v*57.3*(i==1?1:m)),pu=h=='pump',q=pu?[a[0],15*sin(n*5),a[2]]:[h[0]==null?a[0]:h[0]*m,h[1]??a[1],h[2]==null?a[2]:h[2]*m],c=(n%1.7)/1.7,k=pu?1:sm(0,.45,c),from=[a[0],cl(a[1],-25,25),a[2]];
  lay($('gt'),q.map((v,i)=>lerp(from[i],v,k)));$('gt').style.opacity=pu?1:sm(1,.86,c);lay($('gl'),[cl(a[0],-50,50),cl(a[1],-35,35),cl(a[2],-170,170)]);
  const ok=pu?S.pump?.k>0&&T-S.pump.at<.7:!h[3]&&abs(a[1]-q[1])<(h[1]==null?90:8)&&abs(a[2]-q[2])<(h[2]==null?999:h[2]>0==h[2]*m>0&&(a[2]-q[2])*q[2]>0&&abs(a[2])<60?45:14)&&(h[0]==null||abs(a[0]-q[0])<20)||h[3]&&inp.down;$('gd').classList.toggle('ok',!!ok);$('gd').dataset.go=h=='pump'?(q[1]>0?'down':'up'):h[3]?'':q[2]>a[2]+13?'right':q[2]<a[2]-13?'left':q[1]>a[1]+6?'down':q[1]<a[1]-6?'up':'';$('cue').classList.toggle('ok',!!ok&&n>.25);$('gd').classList.toggle('thumb',!!h[3])}
// did that pump work? says so the moment the stroke ends
let pmId=0,tnId=0,praise=0;function pumps(){const e=$('pm'),on=phase=='drop'&&tilting()&&!paused,p=S.pump,age=p?T-p.at:9,tn=S.turnAt?T-S.turnAt:9;if(S.t<.5)praise=0;e.classList.toggle('on',on&&((S.flow||0)>.04||age<1.6||tn<1.2));if(!on)return;
  const w=$('pmw'),b=$('pmb'),hit=c=>{for(const x of ['good','bad'])b.classList.remove(x);void b.offsetWidth;b.classList.add(c)};
  if(p&&pmId!==p.id+'/'+nth){pmId=p.id+'/'+nth;if(p.k>0){hit('good');w.textContent=praise++<3?'Good pump':''}else{hit('bad');w.textContent=p.why}}
  if(tn<1.2&&tnId!==S.turnAt){tnId=S.turnAt;hit('good');w.textContent=''}
  if(age>1.6&&tn>1.2)w.textContent='';b.style.setProperty('--f',(S.flow||0).toFixed(3))}
let endLine='',BEST={};try{BEST=JSON.parse(localStorage.getItem('awe-score2')||'{}')}catch(e){}
function ends(k){const b=S.best,m=S.made;rides++;tries++;if(m>1.5)big=min(6,big+1);if(k==2)big=max(0,big-1);S.rode=ride?S.t:0;S.pts=ride?round(S.rode*5+(S.base||0)+(k==2?0:S.extra||0)+(k==2&&S.tubeT>1?S.tubeT*15:0)):0;CLIP.close();
  try{if(S.t>9&&k!=2){const q=tilting()?'tilt':'ride';learned[q]=(learned[q]||0)+1;localStorage.setItem('awe-learned2',JSON.stringify(learned))}}catch(e){}
  const bits=S.rode>1?[`${round(S.rode)}s`]:[];if(b>1)bits.push(`${b.toFixed(1)}s barrel`);if(S.moves)bits.push(`${S.moves} move${S.moves==1?'':'s'}`);if(S.extra)bits.push(k==2?`flow bonus lost (${S.extra})`:`flow bonus +${S.extra}`);
  S.sum=bits.join(', ');endLine=k==2?(S.why||'Under'):k!=4&&(S.turns>=3||m>1)?'Beautiful':k==4?'Rode the foam in':k==3?'Too far ahead':k==1?'All the way!':inp.a?'Over the back':'Out the back';
  const id=SP().n,old=BEST[id];S.beat=S.pts>=30&&(!old||S.pts>old[0]);S.old=old;if(S.beat){BEST[id]=[S.pts];try{localStorage.setItem('awe-score2',JSON.stringify(BEST))}catch(e){}}}
let tries=0; // waves since the phone changed hands
let trans=0,fresh_=0;
// the wave is done: say how it went and wait for a choice
function after(){if(S.done||trans)return;S.done=1;if(phase=='wait')endLine=S.miss==3?'Missed. Keep paddling':S.miss==2?'Missed. Point left':S.miss==4?'Missed. Level out':inp.a?'Missed. Nose down more':'Missed it';showEnd();if(phase!='wait'&&CLIP.play())fade=1;CLIP.ui()}
function showEnd(){const e=$('end'),n=$('endn'),r=S.pts||0,o=S.old;$('endt').textContent=side(endLine);e.classList.toggle('best',!!S.beat);e.classList.toggle('far',role=='screen');n.hidden=r<1;
  $('ends').textContent=r<1?'':S.sum;$('endb').textContent=r<1?'':S.beat?(o?`New best. It was ${o[0]}, ${o[1]}`:'First score to beat'):o?`Best ${o[0]}, ${o[1]}`:'';e.hidden=false;
  const t0=performance.now(),up=()=>{if(e.hidden)return;const k=calm?1:min(1,(performance.now()-t0)/700);n.textContent=round(r*(1-(1-k)**3));if(k<1)requestAnimationFrame(up)};up();if(S.beat)[1,3,5].forEach((q,i)=>pip(q,.55+i*.11))}
function again(){if(paused)pause();if(phase=='title')return;$('end').hidden=true;if(!trans||fresh_){trans=.001;fresh_=0}}
// the line-up: whoever is next sits facing you, with the shore behind. Choosing happens here, on the water
let lined=0,dare='';function lineup(d=''){if(paused)pause();audio();lined=1;dare=d;toastE=0;say('',1);$('pm').classList.remove('on');for(const i of ['end','bar','sheet','title'])$(i).hidden=true;trans=0;fade=0;goSpot();startSet();light(0);phase='title';cam.cut=1;$('lu').hidden=false;$('pair').hidden=true;showLine()}
const menu=()=>lineup();
function pass(){skill=0;const b=BEST[SP().n];tries=0;lineup(b?`Beat ${b[0]}`:'Your turn')}
function go_(){if(phase!='title'||trans)return;audio();trans=.001;fresh_=0}
function showLine(){$('luspot').textContent=SP().n;$('ludare').textContent=dare;$('ludare').hidden=!dare;$('luhow').textContent=role=='screen'?'Hold the phone to paddle out':'';marks()}
const marks=()=>{const q=role=='board'?bSpot:spot;document.querySelectorAll('[data-spot]').forEach(b=>b.classList.toggle('on',+b.dataset.spot==q))};
// the sun moves on a little with every wave
function light(n){const P=SP(),x=(P.day+(spot?(n*.25)%1:n*.5))%4,i=floor(x),k=x-i,a=DAYS[i],b=DAYS[(i+1)%4],o={};for(const q in a)o[q]=Array.isArray(a[q])?mix3(a[q],b[q],k):typeof a[q]=='number'?lerp(a[q],b[q],k):a[q];o.seed=a.seed+n*.37;Object.assign(o,P.over);o.kind=P.land;setDay(o)}
function next(){const t=phase=='title';goSpot();startSet();light(nth-1);wetLens=0;if(t)begin()}
const yh_=()=>S.cy2||0;
let feC=0,feL=-1;try{feC=+(localStorage.getItem('awe-sec')||0)}catch(e){}const feSeen=()=>{if(S.feT!=feL){feL=S.feT;feC++;try{localStorage.setItem('awe-sec',feC)}catch(e){}}return feC};
function words(){let t='';const w=(S.label-lab)*3.4/max(3.4,Hw),k=touchy,tl=tilting(),new_=(learned[tl?'tilt':'ride']||0)<8;
  let hot=0;S.hush=max(0,(S.hush||0)-1/60);const hint=(k,s,x)=>{S.hints??={};S.hints[k]=(S.hints[k]||0)+1/60;return S.hints[k]<s?x:''};
  if(phase=='wait'){t=tPhase<2.2&&!inp.down?SP().n:w>(wv.first?60:42)?'':w>30&&!inp.down?'Set coming':w>-1?(inp.down?(w<(wv.first?52:34)?(!inp.a?'':inp.a[2]>-.28?(inp.a[2]<-.12?'More left':'Point left'):inp.a[2]<-1.75?'Too far left':abs(inp.a[0])>.5?'Level out':inp.a[1]*57.3<7?'Nose down':'Hold it'):''):tl?'Thumb down to paddle':k?'Hold to paddle':'Hold Space to paddle'):inp.a?S.miss==3?'Missed. Keep paddling':S.miss==2?'Missed. Point left':S.miss==4?'Missed. Level out':'Missed. Nose down more':'Missed it';hot=w<52&&w>-1&&!!inp.down}
  else if(phase=='drop'){const s=S.t,uh=S.u/Hw;
    if(S.mv&&T-S.mvT<1.6){t=S.mv;hot=1}
    else if(S.rhT&&T-S.rhT<1.8){t='';hot=1}
    else if(S.fo>.3&&S.t>2){t=S.bal>.25||S.w>.3?(tl?'Nose up!':'Lean back!'):S.foamT>.4?'Ride it in':'Steady';hot=S.bal>.25?1:0}
    else if(S.out>.5)t=S.out>1.6?'You made it!':'Nose up'
    else if(tl&&!S.set&&s>.45){t='Swing right';hot=1}
    else if(tl&&S.t>1.5&&yh_()>.90&&uh>.3&&!(S.tubeT>0)){t='Turn left';hot=1}
    else if(tl&&S.low>.12){t='Turn right';hot=1}
    else if(tl&&uh<(SP().hol?.55:.25)&&hol<.45&&S.t>3&&S.vx<vp-.4){t='Drop and pump';hot=1}
    else if(tl&&S.passive>.9){t=S.cy2<.27?'Turn right':'Turn left';hot=1}
    else if(tl&&S.cue){t='Nose up';hot=1}
    else if(ride?.warn&&uh<1.2){t=tl?'Pump out!':'Lean forward!';hot=1}
    else if(s>2.4&&!S.hush&&T-S.feT<2.2&&S.tube<.2&&(S.feN=feSeen())<9){t=SP().hol?'Lip is going. Hit it!':'Barrel coming';hot=1}
    else if((S.extra||0)>=100&&s>10&&S.tube<.2&&(t=hint('bank',2.4,'Ride out over the top to bank it'))){}
    else if(new_&&!S.hush){t=s<1.3?'':S.tubeT>2.4?hint('race',4,tl?'Pump!':'Lean forward'):S.tubeT>.3?hint('in',2.6,'Stay in it'):
      (S.hs=tl?hint('climb',2.1,'Right climbs')||hint('fall',2.1,'Left drops'):s-(S.setT||0)<2.6?hint('turn',2.4,'Lean to turn'):'')?S.hs:
      S.tube<.3&&hol>.6&&uh<2.6&&uh>.1?hint('stall',2.4,tl?'Lift to stall':'Lean back'):
      tl&&SP().hol&&S.flow>.4&&S.turns<3?(yh_()<.34?hint('cu',4,'Carve up'):yh_()>.66?hint('cd',4,'Carve down'):''):
      hol<.5&&uh>-.3&&S.flow<.35&&s>4.5?hint('pump',7,tl?'Pump':'Pump'):''}}
  else if(phase=='over'||phase=='under')t='';
  if(phase=='drop'&&say.done!=null&&t==say.k&&T-say.done>.45)t='';if(performance.now()<toastE)t=toastT;if(S.done)t='';say(t,hot||S.done)}
let touchy=matchMedia('(pointer:coarse)').matches,pid=null,ox=0,oy=0,px=0,py=0;const RX=54,RY=82;
cv.addEventListener('pointerdown',e=>{if(phase=='title'||S.done||pid!=null)return;touchy=e.pointerType!='mouse';pid=e.pointerId;ox=px=e.clientX;oy=py=e.clientY;inp.down=1;if(TL.on&&(phase=='wait'&&level()||phase=='drop'&&S.t>1)){flatten();if(phase=='drop')toast('Lined up')}try{cv.setPointerCapture(pid)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;px=e.clientX;py=e.clientY;if(phase!='drop'||TL.on)return;let x=(px-ox)/RX,y=(oy-py)/RY;if(abs(x)>1.15)ox=px-Math.sign(x)*RX*1.15;if(abs(y)>1.15)oy=py+Math.sign(y)*RY*1.15;const dz=v=>{const a=cl((abs(v)-.07)/.93);return Math.sign(v)*(a*.55+a*a*.45)};inp.x=dz(x)*SP().mir;inp.y=dz(y)});
const lift=e=>{if(e&&e.pointerId!==pid)return;pid=null;inp.x=inp.y=0;inp.down=0};for(const t of ['pointerup','pointercancel'])cv.addEventListener(t,lift);cv.addEventListener('contextmenu',e=>e.preventDefault());
function widget(){const el=$('bd'),on=phase=='drop'&&!paused&&!tilting();if(el.on!==on){el.on=on;el.classList.toggle('on',on)}if(!on)return;const m=40+RX,held=pid!=null&&!tilting();$('fl').style.opacity=(S.flow||0).toFixed(2);
  el.style.left=held?cl(ox,m,innerWidth-m)+'px':'';el.style.top=held?cl(oy,130,innerHeight-118)+'px':'';el.classList.toggle('held',held);
  $('deck').style.transform=`rotate(${(S.lean*SP().mir*8).toFixed(1)}deg) scaleX(${(1-abs(S.lean)*.12).toFixed(3)})`;$('wt').style.transform=`translate(${(S.lean*SP().mir*30).toFixed(1)}px,${(-S.w*72).toFixed(1)}px)`;
  $('rl').style.opacity=cl(-S.lean*SP().mir);$('rr').style.opacity=cl(S.lean*SP().mir);el.classList.toggle('teach',(learned[tilting()?'tilt':'ride']||0)<3)}
const K={},KM={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
const keys=()=>{if(pid!=null)return;inp.x=((K.r?1:0)-(K.l?1:0))*SP().mir;inp.y=(K.u?1:0)-(K.d?1:0);inp.down=K.sp||0};
addEventListener('keydown',e=>{if(e.target.tagName=='BUTTON'&&(e.code=='Space'||e.code=='Enter'))return;if(S.done&&(e.code=='Enter'||e.code=='Space')){e.preventDefault();return again()}if(phase=='title'&&lined){if(e.code=='Enter'){e.preventDefault();return go_()}}if(phase=='title'&&e.code=='Enter')return $('go').hidden?0:$('go').click();const k=KM[e.code];if(k||e.code=='Space'){e.preventDefault();touchy=false;K[k||'sp']=1;keys()}if(e.code=='KeyV')view();if(e.code=='KeyM')hush();if(e.code=='Escape'||e.code=='KeyP')pause()});
addEventListener('keyup',e=>{const k=KM[e.code];if(k||e.code=='Space'){K[k||'sp']=0;keys()}});
const release=()=>{for(const k in K)K[k]=0;pid=null;lift()};addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase!='title'&&!paused&&role!='board')pause()});
function pause(){if(phase=='title')return;paused=!paused;$('pwhy').textContent='';release();$('pause').hidden=!paused;if(ac&&!paused)ac.resume()}
function view(){eyes=eyes?0:1;$('view').textContent=eyes?'Your eyes':'Follow'}function hush(){mute=!mute;$('snd').textContent=mute?'Sound off':'Sound on'}
function begin(){audio();lined=0;dare='';$('title').hidden=$('lu').hidden=true;$('bar').hidden=false;phase='wait';tPhase=0;cam.cut=1}
$('go').onclick=begin;$('view').onclick=view;$('snd').onclick=()=>{audio();hush()};$('back').onclick=pause;$('hold').onclick=pause;
/* ================= tilt and TV ================= */
// The phone is the board. Its nose, rails and tail are found once, when you line it up, and from then on
// the board in the water copies the phone's turn, lean and pitch angle for angle.
const LINK=location.origin+location.pathname,RAD=PI/180;
const TL={on:false,live:false,at:0,h:[],a:[0,0,0],v:[0,0,0]},cap=n=>{try{return Promise.resolve(window.claude?.use?.(n)).catch(()=>null)}catch(e){return Promise.resolve(null)}};
const turn180=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
// phone axes in the room: columns are the phone's right edge, top edge and screen, as east, north, up
const poseOf=(A,B,C)=>{const a=A*RAD,b=B*RAD,c=C*RAD,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);return[[ca*cc-sa*sb*sc,sa*cc+ca*sb*sc,-cb*sc],[-cb*sa,ca*cb,sb],[ca*sc+sa*sb*cc,sa*sc-ca*sb*cc,cb*cc]]};
const inRoom=(M,v)=>[0,1,2].map(i=>M[0][i]*v[0]+M[1][i]*v[1]+M[2][i]*v[2]);
function attitude(M){const n=inRoom(M,TL.nose),q=inRoom(M,TL.rail),u=inRoom(M,TL.deck);return[atan2(-q[2],u[2]),-Math.asin(cl(n[2],-1,1)),atan2(n[0],n[1])]} // right rail down, nose down, turned right
function onTilt(e){if(e.beta==null||e.gamma==null)return;const now=performance.now(),M=poseOf(e.alpha||0,e.beta,e.gamma);TL.M=M;TL.live=true;if(!TL.nose)flatten();
  const w=attitude(M),a=[w[0],w[1],turn180(w[2]-TL.y0)],d=(now-TL.at)/1000;
  // how fast it is turning, so the picture can make up for the trip to the TV
  TL.h.push([now,...a]);while(TL.h.length>2&&now-TL.h[0][0]>55)TL.h.shift();const o=TL.h[0],g=(now-o[0])/1000;TL.v=g>.02&&d<.2?a.map((v,i)=>cl(turn180(v-o[i+1])/g,-9,9)):[0,0,0];
  TL.a=a;TL.at=now;if(role=='board')tx(now)}
// however it is being held right now becomes a flat board pointing straight ahead
function flatten(){const M=TL.M;if(!M)return;const a=(screen.orientation?.angle??window.orientation??0)*RAD,up=[M[0][2],M[1][2],M[2][2]];
  let f=[sin(a),cos(a),-1];f=norm(add(f,up,-dot(f,up)));TL.deck=up;TL.nose=f;TL.rail=cross(f,up);const n=inRoom(M,f);TL.y0=atan2(n[0],n[1]);TL.a=[0,0,0];TL.v=[0,0,0];TL.h=[]}
const level=()=>abs(TL.a[0])<.17&&abs(TL.a[1])<.09&&ahead(),ahead=()=>abs(TL.a[2])<.35; // held near enough to flat to call it flat
const past=(v,dead)=>Math.sign(v)*max(0,abs(v)-dead*RAD),bend=(v,dead,full)=>{const a=cl((abs(v)-dead*RAD)/((full-dead)*RAD));return Math.sign(v)*(a*.7+a*a*.3)};
const steer=(a,v,lead)=>{const q=a.map((x,i)=>x+cl(v[i]*lead,-.3,.3));inp.a=q;inp.x=bend(q[0],1.5,26);inp.y=bend(q[1],2,18);inp.h=cl(past(q[2],1.5),-1.75,1.2)},steerIn=(a,v,l)=>{const m=SP().mir;steer([a[0]*m,a[1],a[2]*m],[v[0]*m,v[1],v[2]*m],l)},unsteer=()=>{inp.x=inp.y=inp.h=0;inp.a=null};
const tiltNow=()=>performance.now()-TL.at<400?[bend(TL.a[0],1.5,26),bend(TL.a[1],2,18)]:[0,0];
let perms=null,mState='';const permsReady=cap('permissions').then(async p=>{perms=p;if(p)try{const s=await p.state('motion');mState=typeof s=='string'?s:s?.motion||s?.state||''}catch(e){}});
// resolves 'ok', 'again' (allowed, needs one more tap) or 'no'
async function startTilt(intent){
  if(TL.live&&performance.now()-TL.at<1000)return'ok';if(mState=='unavailable'||!('DeviceOrientationEvent'in window))return'no';
  if(perms&&mState&&mState!='granted'){try{sessionStorage.setItem('awe-intent',intent)}catch(e){}try{await perms.request(['motion']);const s=await perms.state('motion');mState=typeof s=='string'?s:s?.motion||''}catch(e){}return mState=='granted'?'again':'no'}
  const E=typeof DeviceMotionEvent!='undefined'&&DeviceMotionEvent.requestPermission?DeviceMotionEvent:DeviceOrientationEvent;
  if(E.requestPermission){let s='denied';try{s=await E.requestPermission()}catch(e){}if(s!='granted')return'no'}
  removeEventListener('deviceorientation',onTilt);addEventListener('deviceorientation',onTilt);const t=performance.now();while(!TL.live&&performance.now()-t<1300)await new Promise(r=>setTimeout(r,60));if(!TL.live)return'no';flatten();return'ok'}

/* phone and TV talk straight to each other. A public PeerJS server only introduces them. */
const joinHash=(/^#([a-z0-9]{4})$/.exec(location.hash)||[])[1]||'';
const loadJS=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.append(e)});
const PEER=window.PEER_OPTIONS||{debug:0};
async function directRoom(host){
  if(!window.Peer)await loadJS('vendor/peerjs.min.js');
  const peers=new Map(),mine={},open=new Set();
  const hear=(id,d)=>{if(!d||typeof d!='object'||Array.isArray(d))return;const o=peers.get(id)?.presence||{},p={...o};for(const k of ['board','screen','m','st','spot','ver','go'])if(k in d)p[k]=d[k];peers.set(id,{peer:id,isMe:false,sameTab:false,presence:p,updatedAt:Date.now()})};
  const wire=c=>{open.add(c);c.on('data',d=>hear(c.peer,d));const gone=()=>{open.delete(c);peers.delete(c.peer)};c.on('close',gone);c.on('error',gone);try{c.send(mine)}catch(e){}};
  const presence=async p=>{Object.assign(mine,p);for(const c of open)if(c.open&&(c.dataChannel?.bufferedAmount||0)<4096)c.send(p)};
  const room={peers:()=>[...peers.values()],presence};
  const start=id=>new Promise((ok,no)=>{const p=id?new Peer(id,PEER):new Peer(PEER);let up=false;const fail=e=>{if(!up){p.destroy();no(e)}};p.on('open',()=>{up=true;ok(p)});p.on('error',fail);p.on('disconnected',()=>setTimeout(()=>{if(up&&!p.destroyed)try{p.reconnect()}catch(e){}},1500));setTimeout(()=>fail(Error('timeout')),12000)});
  return{direct:true,peers:()=>[],onPeers(){},presence:async()=>{},async join(name){
    const id='inside-the-wave-'+name;
    if(host){const p=await start(id);p.on('connection',c=>c.on('open',()=>wire(c)));return room}
    const p=await start('');
    const dial=()=>new Promise((ok,no)=>{const c=p.connect(id,{reliable:false,serialization:'json'}),t=setTimeout(()=>no(Error('timeout')),12000),bad=e=>{clearTimeout(t);no(e)};p.once('error',bad);c.on('open',()=>{clearTimeout(t);p.off('error',bad);wire(c);c.on('close',again);ok()})});
    const again=()=>setTimeout(()=>dial().catch(again),1500);await dial();return room}}
}
const getRoom=host=>directRoom(host).catch(()=>null);
function showQR(){const q=qrcode(0,'M');q.addData(LINK+'#'+code);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:4,scalable:true})}
/* two screens: the big one runs the sea, the phone only sends how it is being held */
let role='',lobby=null,link=null,code='',mate='',seen=0,seq=-1,lostAt=0,autoP=false,cmd0=null,stAt=0;const say2=t=>{$('tvmsg').textContent=t};
const num=v=>Number.isFinite(v)?cl(v,-1,1):0;
async function bigScreen(){ // sound and full screen first, while the tap still counts
audio();try{document.documentElement.requestFullscreen?.()?.catch?.(()=>{})}catch(e){}
  say2('Connecting');lobby=await getRoom(true);if(!lobby){say2('Could not load what links the two screens. Check the connection and try again.');return}
  const L='bcdfghjkmnpqrstvwxz23456789';code=[...Array(4)].map(()=>L[floor(random()*L.length)]).join('');
  try{link=await lobby.join('surf-'+code);await lobby.presence({screen:code});await link.presence({screen:1,ver:VER})}catch(e){say2('Could not open a link to your phone. Try again in a moment.');return}
  try{wl=await navigator.wakeLock?.request('screen')}catch(e){}
  role='screen';$('go').hidden=$('tv').hidden=true;$('pair').hidden=false;$('code').textContent=code.toUpperCase();if(window.qrcode)showQR();else loadJS('vendor/qrcode.js').then(showQR,()=>{});document.body.classList.add('tvmode')}
function readBoard(){ // on the big screen, once a frame
  if(!link)return;const ps=link.peers().filter(p=>!p.sameTab&&p.presence.board);const now=performance.now(),p=ps.find(p=>p.peer==mate&&now-seen<1500)||ps.sort((a,b)=>b.updatedAt-a.updatedAt)[0];
  if(p){const m=Array.isArray(p.presence.m)?p.presence.m:[];if(p.peer!=mate){mate=p.peer;cmd0=m[3];seq=-1}if(m[4]!==seq){seq=m[4];seen=now}
    const fresh=now-seen<500;const deg=(i,k)=>Number.isFinite(m[i])?cl(m[i],-k,k):0;if(!fresh)unsteer();else if(m.length>5)steerIn([deg(5,PI/2),deg(6,PI/2),deg(7,PI)],[deg(8,9),deg(9,9),deg(10,9)],min(.05+(now-seen)/1000,.11));else{inp.x=num(m[0])*SP().mir;inp.y=num(m[1]);inp.a=null;inp.h=0}inp.down=fresh&&m[2]?1:0;
    if(phase=='title'&&!lined)lineup();
    if(m[3]!==cmd0){cmd0=m[3];pause()}const sp=p.presence.spot;if(Array.isArray(sp)&&sp[1]!==spotCmd){spotCmd=sp[1];setSpot(sp[0])}const go=p.presence.go;if(Array.isArray(go)&&go[1]!==goCmd){goCmd=go[1];({menu,again,pass,start:go_})[go[0]]?.()}if(p.presence.ver!==VER&&now-seen<500)toast('Reload the phone')}
  else{unsteer();inp.down=0;if(phase=='title'&&!lined)$('pairmsg').textContent='Point your phone camera at the code'}
  const lost=now-seen>1800;if(phase!='title'){if(lost&&!paused){autoP=true;pause();$('pwhy').textContent='Lost touch with your phone. Wake it up to carry on.'}else if(!lost&&paused&&autoP){autoP=false;pause()}}
  if(now-stAt>180){stAt=now;link.presence({st:[phase,paused?1:0,+(S.flow||0).toFixed(2),ride?.warn?1:0,round(S.v*2.237),spotNext<0?spot:spotNext,S.pump?S.pump.id*10+nth*1000+(S.pump.k>0?1:0):0,S.done&&!trans?1:0,S.done?side(endLine):'',0,S.done?S.pts||0:0,S.beat?1:0,dare]}).catch(()=>{})}}

let holdT=0,goCmd=0,spotCmd=0,bSpot=0,bPump=-1,bLink=null,bFlat=0,bDown=0,bCmd=0,bSeq=0,bTx=0,bTy=0,bPid=null,bx0=0,by0=0,bPh='',joining=false,bTimer=0,wl=null;
async function board(){const r=await startTilt('board');if(r=='again'){say2('Tilt is allowed. Tap the button once more.');return}
  TL.on=r=='ok';role='board';$('title').hidden=true;$('ctl').hidden=false;$('chelp').textContent=TL.on?'Hold flat, point at the TV. Turn on rotation lock.':'Tilt is off, so slide your thumb instead. To allow it, reload and tap Allow when asked.';
  $('cs').textContent='Looking for the big screen';try{wl=await navigator.wakeLock?.request('screen')}catch(e){}
  lobby=await getRoom(false);if(!lobby){$('cs').textContent='Could not load what links the two screens. Check the connection and reload.';return}
  const look=()=>{if(bLink||joining)return;const s=lobby.peers().filter(p=>p.isMe&&!p.sameTab&&/^[a-z0-9]{4}$/.test(p.presence.screen||'')).sort((a,b)=>b.updatedAt-a.updatedAt)[0];if(s)joinCode(s.presence.screen)};
  lobby.onPeers(look,()=>{});setTimeout(()=>{if(!bLink&&role=='board'){$('cform').hidden=false;$('cs').textContent='Enter the code on the big screen'}},joinHash?9000:0);
  if(joinHash)joinCode(joinHash);if(!bTimer)bTimer=setInterval(send,40)}
async function joinCode(c){if(joining)return;joining=true;$('cs').textContent='Connecting';try{bLink=await lobby.join('surf-'+c);$('cform').hidden=true;bPh='';flatten()}catch(e){$('cs').textContent='That did not connect. Check the code and try again.'}joining=false}
// every reading leaves the moment the phone takes it
let txAt=0;function tx(now){if(!bLink||now-txAt<12)return;txAt=now;const q=v=>+v.toFixed(3),[x,y]=TL.on?tiltNow():[bTx,bTy],m=[q(x),q(y),bDown,bCmd,bSeq++];if(TL.on&&now-TL.at<400)m.push(...TL.a.map(q),...TL.v.map(q));bLink.presence({board:1,ver:VER,m}).catch(()=>{})}
function send(){if(role!='board')return;const [x,y]=TL.on?tiltNow():[bTx,bTy];boardArt(x,y);if(!bLink)return;if(performance.now()-txAt>35)tx(performance.now());
  const s=bLink.peers().find(p=>!p.sameTab&&p.presence.screen),st=s&&Array.isArray(s.presence.st)?s.presence.st:null;
  if(!s){$('cs').textContent='Waiting for the big screen';return}
  if(st&&s.presence.ver!==VER){$('cs').textContent='Reload the page on the TV';return}
  if(!st)return;const ph=String(st[0]),dn=st[7]==1,pz=st[1]==1,c=$('ctl');
  {const i=cl(round(+st[5]||0),0,4);if(i!=bSpot||!send.k){send.k=1;bSpot=i;marks()}}$('cspot').textContent=SPOTS[bSpot].n;
  if(st[6]!==bPump){if(bPump>=0&&st[6]){c.classList.remove('good');void c.offsetWidth;if(st[6]%10)c.classList.add('good');try{navigator.vibrate?.(st[6]%10?18:0)}catch(e){}}bPump=st[6]}
  c.dataset.ph=dn?'end':pz?'pause':ph;const on=(dn||pz)&&$('sheet').hidden;$('cend').hidden=!on;if(on){const rd=+st[10]||0;$('cendn').hidden=!dn||!rd;$('cendn').textContent=rd;$('cendt').textContent=dn?(st[11]?'New best. ':'')+String(st[8]||'').slice(0,60):'Paused'}
  if(ph!=bPh){bPh=ph;bFlat=0}
  $('cs').textContent=ph=='title'?(st[12]?String(st[12]).slice(0,40):'Hold to paddle out'):ph=='wait'?'Hold to paddle':'';$('cb').style.setProperty('--flow',ph=='drop'?num(st[2]):0);
  // hold the board to go: long enough that a stray touch does nothing
  if(ph=='title'&&bDown){holdT+=.04;if(holdT>=.45){holdT=-9;tell({go:['start',Date.now()]})}}else if(!bDown||ph!='title')holdT=0;$('cb').style.setProperty('--hold',holdT<0?1:min(1,holdT/.45))}
function boardArt(x,y){$('cw').style.transform=`translate(${(x*52).toFixed(1)}px,${(-y*120).toFixed(1)}px)`}
{const p=$('ctl');p.addEventListener('pointerdown',e=>{if(e.target.closest('button,form,#cend,#cpick')||bPid!=null)return;bPid=e.pointerId;bx0=e.clientX;by0=e.clientY;bDown=1;if(TL.on&&(bPh=='title'||bPh=='wait'&&ahead()&&(!bFlat||level()))){flatten();bFlat=1}tx(performance.now());p.setPointerCapture(bPid)});
 p.addEventListener('pointermove',e=>{if(e.pointerId!==bPid||TL.on)return;const f=v=>Math.sign(v)*cl((abs(v)-.07)/.93);bTx=f((e.clientX-bx0)/70);bTy=f((by0-e.clientY)/100)});
 for(const t of ['pointerup','pointercancel'])p.addEventListener(t,e=>{if(e.pointerId!==bPid)return;bPid=null;bDown=0;bTx=bTy=0;tx(performance.now())});p.addEventListener('contextmenu',e=>e.preventDefault())}
$('crec').onclick=()=>{flatten();$('crec').textContent='Centred';setTimeout(()=>$('crec').textContent='Re-centre',900)};$('cpause').onclick=()=>{bCmd++};$('cleave').onclick=()=>location.reload();
$('cform').onsubmit=e=>{e.preventDefault();const c=$('cin').value.trim().toLowerCase();if(/^[a-z0-9]{4}$/.test(c)&&lobby)joinCode(c);else $('cs').textContent='The code is four letters or numbers'};

let toastT='',toastE=0;const toast=t=>{toastT=t;toastE=performance.now()+3200};
const picks=(e,f)=>{e.innerHTML='';SPOTS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.dataset.spot=i;b.innerHTML='<b></b><span></span>';b.children[0].textContent=p.n;b.children[1].textContent=p.d;b.onclick=()=>f(i);e.append(b)})};
const tell=o=>bLink?.presence(o).catch(()=>{});
const sheet=o=>{$('sheet').hidden=!o};
picks($('spots'),setSpot);picks($('blist'),i=>{sheet(0);if(role=='board')tell({spot:[i,Date.now()]});else setSpot(i)});$('cspot').onclick=()=>sheet(1);$('bclose').onclick=()=>sheet(0);
for(const b of document.querySelectorAll('[data-do]'))b.onclick=()=>{const d=b.dataset.do;if(d=='spots')return sheet(1);if(role=='board')tell({go:[d,Date.now()]});else({menu,again,pass,start:go_})[d]?.()};$('ckeep').onclick=()=>{bCmd++};
$('ver').textContent='Version '+VER;
$('unpair').onclick=()=>location.reload();
// the wave goes on the biggest screen, the phone is always the board
const phone=!!joinHash||touchy&&min(screen.width,screen.height)<600;
if(phone){document.body.classList.add('phone');$('go').textContent='Use as the board';$('go').onclick=board;$('sub').textContent=joinHash?'The big screen is waiting for you.':'Best on a TV. Open this page there, then scan its code.'}
else{$('go').textContent='Connect a phone';$('go').onclick=bigScreen;$('sub').textContent='This screen is the ocean. Your phone is the board.'}
$('tv').onclick=()=>lineup();
function pilot(){if(role=='screen')return readBoard();if(TL.on){if(performance.now()-TL.at<400)steerIn(TL.a,TL.v,.03);else unsteer()}}
const tilting=()=>TL.on||role=='screen';
let last=0,ema=.016,msAvg=.016,frames=0;
let sheets=SPRAY.LAY,missed=0,period=1/60;function setSheets(n){sheets=n=cl(n,5,SPRAY.LAY);for(const k in ME){const g=ME[k].foam;if(!g)continue;const a=g.attributes.iL;for(let i=0;i<n;i++)a.array[i]=(n-i-.35)/n;a.needsUpdate=true;g.instanceCount=n}}
const beat=(()=>{const q=[];let per=1/60,err=0;return raw=>{if(!(raw>.002))return raw;if(raw>.095){q.length=0;err=0;missed=missed*.975+.025;return .05}q.push(raw);if(q.length>48)q.shift();if(q.length>5)per=[...q].sort((a,b)=>a-b)[floor(q.length*.3)];
  period=per;const n=max(1,round(raw/per));missed=missed*.975+(n>1?.025:0);const even=abs(raw-n*per)<per*.3?n*per:raw;err=cl(err+raw-even,-.02,.02);const fix=cl(err*.06,-per*.04,per*.04);err-=fix;return even+fix}})();
function tick(now){requestAnimationFrame(tick);if(role=='board')return;if(!awesome.freeze)pilot();const raw=min(.1,(now-last)/1000||0);last=now;
  // a screen shows pictures at an even beat. find the beat, then count how many went by, so a missed one is made up at once and the sea never lags and lurches
  const dt=beat(raw);if(!ready||paused){mix(0);return}if(awesome.freeze)return;advance(phase=='drop'?dt:dt*PACE);
  // picture size is settled on the title screen or while the view is dark, never in the middle of a wave
  frames++;msAvg=msAvg*.94+raw*.06;if(awesome.lock)return;
  if(phase=='drop'&&frames%20==0&&sheets>5&&(missed>.07||period>.021))setSheets(sheets-1);
  if((phase=='title'||fade>.97)&&frames>(phase=='title'?26:4)&&msAvg>.0215&&scale>.46){scale=max(.45,scale*cl(.0165/msAvg,.68,.92));frames=0;msAvg=.016;size();try{localStorage.setItem('awe-scale',scale.toFixed(2))}catch(e){}}}
function fades(dt){if(trans){trans+=dt;if(trans<.40)fade=max(fade,sm(0,.35,trans));else if(!fresh_){fresh_=1;fade=1;next()}if(trans>.48){fade=sm(1.25,.48,trans);if(trans>1.25){trans=0;fade=0}}}}
function advance(dt){
  if(CLIP.on){fades(dt);if(CLIP.on){awe=damp(awe,.55,.9,dt);CLIP.tick(dt);words();widget();return}}
  // time stretches inside the barrel
  {const mv=phase=='drop'&&!eyes&&cam.bOn&&cam.bz<1&&S.tube>.2;slow=damp(slow,mv?.42:phase=='drop'?lerp(1,.58,S.tube):1,mv?9:3,dt)}const run=dt*slow,n=Math.max(1,Math.ceil(run*110));for(let i=0;i<n;i++)step(run/n);
  const sk=slow*wk();for(const p of drops){p.t+=dt*sk;const h=dt*sk;p.v[1]-=7*h;p.v=p.v.map(v=>v*(1-1.1*h));p.p=add(p.p,p.v,h);if(p.sea){if(phase!='title')p.p[2]+=c0*h;p.p[0]-=(phase=='wait'?S.pv||0:vp)*h}else p.p[0]-=vp*.35*h}for(let i=drops.length;i--;)if(drops[i].t>drops[i].l)drops.splice(i,1);if(drops.length>1400)drops.splice(0,drops.length-1400);
  fades(dt);if(phase=='drop')CLIP.rec();
  if(phase=='under'&&!trans)fade=sm(.20,.02,abs(tPhase-TUMBLE));
  wetLens=damp(wetLens,0,phase=='wait'?1.2:1,dt);awe=damp(awe,phase=='drop'?min(1.25,(.30+.25*(S.flow||0)+.45*(S.fl||0))*(1-.75*S.tube)+.9*(S.burst||0)):phase=='over'?.8*sm(4.5,0,tPhase)+.2:phase=='wait'?.15+.3*sm(60,5,S.label-lab):.2,.9,dt);
  S.burst=damp(S.burst||0,0,.7,dt);expo=damp(expo,1+.22*S.tube-.10*(S.deepNow||0)+(phase=='drop'?.07*(S.fl||0)+.10*S.burst:0),1.6,dt);SEA.run(T);camera(dt);pose(dt);podStep(dt*wk());if(!awesome.nodraw)draw(dt*wk());else if((awesome.nf=(awesome.nf||0)+1)%4==0)foamStep(dt*4*wk());words();guide();pumps();widget();mix(dt)}
async function boot(){
  try{STAGE.init(cv)}catch(e){$('load').textContent='This needs a browser with WebGL 2.';return}
  try{const pause=()=>new Promise(r=>setTimeout(r,20));
    tex=noiseTex();await pause();TA=table(KA);await pause();TB=table(KB);await pause();TC=table(KC);await pause();buildMesh();
    skyRT=STAGE.target(...(STAGE.R.capabilities.maxTextureSize>=4096&&!(matchMedia('(pointer:coarse)').matches&&min(screen.width,screen.height)<600)?[4096,1024]:[2048,1024]),{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping});buildScene();
    SEA.init();LIFE.init();DOLPHIN.init();SEA.run(0);await loadSurfer();meshBody();await STAGE.warm();light(0);size();let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,120)});showSpot();startSet();makeSound();await pause();
    // draw one of everything now so nothing has to be prepared mid-wave
    phase='drop';camera(0);pose(0);for(let i=0;i<6;i++)wake.push({x:S.u+xc-i,l:S.label+i*.1,w:.1});drops.push({p:[0,1,0],v:[0,0,0],s:.1,a:.1,t:0,l:1,q:1});draw(0);phase='under';tPhase=1;draw(0);drops.length=0;for(const k in PW)PW[k]=k=='sit'?1:0;bd={};startSet();await pause();
    phase='title';ready=true;$('load').hidden=true;$('go').hidden=$('tv').hidden=false;requestAnimationFrame(tick)
  }catch(e){console.error(e);$('load').textContent='Your graphics chip could not start the water. Try another browser.'}}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;$('load').hidden=false;$('load').textContent='The graphics were interrupted. Reload to paddle back out.';$('title').hidden=false;$('title').classList.remove('gone');$('go').hidden=true});
/* ================= the clip =================
   The ride is kept as motion, not as pictures: where he was, how he leaned, what the wave was doing and every drop that flew.
   When it is over the best few seconds are played again, slowly, through a long lens from the beach side, looking up at his face. That can be saved as a video. */
const CLIP=(()=>{
const PRE=1.7,POST=1.35,LEAD=.9,KEEP=new Set(['pts','done','beat','rode','sum','old','rhLog','base','extra','moves','bestM','held','label','fanT','newSea']);
let ring=[],best=null,want=null,t0=0,on=0,saveT=0;
const snap=()=>{const s={};for(const k in S){const v=S[k];if(typeof v=='number')s[k]=v}return{s,g:[T,xc,lab,hol,form,amp,vp,curlOn],a:inp.a?[...inp.a]:null,d:[]}};
// called once a frame while riding
function rec(){for(const p of drops)if(!p.rk){p.rk=1;if(ring.length)ring[ring.length-1].d.push({...p,p:[...p.p],v:[...p.v],rk:1})}
 if(ring.length&&S.t-ring[ring.length-1].s.t<1/64)return;ring.push(snap());while(ring.length&&ring[0].s.t<S.t-(PRE+POST+LEAD+.8))ring.shift();
 if(S.t>1.2&&S.t<1.3&&!best&&!want)mark(1.5,4,'The drop','drop');if((S.load||0)>.75&&S.t>2)mark(S.t,10+8*S.load,'The turn','carve');
 if(want&&S.t>=want.t+POST)cut()}
function mark(t,v,name,kind){if(on)return;if(best&&v<=best.v||want&&v<=want.v)return;if(want&&S.t>want.t+.7)cut();want={t,v,name,kind}}
function cut(){const w=want;want=null;if(!w||best&&best.v>=w.v)return;const f=ring.filter(x=>x.s.t>=w.t-PRE-LEAD&&x.s.t<=w.t+POST);if(f.length<40)return;best={...w,f:f.map(x=>({...x}))}}
function close(){if(want)cut()}
function reset(){stop();ring=[];best=want=null}
/* ---- playing it ---- */
const R={i:0,x:0,cam:null,keep:null,fade:1,n:0};
const num=(a,b,k)=>a+(b-a)*k;
function put(x){const f=best.f,i=min(f.length-2,max(0,floor(x))),k=cl(x-i),A=f[i],B=f[i+1];for(const q in A.s)if(!KEEP.has(q))S[q]=q in B.s?num(A.s[q],B.s[q],k):A.s[q];[T,xc,lab,hol,form,amp,vp,curlOn]=A.g.map((v,j)=>num(v,B.g[j],k));inp.a=A.a&&B.a?A.a.map((v,j)=>num(v,B.a[j],k)):A.a;man=frame(S.u,S.r)}
const at=t=>{const f=best.f;let i=0;while(i<f.length-1&&f[i].s.t<t)i++;return i};
function move_(h){for(const p of drops){p.t+=h;p.v[1]-=7*h;p.v=p.v.map(v=>v*(1-1.1*h));p.p=add(p.p,p.v,h);if(p.sea){p.p[2]+=c0*h;p.p[0]-=vp*h}else p.p[0]-=vp*.35*h}for(let i=drops.length;i--;)if(drops[i].t>drops[i].l)drops.splice(i,1)}
function stepTo(x,dt,show){const a=floor(R.x);R.x=x;put(x);for(let i=a;i<floor(x);i++)for(const d of best.f[i].d)if(drops.length<1400)drops.push({...d,p:[...d.p],v:[...d.v]});move_(dt*PACE);
 const f=man,hx=cos(S.th),hy=sin(S.th);trail(S.u+xc-hx,lab+get(S.u,min(NP-2,S.r+hy/f.ds)).tau,dt);pose(dt);if(!show&&++R.n%3==0){SEA.run(T);foamStep(dt*3*PACE)}}
// stand where his face can be seen and no water is in the way
function place(){const f=best.f,k=at(best.t),H=Hw;let pick=null;put(k);const th=S.th,F=add(man.tx.map(v=>v*cos(th)),man.up,sin(th)),L=norm(th<-1.5?add(F.map(v=>v*.5),[-1,0,-.35],.8):add(F,[.35,0,-.25]));
 for(const a of [.3,.5,.75,1.0,1.3])for(const e of [0,1]){const d=[cos(a),0,-sin(a)];let ok=0,n=0;for(let t=best.t-PRE*.8;t<best.t+POST;t+=.32){put(at(t));secs.clear();const P=add(man.pos,man.n,1),D=dist(),q=add(P,d,D);q[1]=max(.9,P[1]*.55+.5)+e*1.1;n++;if(!wetAt(q[0],q[1],-q[2],.4))ok+=clear_(P,q)}
  const face=d[0]*L[0]+d[2]*L[2],sc=ok/n*2.6+face*1.1-e*.12-abs(a-.8)*.08;if(!pick||sc>pick.sc)pick={sc,a,e,clear:ok/n}}return pick}
const dist=()=>(W>H?5.6:7.2)+.62*Hw;
function look(dt){const P=add(man.pos,man.n,.75),c=R.cam,k=dt?1:0;c.P=k?c.P.map((v,i)=>damp(v,P[i],i==1?4:7,dt)):[...P];const a=c.a+(R.x/best.f.length-.5)*-.16,D=dist()*(1.06-.10*R.x/best.f.length),e=add(c.P,[cos(a),0,-sin(a)],D);e[1]=max(.9,c.P[1]*.55+.5)+c.e*1.1;
 secs.clear();let up=0;while(up<3&&wetAt(e[0],e[1]+up,-e[2],.35))up+=.15;c.up=k?damp(c.up,up,up>c.up?10:2,dt):up;e[1]+=c.up;cam.p=e;cam.l=add(c.P,[0,.02*Hw,0]);cam.f=(W>H?25:33)+S.tube*5;cam.roll=0;cam.cut=1}
function play(){if(!best||on)return 0;on=1;R.keep={phase,T,expo,slow,hol,form,amp,vp,xc,lab,curlOn,a:inp.a};DOLPHIN.reset();podL=[];R.cam={a:.8,e:0,P:[0,0,0],up:0};const ph=phase;phase='drop';const p=place();R.cam.a=p.a;R.cam.e=p.e;R.cam.clear=p.clear;phase=ph;rewind();return 1}
function rewind(){const ph=phase;phase='drop';drops.length=0;wake.length=0;wake.at={t:-1e9};bd.ar=null;WT.v=null;S.newSea=1;R.x=0;R.n=0;put(0);for(const k in PW)PW[k]=0;PW.stand=1;const n=at(best.t-PRE);for(let i=1;i<=n;i++)stepTo(i,max(.004,best.f[i].s.t-best.f[i-1].s.t),0);look(0);R.a=n;R.fade=1;R.hit=0;R.t=0;phase=ph}
function stop(){if(!on)return;on=0;const k=R.keep;T=max(T,k.T);expo=k.expo;slow=1;inp.a=k.a;drops.length=0;wake.length=0;wake.at={t:0};WT.v=null;if(VID.r)VID.end(1)}
// one frame of it. slow through the moment itself
function tick(dt){const ph=phase;phase='drop';const f=best.f,end=f.length-1.01,i=floor(R.x),tn=f[min(i,f.length-1)].s.t,rate=lerp(.85,.34,sm(.75,.15,abs(tn-best.t-.12))),step_=max(.004,f[min(i+1,f.length-1)].s.t-tn);R.t+=dt;
 const x=min(end,R.x+dt*rate/step_);slow=rate;stepTo(x,dt*rate,1);look(dt);SEA.run(T);const left=(f[f.length-1].s.t-tn)/rate;fade=max(sm(.45,0,R.t),sm(.35,0,left),trans?fade:0);expo=damp(expo,1+.1*S.tube,3,dt);wetLens=0;
 if(!R.hit&&tn>=best.t-.03){R.hit=1;if(best.kind!='drop'&&best.kind!='carve'){slash();boom(.5)}}
 const sb=S.burst;S.burst=0;mix(dt);S.burst=sb;if(!awesome.nodraw){draw(dt*rate*PACE);VID.frame()}phase=ph;if(x>=end){if(VID.r)VID.end();rewind()}}
/* ---- saving it ---- */
const VID={r:null,file:null,
 type(){return typeof MediaRecorder=='undefined'||!cv.captureStream?'':['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))||''},
 start(){const ty=VID.type();if(!ty||!on||VID.r)return 0;const land=W>H,c=VID.c=document.createElement('canvas');c.width=land?1280:720;c.height=land?720:1280;VID.x=c.getContext('2d');rewind();const st=c.captureStream(30);
  try{if(ac&&A.out){VID.au=ac.createMediaStreamDestination();A.out.connect(VID.au);for(const t of VID.au.stream.getAudioTracks())st.addTrack(t)}}catch(e){}
  const parts=[],r=VID.r=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:9e6});r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};r.onstop=()=>{if(VID.au){try{A.out.disconnect(VID.au)}catch(e){}VID.au=null}if(VID.drop)return;const b=ty.split(';')[0];VID.file=new File(parts,`${SP().n.normalize('NFD').replace(/[^\w ]/g,'')} wave.${b.includes('mp4')?'mp4':'webm'}`,{type:b});ui()};VID.drop=0;r.start(200);ui();return 1},
 frame(){if(!VID.r||VID.r.state!='recording')return;const x=VID.x,w=VID.c.width,h=VID.c.height,k=Math.max(w/cv.width,h/cv.height),a=cv.width*k,b=cv.height*k;x.save();if(SP().mir<0){x.translate(w,0);x.scale(-1,1)}x.drawImage(cv,(w-a)/2,(h-b)/2,a,b);x.restore();
  const z=Math.min(w,h);x.fillStyle='#fff';x.shadowColor='#001824';x.shadowBlur=z*.02;x.textBaseline='alphabetic';x.font=`600 ${z*.055}px Jost,sans-serif`;x.fillText(label(),z*.05,h-z*.095);x.font=`400 ${z*.034}px Jost,sans-serif`;x.fillText(`Inside the wave, ${SP().n}`,z*.05,h-z*.045);x.shadowBlur=0},
 end(drop){const r=VID.r;VID.drop=drop?1:0;VID.r=null;if(r&&r.state!='inactive')r.stop()},
 async give(){const f=VID.file;if(!f)return;if(navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f],title:'Inside the wave'});return}catch(e){if(e.name=='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast('Clip saved')}};
const label=()=>best?best.name.replace(/!$/,''):'';
function ui(){const b=$('clip'),l=$('clipn');if(!b)return;const show=on&&!!best;$('end').classList.toggle('replay',show);l.textContent=show?label():'';b.hidden=!show||!VID.type();b.disabled=!!VID.r;b.textContent=VID.r?'Filming…':VID.file?(navigator.canShare&&matchMedia('(pointer:coarse)').matches?'Share clip':'Download clip'):'Save clip'}
function tap(){if(VID.file)VID.give();else VID.start()}
return{rec,mark,close,reset,play,stop,tick,ui,tap,VID,R,get on(){return on},get best(){return best},clearFile(){VID.file=null}}})();
$('clip').onclick=()=>CLIP.tap();
const awesome=window.awe={CLIP,setSheets,get smooth(){return{sheets,missed,period}},get mir(){return SP().mir},get zoom(){return ZOOM},set zoom(v){ZOOM=v},get az(){return AZ},set az(v){AZ=v},get pace(){return PACE},set pace(v){PACE=v},set follow(v){FOLLOW=v},get wh(){return wheel()},get skill(){return skill},set skill(v){skill=v},WT,eye:0,TL,onTilt,flatten,tiltNow,get role(){return role},get inpNow(){return[inp.x,inp.y,inp.down]},get bd(){return bd},RIG,SEA,wet:p=>wetAt(p[0],p[1],-p[2],.01),camok(){const p=cam.p,f=frame(S.u,S.r),a=add(f.pos,f.n,1);secs.clear();return{wet:wetAt(p[0],p[1],-p[2],.02),hid:clear_(a,p)<.99,d:hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])}},poseOf,steer,probe(){const q=new Uint16Array(W*H*4);STAGE.R.readRenderTargetPixels(RT.main,0,0,W,H,q);const f=Float32Array.from(q,THREE.DataUtils.fromHalfFloat);let bad=0,dark=0,x0=W,x1=0,y0=H,y1=0;for(let i=0;i<f.length;i+=4){const s=f[i]+f[i+1]+f[i+2],b=!isFinite(s)||s<-.01||s>3e4,k=s<.012;if(b)bad++;if(k)dark++;if(b||k){const x=(i/4)%W,y=(i/4/W)|0;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}}return{bad,dark,box:bad+dark?[x0,y0,x1,y1]:0,W,H}},drops,next,wipe,wake,big:v=>big=v,set ahead(v){AHEAD=v},set mode(v){STEER=v},get mode(){return STEER},SPOTS,setSpot,again,menu,pass,lineup,start:go_,get lined(){return lined},get done(){return S.done},dolph:v=>{awesomeDolph=v;wv.dolph=v},get spot(){return spot},steerIn,get wv(){return wv},get ride(){return ride},freeze:0,lock:0,S,inp,cam,step,advance,begin,setDay,DAYS,get,startSet,catchIt,get st(){return{phase,tPhase,hol,vp,Hw,amp,lab,xc,T,fade}},set:(o)=>{if('hol'in o)hol=o.hol;if('Hw'in o)Hw=o.Hw;if('phase'in o)phase=o.phase;if('eyes'in o)eyes=o.eyes;if('tPhase'in o)tPhase=o.tPhase}};
boot();
}
