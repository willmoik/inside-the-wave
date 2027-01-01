/* ================= dolphins =================
   A lofted body with solid fins. It swims the way measured bottlenose dolphins do: the beat runs up and down, hardly moves
   the head, grows toward the flukes to a fifth of the body length from top to bottom, and quickens with speed while its size stays put.
   DOLPHIN.pod moves three of them through the wave: they coast and beat under the face, roll up to breathe, and leap.
   A leap is thrown and then left to gravity, and the body turns to follow its own path. */
const DOLPHIN=(()=>{
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dt_=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],un=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)},damp=(a,b,k,t)=>b+(a-b)*Math.exp(-k*t);
// along (nose .5, fluke notch -.5), top, bottom, half width: a bottlenose, as shares of body length
const SEC=[[.500,-.016,-.026,.004],[.492,-.009,-.033,.012],[.470,-.004,-.037,.016],[.440,.000,-.040,.0185],[.418,.005,-.042,.022],[.404,.020,-.044,.030],[.388,.036,-.047,.039],[.360,.051,-.053,.050],[.320,.062,-.062,.060],[.270,.071,-.071,.069],[.200,.081,-.081,.078],[.120,.088,-.087,.083],[.030,.091,-.086,.081],[-.060,.087,-.078,.073],[-.150,.077,-.063,.060],[-.240,.061,-.046,.043],[-.320,.045,-.032,.027],[-.385,.033,-.022,.0155],[-.430,.024,-.016,.0095],[-.465,.016,-.011,.0065],[-.485,.009,-.007,.004]];
function mesh(){const V=[],I=[],NX=58,NR=28,hz=(i,k)=>{const n=SEC.length-1,a=Math.min(n-1,Math.floor(i)),t=i-a,g=j=>SEC[clamp(j,0,n)][k],p0=g(a-1),p1=g(a),p2=g(a+1),p3=g(a+2);return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)};
  const P=(i,c)=>{const s=i/NX*(SEC.length-1),x=hz(s,0),t=hz(s,1),b=hz(s,2),w=hz(s,3),a=c/NR*6.283185,m=(t+b)/2-.10*(t-b),sa=Math.sin(a),ca=Math.cos(a),e=.92;return[x,sa>0?m+(t-m)*Math.pow(sa,e):m-(m-b)*Math.pow(-sa,e),Math.sign(ca)*Math.pow(Math.abs(ca),e)*w]};
  const grid=(f,nu,nv,close,kind,out)=>{const o=V.length/7;for(let u=0;u<=nu;u++)for(let v=0;v<(close?nv:nv+1);v++){const p=f(u,v),e=.35,a=sub(f(Math.min(nu,u+e),v),f(Math.max(0,u-e),v)),b=sub(f(u,v+e),f(u,v-e));let n=un(cr(a,b));const m=out(p,u,v);if(dt_(n,m)<0)n=[-n[0],-n[1],-n[2]];V.push(...p,...n,kind)}
    for(let u=0;u<nu;u++)for(let v=0;v<nv;v++){const w=close?(v+1)%nv:v+1,q=close?nv:nv+1,a=o+u*q+v,b=o+u*q+w;I.push(a,b,a+q,b,b+q,a+q)}};
  grid(P,NX,NR,true,0,p=>[0,p[1]*1,p[2]]);
  // a fin: leading and trailing edge swept along its span, with a real foil section
  const fin=(le,te,at,th,kind,ns=12,nc=12)=>{const f=(u,v)=>{const s=u/ns,a=le(s),b=te(s),k=(((v%(nc*2))+nc*2)%(nc*2))/nc,c=k<=1?k:2-k,cc=c*c*(3-2*c)*.35+c*.65,side=k<=1?1:-1,t=th(s)*2.6*(Math.sqrt(Math.max(cc,0))*.55-.35*cc-.20*cc*cc*cc),p=[a[0]+(b[0]-a[0])*cc,a[1]+(b[1]-a[1])*cc,a[2]+(b[2]-a[2])*cc];return plus(p,at(s),side*t)};grid(f,ns,nc*2,true,kind,(p,u,v)=>{const k=(v%(nc*2))/nc,n=at(u/ns);return k<=1?n:[-n[0],-n[1],-n[2]]})};
  const bez=(a,b,c,d)=>s=>{const t=1-s;return[0,1,2].map(i=>t*t*t*a[i]+3*t*t*s*b[i]+3*t*s*s*c[i]+s*s*s*d[i])};
  // dorsal: leans back into a hook
  fin(bez([.055,.080,0],[.010,.118,0],[-.045,.158,0],[-.108,.172,0]),bez([-.085,.072,0],[-.078,.098,0],[-.088,.130,0],[-.111,.171,0]),()=>[0,0,1],s=>.0105*(1-s*.85)+.0008,1);
  for(const m of[1,-1]){
   // flukes: swept tips and a notch in the middle
   fin(bez([-.438,.003,.000*m],[-.450,.003,.035*m],[-.476,.002,.085*m],[-.540,.000,.128*m]),bez([-.497,.002,.000*m],[-.522,.002,.022*m],[-.512,.001,.070*m],[-.543,.000,.1285*m]),()=>[0,1,0],s=>.0085*(1-s*.85)+.0007,2);
   // flippers: from low on the chest, out, down and back
   const n=un([.15,.80,-.50*m]);fin(bez([.262,-.048,.052*m],[.252,-.066,.085*m],[.222,-.090,.122*m],[.150,-.110,.146*m]),bez([.196,-.055,.048*m],[.190,-.070,.080*m],[.170,-.092,.112*m],[.148,-.1105,.1455*m]),()=>n,s=>.0085*(1-s*.85)+.0007,3)}
  return{v:new Float32Array(V),i:new Uint16Array(I)}}
