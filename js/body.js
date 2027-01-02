/* ================= the surfer =================
   A skinned body on a 21 bone skeleton. While surfing, the feet are fixed to the board and the legs,
   spine and arms are solved to reach. In a wipeout the same skeleton goes limp and the water moves it. */
const makeRig=()=>{
const N=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 A=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],M3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
// a frame is three axes: x to the body's left (or the hinge of a joint), y along the bone, z out of the front
const fr=(y,xh)=>{y=N(y);const z=N(X(xh,y));return[X(y,z),y,z]},frZ=(y,zh)=>{y=N(y);const x=N(X(y,zh));return[x,y,X(x,y)]};
const put=(F,v)=>[F[0][0]*v[0]+F[1][0]*v[1]+F[2][0]*v[2],F[0][1]*v[0]+F[1][1]*v[1]+F[2][1]*v[2],F[0][2]*v[0]+F[1][2]*v[1]+F[2][2]*v[2]],loc=(F,v)=>[D(F[0],v),D(F[1],v),D(F[2],v)];
const j=BODY.j,sub=(a,b)=>A(j[a],j[b],-1),NB=BODY.bones.length,bi=Object.fromEntries(BODY.bones.map((b,i)=>[b,i])),LX=[1,0,0];
const rest={hips:[j.hip,fr([0,.97,-.22],LX)],belly:[j.belly,fr([0,1,0],LX)],chest:[j.chest,fr([0,.99,.12],LX)],neck:[j.neck,fr([0,.94,.35],LX)],head:[j.head,fr([0,1,-.04],LX)]};
for(const s of 'LR'){const h=N(X(sub('el'+s,'sh'+s),sub('wr'+s,'el'+s)));
 rest['clav'+s]=[j['cl'+s],frZ(sub('sh'+s,'cl'+s),[0,0,1])];rest['uarm'+s]=[j['sh'+s],fr(sub('el'+s,'sh'+s),h)];rest['farm'+s]=[j['el'+s],fr(sub('wr'+s,'el'+s),h)];rest['hand'+s]=[j['wr'+s],fr(sub('ft'+s,'wr'+s),h)];
 rest['thigh'+s]=[j['th'+s],fr(sub('kn'+s,'th'+s),LX)];rest['shin'+s]=[j['kn'+s],fr(sub('an'+s,'kn'+s),LX)];rest['foot'+s]=[j['an'+s],fr(sub('ba'+s,'an'+s),LX)];rest['toe'+s]=[j['ba'+s],fr([0,-.12,1],LX)]}
const off=(b,p)=>loc(rest[b][1],A(p,rest[b][0],-1)); // a rest point seen from a bone
const R={belly:off('hips',j.belly),chest:off('belly',j.chest),neck:off('chest',j.neck),head:off('neck',j.head)};for(const s of 'LR'){R['cl'+s]=off('chest',j['cl'+s]);R['sh'+s]=off('clav'+s,j['sh'+s]);R['th'+s]=off('hips',j['th'+s]);R['shc'+s]=off('chest',j['sh'+s])}
const U1=L(j.shL,j.elL),U2=L(j.elL,j.wrL),T1=L(j.thL,j.knL),T2=L(j.knL,j.anL),TL_=T1+T2;
// helpers that turn half as far as the joint they sit on, so hips, knees, shoulders and elbows bend round instead of pinching
const HALF=[];for(const s of 'LR')HALF.push(['hips','thigh'+s,j['th'+s]],['thigh'+s,'shin'+s,j['kn'+s]],['clav'+s,'uarm'+s,j['sh'+s]],['uarm'+s,'farm'+s,j['el'+s]]);
const mats=new Float32Array((NB+1+HALF.length)*16);
const c1=k=>[mats[k+4],mats[k+5],mats[k+6]];
function halves(){HALF.forEach(([a,b,o],i)=>{const p=bi[a]*16,q=bi[b]*16,k=(NB+1+i)*16,c=n=>[mats[p+n]+mats[q+n],mats[p+n+1]+mats[q+n+1],mats[p+n+2]+mats[q+n+2]];
 const y=N(c(4)),z=N(X(c(0),y)),x=X(y,z),w=[0,1,2].map(n=>mats[q+n]*o[0]+mats[q+4+n]*o[1]+mats[q+8+n]*o[2]+mats[q+12+n]);
 if(i%4==1||i%4==3){const f=1+.19*Math.min(1.1,1-D(c1(p),c1(q)));for(let n=0;n<3;n++){x[n]*=f;z[n]*=f}} // knees and elbows fill out as they fold
 mats.set([...x,0,...y,0,...z,0,...w.map((v,n)=>v-x[n]*o[0]-y[n]*o[1]-z[n]*o[2]),1],k)})}
