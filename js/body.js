/* ================= the surfer =================
   A skinned body on a 21 bone skeleton. While surfing, the feet are fixed to the board and the legs,
   spine and arms are solved to reach. In a wipeout the same skeleton goes limp and the water moves it. */
const RIG=(()=>{
const N=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 A=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],M3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
// a frame is three axes: x to the body's left (or the hinge of a joint), y along the bone, z out of the front
const fr=(y,xh)=>{y=N(y);const z=N(X(xh,y));return[X(y,z),y,z]},frZ=(y,zh)=>{y=N(y);const x=N(X(y,zh));return[x,y,X(x,y)]};
const put=(F,v)=>[F[0][0]*v[0]+F[1][0]*v[1]+F[2][0]*v[2],F[0][1]*v[0]+F[1][1]*v[1]+F[2][1]*v[2],F[0][2]*v[0]+F[1][2]*v[1]+F[2][2]*v[2]],loc=(F,v)=>[D(F[0],v),D(F[1],v),D(F[2],v)];
const j=BODY.j,sub=(a,b)=>A(j[a],j[b],-1),NB=BODY.bones.length,bi=Object.fromEntries(BODY.bones.map((b,i)=>[b,i])),LX=[1,0,0];
const rest={hips:[j.hip,fr(sub('belly','hip'),LX)],belly:[j.belly,fr(sub('chest','belly'),LX)],chest:[j.chest,fr(sub('neck','chest'),LX)],neck:[j.neck,fr(sub('head','neck'),LX)],head:[j.head,fr(sub('top','head'),LX)]};
for(const s of 'LR'){const h=N(X(sub('el'+s,'sh'+s),sub('wr'+s,'el'+s)));
 rest['clav'+s]=[j['cl'+s],frZ(sub('sh'+s,'cl'+s),[0,0,1])];rest['uarm'+s]=[j['sh'+s],fr(sub('el'+s,'sh'+s),h)];rest['farm'+s]=[j['el'+s],fr(sub('wr'+s,'el'+s),h)];rest['hand'+s]=[j['wr'+s],fr(sub('ft'+s,'wr'+s),h)];
 rest['thigh'+s]=[j['th'+s],fr(sub('kn'+s,'th'+s),LX)];rest['shin'+s]=[j['kn'+s],fr(sub('an'+s,'kn'+s),LX)];rest['foot'+s]=[j['an'+s],fr(sub('ba'+s,'an'+s),LX)];rest['toe'+s]=[j['ba'+s],fr([0,-.12,1],LX)]}
const off=(b,p)=>loc(rest[b][1],A(p,rest[b][0],-1)); // a rest point seen from a bone
const R={belly:off('hips',j.belly),chest:off('belly',j.chest),neck:off('chest',j.neck),head:off('neck',j.head)};for(const s of 'LR'){R['cl'+s]=off('chest',j['cl'+s]);R['sh'+s]=off('clav'+s,j['sh'+s]);R['th'+s]=off('hips',j['th'+s]);R['shc'+s]=off('chest',j['sh'+s])}
const U1=L(j.shL,j.elL),U2=L(j.elL,j.wrL),T1=L(j.thL,j.knL),T2=L(j.knL,j.anL),TL_=T1+T2;
const mats=new Float32Array((NB+1)*16);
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
 P=q}