const VS=HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iC;
uniform mat4 uVP;out vec3 P,N,Q,Qn;out float K,Dp;
// iA place and length. iB yaw, pitch, beat, roll. iC beat size, arch, side bend, how deep
float amp(float x){return .019*smoothstep(.22,.5,x)+.100*pow(clamp((.24-x)/.74,0.,1.05),1.75);}
float mid(float x){return iC.x*amp(x)*sin(iB.z+x*5.6)-.5*iC.y*x*x;}
void main(){vec3 p=aP,n=aN;Q=aP;Qn=aN;K=aK;Dp=iC.w;
 float x=p.x,e=.01,sl=(mid(x+e)-mid(x-e))/(2.*e),beat=cos(iB.z-2.5);
 // flukes hinge at the stock and their tips trail the stroke
 float hg=aK<.5||aK>1.5&&aK<2.5?smoothstep(-.395,-.475,p.x):0.;if(hg>0.){float a=iC.x*.24*beat*hg,cx=-.43;vec2 d=vec2(p.x-cx,p.y);p.xy=vec2(cx,0.)+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a));p.y-=iC.x*.55*pow(abs(p.z),1.6)*beat;n.xy=vec2(n.x*cos(a)-n.y*sin(a),n.x*sin(a)+n.y*cos(a));x=p.x;}
 float c=inversesqrt(1.+sl*sl),s=sl*c;vec3 q=vec3(x-p.y*s,mid(x)+p.y*c,p.z+.5*iC.z*x*x);n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);
 float cp=cos(iB.y),sp=sin(iB.y);vec3 F=vec3(cp*cos(iB.x),sp,cp*sin(iB.x)),R=normalize(vec3(-sin(iB.x),0.,cos(iB.x))),U=cross(R,F);float cr=cos(iB.w),sr=sin(iB.w);vec3 U2=U*cr+R*sr,R2=R*cr-U*sr;
 P=iA.xyz+(F*q.x+U2*q.y+R2*q.z)*iA.w;N=F*n.x+U2*n.y+R2*n.z;gl_Position=uVP*vec4(P,1.);}`;
const FS=HEAD+SKYFN+`in vec3 P,N,Q,Qn;in float K,Dp;out vec4 o;uniform vec3 uEye,uLit,uAmb,uFog,uAbs,uBnc;uniform float uDen,uGhost,uCau,uT;uniform sampler2D uTex;
void main(){vec3 V=uEye-P;float D=length(V);V/=D;vec3 n=normalize(N);if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
 // slate back, paler sides, a soft pale belly
 float side=Qn.y+.35*smoothstep(.05,.45,Q.x)*0.-.9*smoothstep(-.05,-.42,Q.x)*-.55,m=texture(uTex,Q.xy*vec2(1.3,2.1)+.3).a-.5;vec3 back=vec3(.060,.072,.088),fl=vec3(.165,.182,.200),bel=vec3(.50,.475,.455);
 vec3 al=mix(bel,fl,smoothstep(-.78,-.30,side+m*.35));al=mix(al,back,smoothstep(-.05,.55,side+m*.30));if(K>.5)al=mix(back*1.05,fl*.9,K>2.5?smoothstep(.1,-.6,Qn.y):K>1.5?smoothstep(.2,-.7,Qn.y)*.6:0.);
 if(K<.5){vec2 e=vec2(Q.x-.338,Q.y+.006);float ey=length(e*vec2(1.,1.25));al=mix(al,vec3(.012),smoothstep(.0085,.006,ey));al*=mix(1.,.72,smoothstep(.020,.009,ey));
  float my=-.021-.030*smoothstep(.49,.37,Q.x)+.012*smoothstep(.385,.355,Q.x);al*=mix(1.,.30,smoothstep(.0026,.0008,abs(Q.y-my))*step(.352,Q.x));al*=mix(1.,.25,smoothstep(.009,.005,length(vec2((Q.x-.315)*1.1,Q.z)))*step(0.,Q.y));}
 if(uGhost>.5){ // seen through the water: a dark shape that the depth swallows
  float a=clamp(.80*exp(-max(Dp,0.)*.62)*exp(-D*.018),0.,1.);vec3 c=mix(uFog*.55,al*(uAmb*.5+uLit*.10)*vec3(.35,.85,.90),.45);o=vec4(c*a,a);return;}
 float nl=max(dot(n,uSun),0.),nv=clamp(dot(n,V),.02,1.),up=.5+.5*n.y;vec3 c=al*(uLit*(nl*.92+.06*clamp(dot(n,uSun)*.5+.5,0.,1.))+mix(mix(uBnc,vec3(dot(uBnc,vec3(.34))),.55)*.8,uAmb,up));
 if(uCau>.0){float k=texture(uTex,P.xz*.13+uT*.013).b*texture(uTex,P.xz*.19-uT*.011+.3).b;c=al*(uLit*(nl*.5+.25)+uAmb*(.6+.4*n.y));c+=al*uLit*smoothstep(.22,.62,k)*max(n.y,0.)*uCau*1.4;c*=exp(-uAbs*D*.35);c=mix(uFog,c,exp(-D*uDen));o=vec4(ok(c,uFog),1.);return;}
 // wet skin: a tight sun glint over a clear picture of the sky
 vec3 h=normalize(V+uSun),r=reflect(-V,n);float F=.025+.975*pow(1.-nv,5.),w=texture(uTex,Q.xz*4.+Q.y).a;vec3 sk=r.y>-.05?sky(vec3(r.x,abs(r.y),r.z),2.+w*1.5):uBnc;
 c+=sk*F*.85+uLit*(pow(max(dot(n,h),0.),220.)*2.6+pow(max(dot(n,h),0.),36.)*.10)*step(0.,dot(n,uSun));
 o=vec4(ok(c,al*.2),1.);}`;
let g,prog,use,vao,nI,ib;const buf=new Float32Array(12*12);
function init(gl,program,use_){g=gl;use=use_;prog=program(VS,FS);const m=mesh();nI=m.i.length;vao=g.createVertexArray();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,m.v,g.STATIC_DRAW);[[0,3,0],[1,3,12],[2,1,24]].forEach(([i,n,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,28,o)});
  ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferData(g.ARRAY_BUFFER,buf,g.DYNAMIC_DRAW);for(let i=0;i<3;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,48,i*16);g.vertexAttribDivisor(3+i,1)}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.i,g.STATIC_DRAW);g.bindVertexArray(null)}
function draw(L,u){if(!L.length)return;const n=Math.min(12,L.length);for(let i=0;i<n;i++)buf.set(L[i],i*12);g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferSubData(g.ARRAY_BUFFER,0,buf,0,n*12);use(prog,u);g.bindVertexArray(vao);g.drawElementsInstanced(g.TRIANGLES,nI,g.UNSIGNED_SHORT,0,n);g.bindVertexArray(null)}
/* ---- the pod ---- */
// where each one likes to be: ahead of you, share of the way up the face, length, and its turn to leap
const LIKE=[[2.7,.32,2.55,0],[5.5,.52,2.75,.50],[8.2,.30,2.40,1.05]];let D=[];const G=9.8;
// w: {su, Hw, t, vp, c0, frame(u,r), rowFor(u,share), near(p)} and splash(kind,p,F,n,speed)
function pod(w,dt,splash){
  if(!D.length||w.t<D.t0){D=LIKE.map((k,i)=>({p:null,i,ph:i*2.1,amp:.6,mode:'swim',m:0,leap:4.4+k[3],air:5.5+i*1.7,F:[1,0,0],kv:0,kl:0,eff:.5,seed:i*7.3}));}D.t0=w.t;
  const n=Math.max(1,Math.ceil(dt*62)),h=dt/n;
  for(const d of D){const [du,sh,L]=LIKE[d.i],s=d.seed;
    for(let k=0;k<n;k++){d.m+=h;const T=w.t;
      const u=w.su+du+.9*Math.sin(T*.43+s)+.5*Math.sin(T*.91+s*2),y=sh+.13*Math.sin(T*.55+s)+.05*Math.sin(T*1.3+s*3),f=w.frame(u,w.rowFor(u,y));
      if(!d.p){d.p=plus(f.pos,f.n,-2.4);d.v=[0,0,0]}
      const q=w.near(d.p,d),dep=dt_(sub(d.p,q.pos),q.n);d.dep=dep; // above the surface when positive
      let a;
      if(d.mode=='air'){a=[0,-G,0];if(d.m>.25&&dep<.02&&dt_(d.v,q.n)<0){d.mode='dive';d.m=0;splash('in',d.p,d.F,q.n,Math.hypot(...d.v),L)}}
      else if(d.mode=='rise'){const vl=plus(plus([.5,4.7+.25*Math.sin(s),0],q.n,1.25),q.up,.2);a=sub(vl,d.v).map(x=>x*8.5);if(dep>-.02){d.mode='air';d.m=0;splash('out',d.p,d.F,q.n,Math.hypot(...d.v),L)}else if(d.m>1.4){d.mode='swim';d.m=0}}
      else{const breathe=d.mode=='breathe',want=breathe?-.02-.5*Math.pow(Math.abs(d.m-.55)/.55,2):d.mode=='dive'?-1.35:-.62-.28*Math.sin(T*.37+s*1.7)-1.6*(1-ease(2.6,4.0,T)),t=plus(f.pos,f.n,want),stiff=d.mode=='dive'?3.2:6;a=sub(t,d.p).map((x,i)=>x*stiff-d.v[i]*(d.mode=='dive'?2.6:3.9));const l=Math.hypot(...a);if(l>13)a=a.map(x=>x*13/l);
        if(breathe&&!d.puff&&d.m>.45){d.puff=1;splash('breath',plus(plus(d.p,d.F,L*.3),q.n,L*.07),d.F,q.n,1,L)}
        if(breathe&&d.m>1.1||d.mode=='dive'&&d.m>.9){d.mode='swim';d.m=0;d.puff=0}
        else if(d.mode=='swim'){if(T>d.leap){d.mode='rise';d.m=0;d.leap=T+7.5+2.5*Math.abs(Math.sin(s+T));d.air=Math.max(d.air,T+3.2)}else if(T>d.air&&d.leap-T>2){d.mode='breathe';d.m=0;d.air=T+5+2*Math.abs(Math.sin(T+s))}}}
      // they keep a body's width apart
      for(const o of D)if(o!==d&&o.p&&d.mode!='air'){const e=sub(d.p,o.p),l=Math.hypot(...e)||1;if(l<2.3)a=plus(a,e,(2.3-l)*7/l)}
      d.v=plus(d.v,a,h);d.p=plus(d.p,d.v,h)}
    // it faces the way it moves through the water, which is mostly along the line
    const q=w.near(d.p,d),wet=d.mode!='air',k=wet?.10:.34;let V=plus(d.v,[Math.max(5.5,w.vp),0,-w.c0*k]);if(wet&&d.mode!='rise')V=plus(V,q.up,0);const sp=Math.hypot(...V),dir=un(V),old=d.F,F=d.F=un(old.map((x,i)=>damp(x,dir[i],d.mode=='air'?7:5.5,dt)));
    const pt=Math.asin(clamp(F[1],-1,1)),yw=Math.atan2(F[2],F[0]),r=dt?1/dt:0,dp=(pt-(d.pt??pt))*r,dy=(yw-(d.yw??yw))*r;d.pt=pt;d.yw=yw;
    // the spine takes the curve of the path
    d.kv=damp(d.kv,clamp(-dp*L/sp*1.5,-.55,.75),6,dt);d.kl=damp(d.kl,clamp(dy*L/sp*1.2,-.5,.5),5,dt);
    // beat and coast: short bursts, then a glide. the beat quickens with effort, its height hardly changes
    const coast=ease(-.25,.35,Math.sin(w.t*.9+d.seed*1.9)+.25*Math.sin(w.t*2.3+d.seed)),eff=d.mode=='rise'?1.5:d.mode=='air'?.16:d.mode=='dive'?.35:d.mode=='breathe'?.55:.16+.62*coast;d.eff=damp(d.eff,eff,d.mode=='rise'?9:3.5,dt);
    d.amp=damp(d.amp,clamp(d.eff*1.55,.10,1.15),5,dt);d.ph+=6.2832*(.85+1.55*Math.min(d.eff,1.5))*dt;
    const ref=un(d.mode=='air'?plus([0,1,0],q.n,.15):plus([0,.55,0],q.n,.8)),R0=[-Math.sin(yw),0,Math.cos(yw)],U0=cr(R0,F),ro=Math.atan2(dt_(ref,R0),dt_(ref,U0))+(d.mode=='air'&&d.i==1?.55*ease(.1,.9,d.m):0);d.ro=damp(d.ro??ro,ro,4.5,dt);
    d.out=[...d.p,L,yw,pt,d.ph,d.ro,d.amp,d.kv,d.kl,Math.max(0,-d.dep)]}
  return D.map(d=>d.out)}
return{init,draw,pod,reset(){D=[]},get D(){return D}}})();