function bone(b,F,p){const [o,Q]=rest[b],k=bi[b]*16;for(let c=0;c<3;c++){const e=[Q[0][c],Q[1][c],Q[2][c]],v=put(F,e);mats[k+c*4]=v[0];mats[k+c*4+1]=v[1];mats[k+c*4+2]=v[2];mats[k+c*4+3]=0}
 const t=put(F,loc(Q,o));mats[k+12]=p[0]-t[0];mats[k+13]=p[1]-t[1];mats[k+14]=p[2]-t[2];mats[k+15]=1}
function board(C,F,n,r){const k=NB*16;mats.set([...F,0,...n,0,...r,0,...C,1],k)}
// where the middle joint goes when the ends are fixed and it should point toward the pole
function mid(a,b,l1,l2,pole){let d=A(b,a,-1),l=Math.hypot(...d);const m=(l1+l2)*.996;if(l>m){d=d.map(v=>v*m/l);l=m}const lo=Math.abs(l1-l2)+.06;if(l<lo){d=d.map(v=>v*lo/(l||1));l=lo}
 const y=N(d),c=(l1*l1+l*l-l2*l2)/(2*l),h=Math.sqrt(Math.max(l1*l1-c*c,0));let p=A(pole,a,-1);p=A(p,y,-D(p,y));p=N(p);return[A(A(a,y,c),p,h),A(a,d),p]}
let P={};
function limbs(q){ // q: joints, all in the room
 for(const s of 'LR'){const sh=q['sh'+s],el=q['el'+s],wr=q['wr'+s];let h=X(A(el,sh,-1),A(wr,el,-1));if(Math.hypot(...h)<1e-3)h=X(A(el,sh,-1),q.front);
  bone('uarm'+s,fr(A(el,sh,-1),h),sh);bone('farm'+s,fr(A(wr,el,-1),h),el);bone('hand'+s,fr(q['hd'+s]||A(wr,el,-1),h),wr);
  const th=q['th'+s],kn=q['kn'+s],an=q['an'+s];let g=X(A(kn,th,-1),A(an,kn,-1));if(Math.hypot(...g)<4e-3)g=q.left;
  bone('thigh'+s,fr(A(kn,th,-1),g),th);bone('shin'+s,fr(A(an,kn,-1),g),kn);const fd=q['fd'+s],fu=q['fu'+s],x=X(fu,fd),F=fr(A(fd,fu,-.26),x);bone('foot'+s,F,an);bone('toe'+s,fr(A(fd,fu,-.1),x),A(an,put(F,off('foot'+s,j['ba'+s]))))}
 halves();P=q}