// t: hip, up, left, chestUp, chestLeft, look, headUp, hands [target,pole], feet [ankle, toes, sole up, knee pole]
function stand(t){let hip=t.hip;const Fh=fr(t.up,t.left),Fc=fr(t.chestUp,t.chestLeft),Fb=fr(M3(Fh[1],Fc[1],.5),M3(Fh[0],Fc[0],.5));
 for(let n=0;n<3;n++)for(const s of 'LR'){const a=t.feet[s][0],th=A(hip,put(Fh,R['th'+s])),d=L(th,a),m=TL_*.985;if(d>m)hip=A(hip,A(a,th,-1),(d-m)/d)}
 const q={hip,left:Fh[0],front:Fc[2]};bone('hips',Fh,hip);const be=A(hip,put(Fh,R.belly));bone('belly',Fb,be);const ch=A(be,put(Fb,R.chest));bone('chest',Fc,ch);const nk=A(ch,put(Fc,R.neck));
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
function mesh(){const b=Uint8Array.from(atob(BODY.b),c=>c.charCodeAt(0)),n=BODY.n,dv=new DataView(b.buffer),S=16,vb=[];const v=new Float32Array(n*S);let o1=n*6,o2=o1+n*3,o3=o2+n*4,o4=o3+n*4,o5=o4+n;o5+=o5&1;
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){v[i*S+k]=dv.getUint16(i*6+k*2,true)/65535*BODY.sc+BODY.mn[k];v[i*S+3+k]=dv.getInt8(o1+i*3+k)/127}for(let k=0;k<4;k++){v[i*S+6+k]=b[o2+i*4+k];v[i*S+10+k]=b[o3+i*4+k]/255}v[i*S+14]=b[o4+i]}
 const idx=[];for(let i=0;i<BODY.t*3;i++)idx.push(dv.getUint16(o5+i*2,true));
 // the board: outline, rocker, foiled thickness, soft rails, three fins
 const wd=x=>.262*Math.pow(Math.max(1-Math.pow(Math.abs(x+.06)/1.06,2.5),0),.62)*(x>0?1-.18*x*x:1),NS=48,NR=18,pts=[],ids=[];const add=(p,q,m)=>{pts.push([...p,...q,NB,0,0,0,1,0,0,0,m,0]);return n+pts.length-1};
 const pt=(a,c)=>{const x=-Math.cos(a/NS*Math.PI)*.999,w=Math.max(wd(x),.004)*(x<-.9?Math.max(.55,1-(-.9-x)*4):1),th=.031*(1-.72*Math.pow(Math.abs(x),2.6)),an=c/NR*2*Math.PI,ca=Math.cos(an),sa=Math.sin(an),z=Math.sign(ca)*Math.pow(Math.abs(ca),.62)*w,y=Math.sign(sa)*Math.pow(Math.abs(sa),.75)*th*(sa>0?1.05:.8);return[x*.95,y+.075*x*x*(x>0?1.5:.55),z]};
 const first=n;for(let a=0;a<=NS;a++)for(let c=0;c<NR;c++){const p=pt(a,c),pa=pt(Math.min(NS,a+.4),c),pb=pt(Math.max(0,a-.4),c),pc=pt(a,c+.4),pd=pt(a,c-.4);let q=X(A(pc,pd,-1),A(pa,pb,-1));const m=[p[0],.075*(p[0]/.95)**2*(p[0]>0?1.5:.55),0];q=N(q);if(D(q,A(p,m,-1))<0)q=q.map(v=>-v);add(p,q,3)}
 for(let a=0;a<NS;a++)for(let c=0;c<NR;c++){const i=first+a*NR+c,k=first+a*NR+(c+1)%NR;ids.push(i,k,i+NR,k,k+NR,i+NR)}
 for(const [x,z,h,cant] of [[-.83,0,.115,0],[-.62,.13,.11,.12],[-.62,-.13,.11,-.12]])for(const sd of [-1,1]){const y=.075*(x/.95)**2*.55-.018,nn=N([0,-cant*sd*0,sd]),a=add([x+.06,y,z],nn,4),b2=add([x-.06,y,z],nn,4),c2=add([x-.10,y-h,z+cant*h],nn,4),d=add([x-.05,y-h*.8,z+cant*h*.8],nn,4);ids.push(a,b2,c2,a,c2,d)}
 const out=new Float32Array((n+pts.length)*S);out.set(v);pts.forEach((p,i)=>out.set(p,(n+i)*S));return{v:out,i:new Uint16Array([...idx,...ids]),S}}
return{mats,NB,stand,board,fall,tumble,limp,mesh,get P(){return P},get rag(){return rag},drop(){rag=null},A,N,X,D,M3}})();