// t: hip, up, left, chestUp, chestLeft, look, headUp, hands [target,pole], feet [ankle, toes, sole up, knee pole]
let nk_=null;function stand(t){let hip=t.hip;const Fh=fr(t.up,t.left),Fc=fr(t.chestUp,t.chestLeft),Fb=fr(M3(Fh[1],Fc[1],.5),M3(Fh[0],Fc[0],.5));
 for(let n=0;n<3;n++)for(const s of 'LR'){const a=t.feet[s][0],th=A(hip,put(Fh,R['th'+s])),d=L(th,a),m=TL_*.985;if(d>m)hip=A(hip,A(a,th,-1),(d-m)/d)}
 const q={hip,left:Fh[0],front:Fc[2]};bone('hips',Fh,hip);const be=A(hip,put(Fh,R.belly));bone('belly',Fb,be);const ch=A(be,put(Fb,R.chest));bone('chest',Fc,ch);const nk=A(ch,put(Fc,R.neck));
 // a neck turns about 50 degrees in comfort and never snaps round: the eyes and shoulders do the rest
 if(t.neck>.01){const w=t.neck,lk=N(t.look),T2=2*Math.PI;let y=Math.atan2(D(lk,Fc[0]),D(lk,Fc[2])),p=Math.asin(Math.max(-1,Math.min(1,D(lk,Fc[1]))));if(nk_&&t.dt){while(y-nk_.y>Math.PI)y-=T2;while(y-nk_.y<-Math.PI)y+=T2}y=Math.max(-2.4,Math.min(2.4,y));
  const ys=.92*Math.tanh(y/1.05),ps=p>0?.82*Math.tanh(p/.88):.42*Math.tanh(p/.45);if(!nk_||!t.dt)nk_={y,a:ys,b:ps,va:0,vb:0};else{nk_.y=y;const h=Math.min(t.dt,.05);for(const [v,u,g] of [['a','va',ys],['b','vb',ps]]){nk_[u]+=((g-nk_[v])*90-nk_[u]*19)*h;nk_[v]+=nk_[u]*h}}
  const c=Math.cos(nk_.b),l=put(Fc,[Math.sin(nk_.a)*c,Math.sin(nk_.b),Math.cos(nk_.a)*c]);let hu=N(t.headUp);const g=Math.acos(Math.max(-1,Math.min(1,D(hu,Fc[1])))),m=.30;if(g>m)hu=N(M3(Fc[1],hu,m/g));t.look=N(M3(t.look,l,w));t.headUp=N(M3(t.headUp,hu,w))}else nk_=null;
 const hz=N(A(t.look,t.headUp,-D(t.look,t.headUp))),Fd=fr(t.headUp,X(t.headUp,hz)),Fn=fr(M3(Fc[1],Fd[1],.6),M3(Fc[0],Fd[0],.55)),he=A(nk,put(Fn,R.head));bone('neck',Fn,nk);bone('head',Fd,he);q.ch=ch;q.nk=nk;q.he=he;q.hu=Fd[1];
 for(const s of 'LR'){const cl=A(ch,put(Fc,R['cl'+s])),s0=A(ch,put(Fc,R['shc'+s])),tg=t.hands[s][0](s0),lift=Math.max(-.12,Math.min(.45,D(N(A(tg,s0,-1)),Fc[1])*.4)),Fk=frZ(A(A(s0,cl,-1),Fc[1],lift*.19),Fc[2]);bone('clav'+s,Fk,cl);const sh=A(cl,put(Fk,R['sh'+s])),[el,wr]=mid(sh,tg,U1,U2,t.hands[s][1](sh));
  q['sh'+s]=sh;q['el'+s]=el;q['wr'+s]=wr;q['hd'+s]=t.hands[s][2]||null;
  const th=A(hip,put(Fh,R['th'+s])),f=t.feet[s],[kn,an]=mid(th,f[0],T1,T2,f[3](th));q['th'+s]=th;q['kn'+s]=kn;q['an'+s]=an;q['fd'+s]=f[1];q['fu'+s]=f[2]}
 limbs(q)}
/* ---- limp ---- */
const RP=['nk','he','shL','shR','elL','elR','wrL','wrR','thL','thR','knL','knR','anL','anR'],BP=['bn','bt','br'];let rag=null;
const REST=[['nk','he'],['shL','shR'],['thL','thR'],['shL','thL'],['shR','thR'],['shL','thR'],['shR','thL'],['nk','shL'],['nk','shR'],['nk','thL'],['nk','thR'],['shL','elL'],['shR','elR'],['elL','wrL'],['elR','wrR'],['thL','knL'],['thR','knR'],['knL','anL'],['knR','anR']];
function fall(b,vel,spin,dt){ // take the pose as it is and let go
 rag={p:{},o:{},c:[],b,t:0};for(const k of RP)rag.p[k]=[...P[k]];const c=rag.p.nk,hc=M3(rag.p.thL,rag.p.thR,.5),m=M3(c,hc,.5);
 for(const [a,e] of REST)rag.c.push([a,e,L(rag.p[a],rag.p[e]),1,1]);
 // joints that stop short of folding flat, and a neck that only bends so far
 for(const [a,e,k] of [['shL','wrL',.42],['shR','wrR',.42],['thL','anL',.45],['thR','anR',.45]]){const l=(a[0]=='s'?U1+U2:T1+T2);rag.c.push([a,e,l*k,l,0])}
 for(const s of 'LR')rag.c.push(['he','sh'+s,.17,.27,0]);rag.c.push(['knL','knR',.13,.95,0],['anL','anR',.12,1.5,0],['elL','thL',.16,9,0],['elR','thR',.16,9,0],['he','thL',.42,9,0],['he','thR',.42,9,0]);
 rag.p.bn=A(b.C,b.F,.9);rag.p.bt=A(b.C,b.F,-.9);rag.p.br=A(b.C,b.R,.3);rag.c.push(['bn','bt',1.8,1.8,1],['bn','br',L(rag.p.bn,rag.p.br),0,1],['bt','br',L(rag.p.bt,rag.p.br),0,1],['bt','anR',0,2.1,0]);
 for(const k in rag.p){const w=X(spin,A(rag.p[k],m,-1)),v=A(vel,w,k[0]=='b'?.3:1);rag.o[k]=A(rag.p[k],v,-dt)}rag.dt=dt;rag.F=fr(A(c,hc,-1),A(rag.p.thL,rag.p.thR,-1));rag.n=b.N}
function tumble(dt,force){const g=rag,r=dt/g.dt;g.dt=dt;g.t+=dt;for(const k in g.p){const p=g.p[k],o=g.o[k],v=[0,1,2].map(i=>(p[i]-o[i])*r/dt),a=force(p,v,k);g.o[k]=p;g.p[k]=[0,1,2].map(i=>p[i]+Math.max(-16,Math.min(16,v[i]+a[i]*dt))*dt)}
 for(let n=0;n<8;n++)for(const [a,b,lo,hi,eq] of g.c){const p=g.p[a],q=g.p[b],d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1e-6,t=eq?lo:l<lo?lo:l>hi?hi:l;if(t==l)continue;const wa=a[0]=='a'&&b[0]=='b'||b=='anR'&&a=='bt'?.5:.5,k=(l-t)/l*wa;for(let i=0;i<3;i++){p[i]+=d[i]*k;q[i]-=d[i]*k}}}
function limp(){const g=rag,p=g.p,hc=M3(p.thL,p.thR,.5),up=A(p.nk,hc,-1),Fh=fr(up,A(p.thL,p.thR,-1)),Fc=fr(up,A(p.shL,p.shR,-1)),Fb=fr(up,M3(Fh[0],Fc[0],.5));
 const hip=hc,be=A(hip,put(Fh,R.belly)),ch=A(be,put(Fb,R.chest));bone('hips',Fh,hip);bone('belly',Fb,be);bone('chest',Fc,ch);const nk=A(ch,put(Fc,R.neck)),hu=N(A(p.he,p.nk,-1)),Fd=fr(M3(hu,Fc[1],.35),Fc[0]);bone('neck',fr(M3(hu,Fc[1],.5),Fc[0]),nk);bone('head',Fd,A(nk,put(fr(M3(hu,Fc[1],.5),Fc[0]),R.head)));
 const q={hip,left:Fh[0],front:Fc[2],ch,nk,he:p.he,hu};for(const s of 'LR'){const cl=A(ch,put(Fc,R['cl'+s]));bone('clav'+s,frZ(A(p['sh'+s],cl,-1),Fc[2]),cl);
  const sh=p['sh'+s],wrT=p['wr'+s],[el,wr]=mid(sh,wrT,U1,U2,A(p['el'+s],Fc[2],-.02)),th=A(hip,put(Fh,R['th'+s])),[kn,an]=mid(th,p['an'+s],T1,T2,A(p['kn'+s],Fh[2],.05));Object.assign(q,{['sh'+s]:sh,['el'+s]:el,['wr'+s]:wr,['th'+s]:th,['kn'+s]:kn,['an'+s]:an});
  const sd=N(A(an,kn,-1)),z=N(A(Fh[2],sd,-D(Fh[2],sd)));q['fd'+s]=N(A(sd,z,.9));q['fu'+s]=N(A(z,sd,-.9))}
 limbs(q);const F=N(A(p.bn,p.bt,-1)),r=A(p.br,M3(p.bn,p.bt,.5),-1),rr=N(A(r,F,-D(r,F)));board(M3(p.bn,p.bt,.5),F,X(rr,F),rr);return hip}