const VBODY=HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aJ;layout(location=3)in vec4 aW;layout(location=4)in vec2 aM;
uniform mat4 uVP;uniform mat4 uB[22];out vec3 P,Nn,B;out vec2 M;
void main(){mat4 m=uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w;vec4 p=m*vec4(aP,1.);P=p.xyz;Nn=mat3(m)*aN;B=aP;M=aM;gl_Position=uVP*vec4(p.xyz,1.);}`;
const FBODY=HEAD+SKYFN+`in vec3 P,Nn,B;in vec2 M;out vec4 o;uniform vec3 uEye,uLit,uAmb,uBnc,uC,uF,uNn,uRr;uniform sampler2D uTex;uniform float uT;
float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
void main(){vec3 V=normalize(uEye-P),n=normalize(Nn);if(!gl_FrontFacing&&M.x>3.5)n=-n;if(dot(n,V)<0.&&M.x<2.5)n=normalize(n+V*(-dot(n,V)+.02));vec3 al;float gl=.5,pw=60.,sss=0.,ao=1.,sheen=0.;
 if(M.x>3.5){al=vec3(.05,.17,.24);gl=.8;}
 else if(M.x>2.5){float x=B.x,z=B.z;al=vec3(.90,.87,.79);al=mix(al,vec3(.05,.23,.34),ln(abs(z)-.105+x*.03,.017)*step(x,.68));al=mix(al,vec3(.93,.40,.19),smoothstep(-.61,-.615,x));al=mix(al,al*.4,ln(z,.005));
  float wax=texture(uTex,vec2(x,z)*2.1).b;al=mix(al,al*.86+.05,step(0.,n.y)*smoothstep(.75,.2,abs(x+.1))*wax);if(x<-.62)al*=.93+.07*step(.5,fract(x*42.))*step(.5,fract(z*42.));gl=mix(1.,.55,wax*step(0.,dot(n,uNn)));pw=130.;
  // the body shades the deck it stands on
  ao=.80;}
 else{vec3 a=abs(vec3(B.x,B.y,B.z));float wr=dot(B-vec3(sign(B.x)*.5201,1.0871,.2124),normalize(vec3(sign(B.x)*.1377,-.1318,.1964)));
  float nk=B.y-1.545-.10*(B.z+.02),hand=step(.40,a.x)*step(-.018,wr),foot=step(B.y,.118),skin=max(max(step(0.,nk)*step(a.x,.2),hand),foot);
  float tt=clamp((B.z+.052)/.224,0.,1.),hl=1.77-.055-.155*pow(clamp(1.-tt/.62,0.,1.),.7);float hn=texture(uTex,vec2(B.x*2.3+B.z*1.7,B.y*.55)).a;float hair=step(1.55,B.y)*smoothstep(-.006,.006,B.y-hl-(hn-.5)*.03);
  // suit: dark limbs, slate panels, taped seams
  al=vec3(.020,.026,.034);float pan=smoothstep(.004,-.004,abs(B.x)-.115-.05*smoothstep(1.1,1.4,B.y))*step(.98,B.y)*step(B.y,1.40);al=mix(al,vec3(.032,.075,.10),pan*.9);
  float sm_=max(max(ln(abs(B.x)-.115-.05*smoothstep(1.1,1.4,B.y),.0035)*step(.98,B.y)*step(B.y,1.40),ln(B.y-1.40,.0035)*step(a.x,.165)),max(ln(B.y-.53,.003),ln(B.y-.98,.0035)*step(a.x,.17)));
  al=mix(al,vec3(.10,.20,.24),sm_*.8);al=mix(al,vec3(.85,.36,.16),ln(wr+.035,.006)*step(.40,a.x));
  float cr=texture(uTex,B.xy*vec2(1.6,3.2)+B.z).a-.5;n=normalize(n+cr*vec3(.0,.5,.0)*(1.-skin)*.35);gl=.62+.5*cr;pw=38.;sheen=1.;
  if(skin>.5){al=vec3(.50,.285,.185);float f=smoothstep(.10,.16,B.z)*step(1.6,B.y);al=mix(al,vec3(.60,.27,.20),f*.35);gl=.42;pw=46.;sss=1.;sheen=0.;
   vec2 e=vec2(abs(B.x)-.034,B.y-1.664);float ey=step(.10,B.z)*smoothstep(1.,.7,length(e/vec2(.016,.0075)));al=mix(al,vec3(.05,.035,.03),ey);al=mix(al,al*.45,step(.11,B.z)*smoothstep(1.,.5,length((e-vec2(.003,.022))/vec2(.024,.0055)))); }
  if(hair>.01){float st=texture(uTex,vec2(atan(B.x,-B.z)*1.3,B.y*.7)).a;vec3 hc=mix(vec3(.045,.026,.015),vec3(.17,.10,.045),st);al=mix(al,hc,hair);gl=mix(gl,.9,hair);pw=mix(pw,24.,hair);sss*=1.-hair;n=normalize(n+vec3(st-.5)*.5*hair);}
  // arms and thighs close to the trunk see less sky
  ao=mix(.72,1.,smoothstep(.0,.35,dot(P-uC,uNn)));ao*=mix(.72,1.,clamp(.62+.6*n.y+.35*abs(dot(n,uRr)),0.,1.));}
 float ns=dot(n,uSun),nl=clamp(ns,0.,1.),wr2=clamp(ns*.6+.4,0.,1.),nv=clamp(dot(n,V),0.,1.),fr=pow(1.-nv,4.);
 vec3 c=al*(uLit*(nl*.95+wr2*.12)+uAmb*(.5+.5*n.y)*ao+mix(uBnc,vec3(dot(uBnc,vec3(.34))),sss*.75)*(.55-.45*n.y)*ao);
 c+=sss*al*vec3(1.,.35,.2)*uLit*(.16*smoothstep(-.45,.25,ns)*(1.-nl)+.25*fr*pow(clamp(dot(-V,uSun),0.,1.),2.));
 vec3 h=normalize(V+uSun),r=reflect(-V,n);float sp=pow(max(dot(n,h),0.),pw*2.);c+=gl*uLit*sp*(1.1+pw*.012)*step(0.,ns);
 c+=gl*(uAmb*.6+sky(vec3(r.x,abs(r.y),r.z),4.)*.35)*(.03+fr*.62)*ao;c+=sheen*uLit*pow(max(dot(r,uSun),0.),9.)*.05;
 c+=uLit*fr*pow(clamp(dot(-V,uSun),0.,1.),2.)*.42;
 o=vec4(ok(c,al*.2),1.);}`;