/* ---- mesh: body from the file, board made here ---- */
function mesh(){const n=BODY.n,T3=BODY.t*3,B=BODY.bin,dv=new DataView(B),S=19,v=new Float32Array(n*S),o0=n*6,oi=o0+n*4,o1=oi+T3*2,o2=o1+n*3,o3=o2+n*4,o4=o3+n*4,b=new Uint8Array(B);
 // each vertex: place, normal, 4 bones, 4 weights, [material, sway], where it is on its picture
 for(let i=0;i<n;i++){const o=i*S,m=b[o4+i];for(let k=0;k<3;k++){v[o+k]=dv.getUint16(i*6+k*2,true)/65535*BODY.sc+BODY.mn[k];v[o+3+k]=dv.getInt8(o1+i*3+k)/127}for(let k=0;k<2;k++)v[o+16+k]=dv.getUint16(o0+i*4+k*2,true)/65535;for(let k=0;k<4;k++){v[o+6+k]=b[o2+i*4+k];v[o+10+k]=b[o3+i*4+k]/255}
  for(let h=0;h<HALF.length;h++){const pa=bi[HALF[h][0]],pb=bi[HALF[h][1]];let x=-1,y=-1,z=-1;for(let k=0;k<4;k++){const w=v[o+10+k],q=v[o+6+k];if(!w)z=k;else if(q==pa)x=k;else if(q==pb)y=k}
   if(x>=0&&y>=0){const w=Math.min(v[o+10+x],v[o+10+y]);v[o+10+x]-=w;v[o+10+y]-=w;if(z<0)z=v[o+10+x]?y:x;v[o+6+z]=NB+1+h;v[o+10+z]=2*w}}
  v[o+14]=m;if(m==5)v[o+15]=.30*v[o+17]}
 const idx=[];for(let i=0;i<BODY.t*3;i++)idx.push(dv.getUint16(oi+i*2,true));
 // the board: outline, rocker, foiled thickness, soft rails, three fins. 
 const [bw,be,bn]=[1,.62,.18],sx=x=>x,base=n;
 const wd=x=>.262*bw*Math.pow(Math.max(1-Math.pow(Math.abs(x+.06)/1.06,2.5),0),be)*(x>0?1-bn*x*x:1),NS=48,NR=18,pts=[],ids=[];const add=(p,q,m,e_,x0)=>{pts.push([sx(p[0]),p[1],p[2],...q,NB,0,0,0,1,0,0,0,m,e_,x0,p[1],p[2]/bw]);return base+pts.length-1};
 const pt=(a,c)=>{const x=-Math.cos(a/NS*Math.PI)*.999,w=Math.max(wd(x),.004)*(x<-.9?Math.max(.55,1-(-.9-x)*4):1),th=.031*(1-.72*Math.pow(Math.abs(x),2.6)),an=c/NR*2*Math.PI,ca=Math.cos(an),sa=Math.sin(an),z=Math.sign(ca)*Math.pow(Math.abs(ca),.62)*w,y=Math.sign(sa)*Math.pow(Math.abs(sa),.75)*th*(sa>0?1.05:.8);return[x*.95,y+.075*x*x*(x>0?1.5:.55),z,Math.abs(ca)]};
 const first=base;for(let a=0;a<=NS;a++)for(let c=0;c<NR;c++){const p=pt(a,c),pa=pt(Math.min(NS,a+.4),c),pb=pt(Math.max(0,a-.4),c),pc=pt(a,c+.4),pd=pt(a,c-.4);let q=X(A(pc,pd,-1),A(pa,pb,-1));const m=[p[0],.075*(p[0]/.95)**2*(p[0]>0?1.5:.55),0];q=N(q);if(D(q,A(p,m,-1))<0)q=q.map(v=>-v);add(p,q,7,p[3],p[0])}
 for(let a=0;a<NS;a++)for(let c=0;c<NR;c++){const i=first+a*NR+c,k=first+a*NR+(c+1)%NR;ids.push(i,k,i+NR,k,k+NR,i+NR)}
 for(const [x,z,h,cant] of [[-.83,0,.115,0],[-.62,.13,.11,.12],[-.62,-.13,.11,-.12]])for(const sd of [-1,1]){const y=.075*(x/.95)**2*.55-.018,nn=N([0,-cant*sd*0,sd]),a=add([x+.06,y,z],nn,8,0,x),b2=add([x-.06,y,z],nn,8,0,x),c2=add([x-.10,y-h,z+cant*h],nn,8,0,x),d=add([x-.05,y-h*.8,z+cant*h*.8],nn,8,0,x);ids.push(a,b2,c2,a,c2,d)}
 const out=new Float32Array((base+pts.length)*S);out.set(v);pts.forEach((p,i)=>out.set(p,(base+i)*S));return{v:out,i:new Uint16Array([...idx,...ids]),S}}
return{AL:U1+U2,LL:TL_,mats,NB,stand,board,fall,tumble,limp,mesh,get P(){return P},get rag(){return rag},drop(){rag=null},A,N,X,D,M3}};

const SKINV=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aJ;layout(location=3)in vec4 aW;layout(location=4)in vec2 aM;layout(location=5)in vec3 aQ;
uniform mat4 uVP;uniform mat4 uB[30];uniform vec3 uSw;out vec3 P,Nn,B;out vec2 M;
void main(){mat4 m=uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w;vec4 p=m*vec4(aP,1.);if(aM.x>4.5&&aM.x<5.5)p.xyz+=uSw*aM.y*aM.y;P=p.xyz;Nn=mat3(m)*aN;B=aQ;M=aM;gl_Position=uVP*vec4(p.xyz,1.);}`;
const VBODY=HEAD+SKINV;
// depth only, for the sun's shadow and for how much sky each part can see
const FSHD=HEAD+`in vec3 B;in vec2 M;in vec3 P,Nn;uniform sampler2D uHair;void main(){if(M.x>4.5&&M.x<5.5&&texture(uHair,B.xy).a<.5)discard;if(M.x>2.5&&M.x<3.5||M.x>5.5&&M.x<6.5)discard;}`;
const SHFN=`uniform highp sampler2DShadow uSh,uUp;uniform mat4 uSM,uUM;
float shTap(highp sampler2DShadow s,vec3 q){return texture(s,q);}
float sunSh(vec3 p,vec3 n,float rad,float ang){vec3 q=(uSM*vec4(p+n*.012,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.497))))return 1.;float s=0.,c=cos(ang),d=sin(ang);for(int i=0;i<12;i++){float a=float(i)*2.39996,l=sqrt((float(i)+.5)/12.)*rad;vec2 o=vec2(cos(a),sin(a))*l;s+=texture(uSh,vec3(q.xy+mat2(c,d,-d,c)*o,q.z-.0015));}return s/12.;}
float skySee(vec3 p,vec3 n,float ang){float s=0.,c=cos(ang),d=sin(ang);for(int i=0;i<16;i++){float a=float(i)*2.39996,f=(float(i)+.5)/16.,l=sqrt(f);vec3 w=p+n*(.02+.10*l);vec3 q=(uUM*vec4(w,1.)).xyz*.5+.5;vec2 o=mat2(c,d,-d,c)*vec2(cos(a),sin(a))*l*.085;if(any(greaterThan(abs(q-.5),vec3(.49))))return 1.;s+=texture(uUp,vec3(q.xy+o,q.z-.006-.012*l));}return s/16.;}
`;
const FBODY=HEAD+SKYFN+SHFN+`in vec3 P,Nn,B;in vec2 M;out vec4 o;uniform vec3 uEye,uLit,uAmb,uBnc,uC,uF,uNn,uRr,uWp,uWn;uniform sampler2D uTex,uSuit,uSuitN,uSkin,uHair;uniform float uT,uWet,uBelow;uniform vec3 uO[5];
float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
// a bump from a picture, laid on the surface without stored tangents
vec3 bump(vec3 n,vec2 uv,vec2 t){vec3 a=dFdx(P),b=dFdy(P);vec2 c=dFdx(uv),d=dFdy(uv);vec3 q=cross(b,n),r=cross(n,a),T=q*c.x+r*d.x,Bt=q*c.y+r*d.y;float m=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-20));return normalize(n+T*m*t.x+Bt*m*t.y);}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float vis(float nv,float nl,float a){float k=a*.5;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
vec3 bnc(){return mix(uBnc,vec3(dot(uBnc,vec3(.34))),.5);}
vec3 env(vec3 r,float ro){vec3 u=sky(vec3(r.x,abs(r.y)+.002,r.z),1.5+ro*6.);return mix(bnc()*.8,u,smoothstep(-.25-ro*.4,.12+ro*.3,r.y));}
void main(){vec3 V=normalize(uEye-P),n=normalize(Nn),al;float id=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
 if(!gl_FrontFacing&&(M.x>7.5||M.x>4.5&&M.x<6.5))n=-n;vec3 ng=n;float ro=.5,f0=.04,sss=0.,coat=0.,alpha=1.,cav=1.,trans=0.;
 float wl=dot(P-uWp,uWn); // height above the water he sits in
 if(uBelow>.5&&wl>.01)discard;
 if(M.x>7.5){al=mix(uO[4],vec3(.05,.17,.24),.35);ro=.25;}
 else if(M.x>6.5){float x=B.x,z=B.z;al=mix(uO[1],uO[2],ln(z,max(.0035,fwidth(z)*1.1)));al=mix(al,uO[3],smoothstep(.86,.90,M.y));
  float top=step(0.,dot(n,uNn));vec2 q=vec2(x,z);float wax=texture(uTex,q*2.1).b,w2=texture(uTex,q*7.).b;float wm=top*smoothstep(.80,.35,abs(x+.05))*smoothstep(.27,.19,abs(z));
  al=mix(al,al*.90+.03,wm*smoothstep(.35,.7,wax));ro=mix(.16,.62,wm*smoothstep(.25,.75,wax*.6+w2*.5));coat=.5;
  // the grip at the tail
  float pad=top*smoothstep(-.535,-.54,x)*smoothstep(-.875,-.87,x)*smoothstep(.155+.06*(x+.875),.150+.06*(x+.875),abs(z));if(pad>.01){float gv=.5+.5*cos(x*420.)*cos(z*420.);al=mix(al,vec3(.018,.02,.024)*(.6+.6*gv),pad);ro=mix(ro,.8,pad);coat*=1.-pad;cav=mix(1.,.6+.4*gv,pad);}
 }
 else if(M.x>5.5){vec4 c=texture(uHair,B.xy);alpha=c.a;al=vec3(.012,.009,.008);ro=.6;}
 else if(M.x>4.5){vec4 c=texture(uHair,B.xy);alpha=clamp((c.a-.45)/max(fwidth(c.a),.06)+.5,0.,1.);float g=dot(c.rgb,vec3(.33));al=vec3(.021,.017,.016)*(.30+8.*g);n=normalize(n+(g-.07)*2.4*normalize(cross(n,vec3(.3,1.,.1))));ro=.40;f0=.046;trans=.30;cav=smoothstep(.02,.11,g)*.65+.35;}
 else if(M.x>2.5){vec4 c=texture(uHair,B.xy);if(c.a<.5)discard;al=lin(c.rgb)*.62;ro=.22;coat=.25;cav=.55;}
 else if(M.x>.5){al=lin(texture(uSkin,B.xy).rgb)*vec3(.86,.84,.84);sss=1.;ro=.44;f0=.028;coat=.35*uWet;
   float pr=texture(uTex,B.xy*9.).a;n=bump(n,B.xy*9.,(texture(uTex,B.xy*9.).xy-.5)*.10);ro+=(pr-.5)*.16;}
 else{vec3 t=texture(uSuitN,B.xy).xyz;al=lin(texture(uSuit,B.xy).rgb);n=bump(n,B.xy,vec2(t.x*2.-1.,-(t.y*2.-1.))*1.15);ro=t.z;ro+=.06;coat=uWet*.24;f0=.035;}
 if(alpha<.02)discard;
 if(dot(n,V)<.03)n=normalize(n+V*(.03-dot(n,V)));
 // everything near the waterline is darker and glossier
 float soak=smoothstep(.16,.0,wl)*step(-5.,wl)*step(uWp.y,500.);al*=1.-.25*soak*step(M.x,4.5);coat=max(coat,soak);
 float ns=dot(n,uSun),nl=clamp(ns,0.,1.),nv=clamp(dot(n,V),.03,1.),sh=sunSh(P,ng,.0035+.004*sss,id),see=skySee(P,ng,id);
 float up=.5+.5*n.y,ao=mix(.30,1.,see)*cav;if(M.x>6.5)ao=mix(.22,1.,see);
 vec3 hv=normalize(V+uSun);float nh=max(dot(n,hv),0.),vh=max(dot(V,hv),0.),a=ro*ro;
 vec3 sun=uLit*sh;
 // diffuse, with light bleeding under skin
 vec3 df=vec3(nl);if(sss>0.){vec3 w=vec3(.34,.14,.08);df=clamp((ns+w)/((1.+w)*(1.+w)),0.,1.);sun=uLit*mix(vec3(sh),pow(vec3(sh),vec3(.55,.9,1.)),1.);}
 vec3 c=al*(sun*df+mix(mix(bnc(),vec3(dot(bnc(),vec3(.34))),sss*.6)*.85,uAmb,smoothstep(.0,.9,up))*ao*(sss>0.?vec3(1.08,.98,.95):vec3(1.)));
 float F=f0+(1.-f0)*pow(1.-vh,5.);c+=sun*nl*min(ggx(nh,a)*vis(nv,nl,a)*F,6.);
 vec3 R=reflect(-V,n);float Fe=f0+(max(1.-ro,f0)-f0)*pow(1.-nv,5.);c+=env(R,ro)*Fe*ao;
 if(coat>0.){vec3 nc=normalize(mix(n,ng,.45));float nhc=max(dot(nc,hv),0.),nvc=clamp(dot(nc,V),.03,1.),nlc=clamp(dot(nc,uSun),0.,1.),ac=.060;float Fc=.03+.97*pow(1.-nvc,5.);c=c*(1.-Fc*coat*.6)+coat*(env(reflect(-V,nc),.22)*Fc*.55*ao+sun*nlc*min(ggx(nhc,ac)*vis(nvc,nlc,ac)*(.03+.97*pow(1.-vh,5.)),5.)*.6);}
 // low sun through hair and round the edges of ears and fingers
 float bk=pow(clamp(dot(-V,uSun),0.,1.),3.);c+=uLit*bk*pow(1.-nv,3.)*(trans*vec3(.5,.36,.25)*.30+sss*al*vec3(1.2,.45,.25)*.7+(1.-trans)*(1.-sss)*.035)*mix(.4,1.,sh);
 if(uBelow>.5){float d=-wl;vec3 w=exp(-vec3(5.5,2.0,1.6)*d);c=c*.55*w;alpha=exp(-d*3.2)*.62*smoothstep(.0,.03,d+.012);o=vec4(ok(c,al*.2)*alpha,alpha);return;}
 o=vec4(ok(c,al*.2),alpha);}`;
