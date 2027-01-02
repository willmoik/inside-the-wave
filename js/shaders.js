/* ================= shaders ================= */
const HEAD=`#version 300 es
precision highp float;precision highp int;
// anything a chip cannot represent becomes a plain colour instead of spreading through the glow
float ok1(float x,float d){return (x>=0.&&x<3e4)?x:d;}vec3 ok(vec3 c,vec3 d){return vec3(ok1(c.r,d.r),ok1(c.g,d.g),ok1(c.b,d.b));}
`;
const SKYFN=`
uniform sampler2D uSky;uniform vec3 uSun,uSunC,uHor,uZen;
vec2 skyUV(vec3 d){float e=sqrt(abs(d.y));return vec2(atan(d.z,d.x)*.1591549+.5,d.y>0.?.1+.9*e:.1-.1*e);}
vec3 sky(vec3 d,float l){return textureLod(uSky,skyUV(normalize(d)),l).rgb;}
`;
const VQ=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}`;

// sky, clouds and island baked once per time of day
const FSKYBAKE=HEAD+`in vec2 v;out vec4 o;uniform vec3 uSun,uSunC,uHor,uZen,uLand;uniform float uCov,uSeed,uKind;uniform sampler2D uTex;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
const mat2 R=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=R*p*2.03+11.3;a*=.5;}return s;}
// a field of cloud between two heights. shape from one picture of noise read at several scales
float nz(vec2 p){return textureLod(uTex,p,0.).a;}
float cloud(vec3 p,bool fine){float h=(p.y-1.)/1.15;if(h<0.||h>1.)return 0.;vec2 q=p.xz+uSeed*3.7;
  float a=nz(q*.021)*.60+nz(q.yx*.058+.3)*.40,c=smoothstep(uCov+.01,uCov+.21,a);if(c<=0.)return 0.;
  float top=.16+.84*c*(.35+.65*nz(q*.09+.7)),s=c*smoothstep(0.,.10,h)*smoothstep(top,top*.45,h);if(s<=0.||!fine)return s*.8;
  float lumps=(1.-abs(nz(q*.15+p.y*vec2(.13,.09))*2.-1.))*.46+(1.-abs(nz(q.yx*.36-p.y*vec2(.29,.21))*2.-1.))*.32+(1.-abs(nz(q*.83+p.y*vec2(.61,-.47))*2.-1.))*.22;return clamp(s*1.5-(1.-s*.45)*(1.14-lumps)*1.55,0.,1.);}
float ridge(float a,float s,float k){float r=0.,m=.5;float x=a*s+k;for(int i=0;i<6;i++){r+=m*(1.-abs(n(vec2(x,k))*2.-1.));x=x*2.07+3.1;m*=.5;}return r;}
void main(){
  float az=(v.x-.5)*6.2831853,e=v.y>.1?(v.y-.1)/.9:(v.y-.1)*10.,y=sign(e)*e*e,c=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(az)*c,y,sin(az)*c);
  float sd=max(dot(d,uSun),0.),yy=max(y,0.);
  vec3 col=mix(uHor,uZen,1.-exp(-yy*3.6));
  float hs=max(dot(normalize(vec2(d.x,d.z)),normalize(uSun.xz)),0.);
  col=mix(col,uHor*1.05+uSunC*.05,exp(-yy*9.)*(.35+.5*hs*hs));
  col=mix(col,col*mix(vec3(1.),normalize(uSunC)*1.75,.5),exp(-yy*7.)*hs*hs);col+=uSunC*(.050*pow(sd,4.)+.17*pow(sd,36.)+.9*pow(sd,420.));col=mix(col,mix(uZen*.9,uHor*vec3(1.02,.86,.98),.62),.45*(1.-hs)*exp(-pow((yy-.12)/.085,2.)));
  if(y>.004){
    // high ice first, then the heaped cloud in front of it
    vec2 q=d.xz/(yy+.10)*vec2(.30,1.0);q=R*q;float w1=fbm(q*.8+uSeed),ci=smoothstep(.44,.86,fbm(q*1.1+vec2(w1*1.6,w1*.5)+uSeed*3.)),fine=.55+.45*nz(q*vec2(.05,.42)+w1*.1);
    col=mix(col,uSunC*(.19+.34*pow(sd,4.))+uHor*.32+uZen*.10,ci*fine*.50*smoothstep(.02,.28,y));
    float t0=1./(yy+.045),t1=2.15/(yy+.045);const int N=40;float st=(t1-t0)/float(N),t=t0+st*h1(v*vec2(4096.,1024.)),T=1.,far=0.;vec3 L=vec3(0.),sdr=normalize(uSun+vec3(0.,.10,0.));
    float ph=.40+1.05*pow(sd,5.)+2.6*pow(sd,40.);
    for(int i=0;i<N;i++){vec3 p=vec3(d.x,yy+.045,d.z)*t;float a=cloud(p,true);
      if(a>.004){float od=0.;for(int k=1;k<5;k++)od+=cloud(p+sdr*(.16*float(k*k)*.55),k<3)*(.5*float(k));float hh=clamp((p.y-1.)/1.15,0.,1.);
        float be=exp(-od*2.3)*.92+exp(-od*.45)*.17,pw=1.-exp(-a*5.);vec3 c=uSunC*be*ph*mix(.55,1.,pw)*.78+mix(uHor*.24+uZen*.16,uZen*.66+uHor*.26,hh);
        float e=exp(-a*st*min(1.,t*.25)*3.2*3.);L+=T*(1.-e)*c;far+=T*(1.-e)*t;T*=e;if(T<.02)break;}
      t+=st;}
    float am=1.-T;if(am>.002){far/=am;vec3 cc=L/am;cc=mix(uHor*1.02+uSunC*.10*pow(sd,3.),cc,exp(-far*.052));col=mix(col,cc,am*smoothstep(.0,.035,y));}
  }
  // jagged green island on the shore side, layered into haze
  float sideA=az+1.45; // 0 = straight at the beach
  // 0 Pipeline: green ridges. 1 Waikiki: Diamond Head and hotels. 2 Malibu: dry hills and the pier. 3 J-Bay: low dunes. 4 Nazare: the cliff and its lighthouse
  for(int i=0;i<3;i++){float fi=float(i);
    float eb=(sideA-.15+fi*.22)/(1.05-fi*.22);eb*=eb;float env=exp(-min(eb*eb,60.));
    float h=(ridge(az,2.2+fi*1.3,3.7+fi*9.1)-.36)*(.30-fi*.075)*env;
    if(uKind>.5){float sA=az+1.45;
      if(uKind<1.5){h=i==0?.030*ridge(az,3.,2.)*smoothstep(1.7,1.,abs(sA)):i==1?(smoothstep(1.28,1.06,sA)*smoothstep(.56,.80,sA)*(.085+.028*smoothstep(1.02,1.10,sA)-.014*smoothstep(.10,.0,abs(sA-.94)))+.005*ridge(az,24.,1.))*step(.5,sA):(.012+.055*pow(h1(vec2(floor(az*52.),4.)),1.6))*step(.18,fract(az*52.))*smoothstep(.70,.50,sA)*smoothstep(-1.,-.6,sA);}
      else if(uKind<2.5)h=(.085-.022*fi)*(.35+.9*n(vec2(az*(2.6+fi*2.),fi*7.+3.)))*smoothstep(1.75-fi*.15,.7,sA)*smoothstep(-2.4,-1.,sA)+.0035*n(vec2(az*60.,fi));
      else if(uKind<3.5)h=(i==0?.052*(.4+.8*n(vec2(az*2.2,9.)))*smoothstep(.2,1.2,sA):.018-.004*fi+.010*n(vec2(az*(7.+fi*5.),fi*3.)))*smoothstep(1.7,1.1,sA);
      else h=i==0?.03*n(vec2(az*3.,2.))*smoothstep(1.2,.3,sA):i==1?0.:(.098+.010*n(vec2(az*14.,1.))+.006*n(vec2(az*50.,5.)))*smoothstep(1.015,.96+.02*n(vec2(y*90.,3.)),sA);}
    float m=smoothstep(.0,.0022,h-y)*step(-.002,y);
    float t=y/max(h,.001),sl=ridge(az+y*.6,9.+fi*4.,1.+fi*5.);
    vec3 g=uLand*(.35+.75*sl)*(uSunC*.22+uZen*.55+.05);
    g=mix(g,uHor*.92+uZen*.12,clamp((.80-fi*.24)+.22*(1.-t),0.,1.));
    if(uKind>.5&&uKind<1.5&&i==2)g=mix(uHor,vec3(.80,.78,.74)*(uSunC*.16+uZen*.3),.62)*(.86+.14*step(.45,fract(y*420.)));
    if(uKind>3.5&&i==2)g=mix(uLand*(uSunC*.20+uZen*.6)*(.55+.7*n(vec2(az*70.,y*260.)))*(.8+.3*sin(y*430.+4.*n(vec2(az*9.,y*40.)))),uHor,.30);
    col=mix(col,g,m);
  }
  {float sA=az+1.45;
   if(uKind>1.5&&uKind<2.5){float on=smoothstep(.62,.64,sA)*smoothstep(1.02,1.01,sA),dk=smoothstep(.0008,.0,abs(y-.0125)-.0012),lg=step(fract(az*95.),.16)*step(y,.012)*step(0.,y),hs=step(abs(sA-.985),.018)*step(y,.024+.004*(1.-abs(sA-.985)/.018))*step(.012,y);col=mix(col,mix(vec3(.10,.08,.07),uHor,.30),on*max(max(dk,lg*.8),hs));}
   if(uKind>3.5){float bx=step(abs(sA-.905),.034)*step(y,.122)*step(.09,y),tw=step(abs(sA-.925),.0065)*step(y,.147)*step(.09,y),cp=step(abs(sA-.925),.0085)*step(y,.157)*step(.146,y);vec3 wl=mix(vec3(.62,.50,.36)*(uSunC*.2+uZen*.5),uHor,.25);col=mix(col,wl,max(bx,tw));col=mix(col,mix(vec3(.62,.10,.07),uHor,.2),cp);}}
  if(y<0.)col=mix(uHor*.8,uZen*.22,1.-exp(y*7.));
  o=vec4(ok(col,uHor),1.);}`;

const FSKY=HEAD+SKYFN+`in vec2 v;out vec4 o;uniform mat3 uCam;uniform vec2 uTan;
void main(){vec3 d=normalize(uCam*vec3((v*2.-1.)*uTan,-1.));vec3 c=sky(d,0.);float s=dot(d,uSun);
  c+=uSunC*(28.*smoothstep(.99985,.99996,s)+3.*pow(max(s,0.),2600.));o=vec4(c,1.);}`;

// the wave: a baked overturning surface, blended between a soft and a hollow version
const VWAVE=HEAD+`
layout(location=0)in float aU;layout(location=1)in vec4 aP;layout(location=2)in vec3 aNA;layout(location=3)in vec3 aNB;layout(location=4)in vec4 aA;layout(location=5)in vec4 aB;layout(location=6)in float aR;
uniform mat4 uVP;uniform vec3 uEye;uniform float uH,uHol,uMix,uAmp,uXc,uLab,uT;uniform sampler2D uTex,uSea;
out vec3 P,N;out vec2 L;out vec4 A;out float R,U;
void main(){
  vec2 q=mix(aP.zw,aP.xy,uMix);vec3 n=mix(aNB,aNA,uMix);n/=max(length(n),1e-3);A=mix(aB,aA,uMix);
  float x=aU*uH;L=vec2(x+uXc,A.z*uH+uLab);
  float y=q.y*uH*uAmp;n=vec3(n.x*uAmp,n.y+(1.-uAmp)*.02,n.z*uAmp);n/=max(length(n),1e-3);
  // living water: long swell and slow bumps carried by the flow
  float far=smoothstep(1.5,9.,abs(q.x))*smoothstep(44.,30.,abs(q.x));
  float ga=L.x*.0429515+L.y*.0859029+uT*.85;vec4 sw=textureLod(uSea,L/64.,1.);y+=far*(.20*sin(ga)+1.1*sw.r);
  {vec2 d=.20*cos(ga)*vec2(.0429515,.0859029)+1.1*sw.gb;n=normalize(n+far*vec3(-d.x,0.,d.y));} // tilt the light with the swell
  float b=textureLod(uTex,L*vec2(1./64.,1./64.),2.).a-.5;vec3 p=vec3(x,y,-q.x*uH)+n*b*uH*.06*(1.-far)*smoothstep(1.2,.2,abs(q.y-.45))*(1.-.92*smoothstep(8.6,10.,aR)*smoothstep(16.,14.4,aR));
  // ragged lip
  float lip=smoothstep(10.7,11.5,aR)*smoothstep(12.7,11.9,aR)*smoothstep(2.,-.4,aU)*uHol;
  p+=vec3(0.,1.,-.6)*lip*(textureLod(uTex,vec2(L.x/16.,uT*.05),0.).a-.5)*uH*.09;
  P=p;N=n;R=aR;U=aU;gl_Position=uVP*vec4(p,1.);}`;

const FWAVE=HEAD+SKYFN+`
in vec3 P,N;in vec2 L;in vec4 A;in float R,U;out vec4 o;
uniform vec3 uEye,uAbs,uSca,uBody;uniform float uH,uT,uHol,uAmp,uWet,uForm;uniform sampler2D uTex,uSea,uFm;uniform vec2 uFo;uniform float uMv;uniform highp sampler2DShadow uSh,uUp;uniform mat4 uSM,uUM;
float his(vec3 p){vec3 q=(uSM*vec4(p,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.495))))return 1.;float s=0.;for(int i=0;i<10;i++){float a=float(i)*2.39996,l=sqrt((float(i)+.5)/10.)*.014;s+=texture(uSh,vec3(q.xy+vec2(cos(a),sin(a))*l,q.z-.002));}return s*.1;}
float near_(vec3 p){vec3 q=(uUM*vec4(p,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.44))))return 1.;float s=0.;for(int i=0;i<12;i++){float a=float(i)*2.39996,l=sqrt((float(i)+.5)/12.)*.055;s+=texture(uUp,vec3(q.xy+vec2(cos(a),sin(a))*l,q.z-.01));}return s/12.;}
void main(){
  vec3 V=uEye-P;float D=length(V);V/=D;vec3 n0=N/max(length(N),1e-3);
  float Tk=max(A.x,0.)*uH*uAmp,ao=mix(1.,clamp(A.y,0.,1.),uAmp),fm=A.w,yy=P.y/uH;
  // ripples ride with the water, stretched along the flow where the face is steep
  float face=smoothstep(.95,.35,n0.y);
  vec2 u1=L/16.+uT*vec2(.007,.005),u2=L.yx/vec2(6.4,8.)-uT*vec2(.011,.014),u3=L/2.+uT*vec2(-.03,.024);
  
  vec2 r=mix(texture(uTex,u1).xy,texture(uTex,u1*vec2(1.,.25)+.11).xy,face)-.5;r=r*.62+(mix(texture(uTex,u2.yx+.37).xy,texture(uTex,u2.yx*vec2(2.,.4)).xy,face)-.5)*.44;
  float dl=exp(-D*.035);r+=(texture(uTex,u3).xy-.5)*.34*dl;{float d2=exp(-D*.13);if(d2>.02){vec2 q=vec2(L.x*.8+L.y*.6,L.y*.8-L.x*.6);r+=((texture(uTex,q/.83+uT*vec2(.05,-.07)).xy-.5)*.42*exp(-uMv*uMv/.034)+(texture(uTex,q.yx/.37-uT*vec2(.09,.05)).xy-.5)*.26*exp(-uMv*uMv/.0068))*d2*mix(1.,.6,face);}}
  // wind chop on two scales, from the same sea the board floats on
  vec2 s1=texture(uSea,L/64.).gb,s2=texture(uSea,vec2(L.x*.8+L.y*.6,L.y*.8-L.x*.6)/17.+.37).gb,s3=texture(uSea,vec2(L.x*.6-L.y*.8,L.y*.6+L.x*.8)/5.3+.11).gb;
  r=r*.60-(s1*1.5*exp(-D*.004)+vec2(s2.x*.8-s2.y*.6,s2.y*.8+s2.x*.6)*2.5*exp(-D*.018)+vec2(s3.x*.6+s3.y*.8,s3.y*.6-s3.x*.8)*2.3*dl)*mix(1.,.55,face);
  r*=mix(.62,.34,face)*mix(1.,.45,smoothstep(120.,900.,D));
  vec3 tx=vec3(1.,0.,0.)-n0*n0.x;tx/=max(length(tx),1e-3);vec3 tz0=tx,ty=cross(n0,tx);
  vec3 n=normalize(n0+tx*r.x+ty*r.y);if(dot(n,V)<.02)n=normalize(n+V*(.03-dot(n,V)));
  float nv=clamp(dot(n,V),0.,1.),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.55),face);
  // light that has crossed the wave from the sun side
  vec3 S=uSun;float fw=clamp(dot(-V,S),0.,1.);
  vec3 ref=refract(-V,n,.75);float bl=clamp(dot(normalize(ref+V*-.35),S),0.,1.);
  float shaft=texture(uTex,L*vec2(1./8.,1./128.)+vec2(0.,.2)).a,ca=texture(uTex,L/8.+r*.5).b;
  float ray=.52+1.15*smoothstep(.34,.74,shaft)*mix(1.,.55+ca,.6);
  vec3 tr=exp(-uAbs*(Tk*1.9+.25));
  float rip=clamp(1.+(dot(n,S)-dot(n0,S))*-1.9,.35,1.9);vec3 thru=uSunC*tr*ray*rip*(.10+.20*fw*fw+.26*pow(fw,8.)+.85*pow(bl,30.));
  thru*=smoothstep(-.12,.42,-dot(n0,S));
  // light bounced around in the body of the wave
  vec3 amb=uZen*.75+uHor*.42;float depth=exp(-Tk*.10);
  vec3 body=uBody*(amb*(.22+.78*ao)+uSunC*.10*depth)*(.55+.45*depth);
  body+=uSca*uSunC*tr*.10*face;
  vec3 c=body+thru*uSca*1.15;c+=uSunC*pow(tr,vec3(1.6))*pow(bl,60.)*.5*smoothstep(-.12,.42,-dot(n0,S));
  // reflection: open sky outside, glowing water inside the tube
  vec3 Rv=reflect(-V,n);float up=Rv.y;Rv.y=abs(Rv.y)+.004;
  vec3 rs=sky(Rv,1.6+smoothstep(10.,300.,D)*3.);
  vec3 inner=body*1.25+uSca*uSunC*exp(-uAbs*uH*.30)*.20;
  float open=smoothstep(.12,.72,ao)*smoothstep(-.35,.12,up);
  c=mix(c,mix(inner,rs,open),F);
  float sun=exp(-Tk*2.6),sp=max(dot(reflect(-V,n),S),0.);
  c+=uSunC*sun*(pow(sp,900.)*5.+pow(sp,120.)*.13)*(.25+F*3.);
  { // glints: how likely a small facet here is tipped just right to send you the sun, then which ones are
    vec3 hv=normalize(V+S);float hn=max(dot(hv,n),.05);vec2 sl=vec2(dot(hv,tx),dot(hv,ty))/hn;float pr=exp(-dot(sl,sl)*17.)*sun;
    if(pr>.01){float lg=log2(max(D*.16,.10)),l0=floor(lg),g=0.;for(int i=0;i<2;i++){float k=exp2(l0+float(i));vec2 q=L/(k*5.2);vec4 a=texture(uTex,q*1.7+uT*.011/k),b=texture(uTex,q.yx*2.3-uT*.017/k+.37);float z=a.x*.5+b.y*.5+(a.a-b.a)*.22;g+=smoothstep(.735-.17*pr,.775-.15*pr,z)*(i==0?1.-(lg-l0):lg-l0);}
      c+=uSunC*g*pr*(1.1+F*7.)*smoothstep(1.,.3,fm);}}
  // foam: lace, whitewater and the broken lip
  vec4 f1=texture(uTex,L/8.),f2=texture(uTex,L/vec2(3.2,3.2)+.21),big=texture(uTex,L/64.+.13);
  vec4 f3=texture(uTex,L/.8+.4);float near=exp(-D*.16);float lace=f1.b*.60+f2.b*.40+(f3.b-.35)*.30*near*exp(-uMv*uMv/.032);
  vec2 fuv=(L-uFo)/128.+.5,fe=abs(fuv-.5);float old=texture(uFm,fuv).r*smoothstep(.5,.42,max(fe.x,fe.y));
  // foam ages: thick white, then lace, then streaks drawn out by the flow
  float str=texture(uTex,L*vec2(1./3.,1./22.)+.6).a;fm=max(fm,old*mix(.52+.42*str,.98,smoothstep(.45,.95,old)));
  float m=fm+(big.a-.5)*.34*smoothstep(.0,.25,fm+.1)+.10*smoothstep(.5,.75,big.a)*(.4+face)*smoothstep(3.,-1.,U-5.);
  m+=smoothstep(10.2,11.4,R)*smoothstep(12.9,12.1,R)*smoothstep(1.4,-.3,U)*(.28+.35*uHol)*step(U,2.)*uForm;
  m=clamp(m,0.,1.15);
  float thr=1.-m,fo=smoothstep(thr,thr+.24+.2*m,lace+.10*f2.a)*smoothstep(.03,.16,m);
  float wrap=clamp(dot(n0,S)*.5+.5,0.,1.);
  vec3 fn=normalize(n0+tx*(f1.x-.5)*1.7+ty*(f1.y-.5)*1.7+tx*(f2.x-.5)+ty*(f2.y-.5));
  float fl=clamp(dot(fn,S)*.55+.45,0.,1.);
  vec3 fc=uSunC*(sun*.62*fl+.16*exp(-Tk*.35)*(.4+fw))+amb*(.30+.62*ao)*(.62+.38*f2.b);
  fc*=mix(vec3(.62,.93,1.),vec3(1.),sun*.7+.3*m);
  fc+=body*.6+thru*uSca*.9;c=mix(c,fc,fo*mix(.72,.97,smoothstep(.2,.8,m)));
  c=mix(c,fc*vec3(.45,.75,.85),smoothstep(.25,.75,m)*(1.-fo)*.4); // aerated water under the foam
  if(D<60.){float a=his(P),b=near_(P);c*=mix(1.,.62,1.-a)*mix(1.,.45,1.-b);}
  // air
  float hz=1.-exp(-pow(D/1100.,1.35));vec3 hd=-V;hd.y=max(hd.y,.012);c=mix(c,sky(hd,4.),hz);
  o=vec4(ok(c,uBody),1.);}`;

const VRIB=HEAD+`layout(location=0)in vec4 aS;layout(location=1)in vec2 aD;uniform mat4 uVP;out vec2 W;out float E;out vec3 P;void main(){W=aD;E=aS.w;P=aS.xyz;gl_Position=uVP*vec4(aS.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}`;
const FRIB=HEAD+SKYFN+`in vec2 W;in float E;in vec3 P;out vec4 o;uniform sampler2D uTex;uniform vec3 uLit;uniform float uAl;
void main(){float s=abs(E),f=texture(uTex,vec2(W.x*.33,E*.4+W.y*.05)).b*.6+texture(uTex,vec2(W.x*.9,E*.9)).b*.4;float core=smoothstep(1.,.3,s)*(1.-W.y),ed=smoothstep(.55,.85,s)*smoothstep(1.,.88,s);if(s>1.||W.y>1.)discard;
 float a=smoothstep(.62-.42*core-.2*ed,1.05-.3*core,f+.22)*pow(clamp(1.-W.y,0.,1.),1.6)*smoothstep(1.,.75,s)*uAl;vec3 c=uLit*.42+uZen*.5+uHor*.42;a=ok1(clamp(a,0.,1.),0.);o=vec4(c*a,a);}`;

// what you see when it holds you under
const FUNDER=HEAD+SKYFN+`in vec2 v;out vec4 o;uniform float uT,uA,uAsp,uKind,uTn;uniform vec3 uAbs;uniform sampler2D uTex;
void main(){vec2 p=(v-.5)*vec2(uAsp,1.)*2.;float r=(1.-uA)*(1.-uA)*2.4*sin(uT*.9)+.12*sin(uT*.4);p=mat2(cos(r),sin(r),-sin(r),cos(r))*p;
 float up=p.y+.9;vec2 s=vec2(.2,2.6);vec2 d=p-s;float an=atan(d.x,-d.y);
 float ray=texture(uTex,vec2(an*.55+uT*.010,.2+uT*.006)).a*texture(uTex,vec2(an*1.3-uT*.013,.7)).a;ray=smoothstep(.17,.42,ray);
 float dep=mix(16.,3.,clamp(up*.5+.05,0.,1.))*mix(1.35,.55,uA);
 vec3 w=exp(-uAbs*dep*1.5);vec3 c=(uZen*.5+uSunC*.13)*w;
 c+=uSunC*w*ray*exp(-length(d)*.42)*.95;
 vec2 sf=p/(max(1.55-p.y,.12));float ca=texture(uTex,sf*.22+uT*.02).b*texture(uTex,sf*.31-uT*.017+.3).b;c+=uSunC*w*smoothstep(.25,.7,ca)*smoothstep(-.1,1.2,p.y)*1.6;
  // the bottom: reef, sand or kelp forest floor. Nazare drops away into the canyon
 vec3 wd=(uZen*.5+uSunC*.13)*exp(-uAbs*5.)*.62;
 c=mix(c,wd,.55*smoothstep(.35,-.5,p.y));
 if(uKind>3.5)c*=mix(1.,.35,smoothstep(.2,-1.,p.y));
 else{vec3 d3=normalize(vec3(p*uTn,-1.));if(d3.y<-.01){float s=2.7/-d3.y;vec2 q=d3.xz*s;float rf=smoothstep(.44,.60,texture(uTex,q*.045+.2).a+(uKind<.5?.14:uKind<1.5?.0:uKind<2.5?.05:-.14));
  float rp=texture(uTex,vec2(q.x*.12+texture(uTex,q*.05).x*.25,q.y*.55)).a;vec3 sd=(uKind>1.5&&uKind<2.5?vec3(.40,.35,.25):vec3(.66,.60,.46))*(.75+.5*rp),rc=mix(vec3(.20,.17,.13),vec3(.44,.31,.27),texture(uTex,q*.21).b)*(.6+.8*texture(uTex,q*.47).a);
  float cs=texture(uTex,q*.13+uT*.013).b*texture(uTex,q*.19-uT*.011+.3).b;vec3 L=uSunC*exp(-uAbs*1.2)*(.24+.9*smoothstep(.22,.62,cs))+uZen*.35;
  vec3 fl=mix(sd,rc,rf)*L*exp(-uAbs*s*.35);c=mix(c,mix(wd,fl,exp(-s*.085)),smoothstep(-.01,-.05,d3.y));}}
 float bub=0.;for(int i=0;i<4;i++){float k=float(i)+1.;vec2 q=p*(1.4+k*.9)+vec2(sin(uT*.7+k)*.2,-uT*(.5+.22*k));float b=texture(uTex,q*.13+k*.31).b*texture(uTex,q*.31+k*.17).a;bub+=smoothstep(.36,.6,b)/k;}
 float cl=smoothstep(.2,1.,texture(uTex,p*.16+vec2(uT*.03,-uT*.05)).a+.55-uA*1.4);
 c=mix(c,(uZen*.4+uSunC*.17)*sqrt(w),clamp(bub*.55*(1.-uA)+cl*.75,0.,.95));
 o=vec4(c,1.);}`;

const FDOWN=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uFirst;
void main(){vec3 z=vec3(0.),a=ok(texture(uSrc,v+uPx*vec2(-1,-1)).rgb,z),b=ok(texture(uSrc,v+uPx*vec2(1,-1)).rgb,z),c=ok(texture(uSrc,v+uPx*vec2(-1,1)).rgb,z),d=ok(texture(uSrc,v+uPx).rgb,z),e=ok(texture(uSrc,v).rgb,z);
 if(uFirst>.5){a/=1.+max(a.r,max(a.g,a.b))*.25;b/=1.+max(b.r,max(b.g,b.b))*.25;c/=1.+max(c.r,max(c.g,c.b))*.25;d/=1.+max(d.r,max(d.g,d.b))*.25;e=min(e,vec3(8.));}
 vec3 s=(a+b+c+d)*.125+e*.5;if(uFirst>.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(1.1,3.2,l);}o=vec4(s,1.);}`;
const FUP=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uK;
void main(){vec3 s=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=texture(uSrc,v+uPx*vec2(x,y)).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(s/16.*uK,1.);}`;
const FRAYS=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uS;uniform float uK,uJ;
void main(){vec2 d=(uS-v)/26.*.85;vec2 p=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);vec3 s=vec3(0.);float w=1.;for(int i=0;i<26;i++){s+=texture(uSrc,clamp(p,0.,1.)).rgb*w;w*=.955;p+=d;}o=vec4(s/15.*uK,1.);}`;
const FPOST=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uSrc,uBl,uRay,uTex;uniform vec2 uR;uniform float uExp,uWet,uT,uFade,uSpd,uWarm;
vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c*1.55;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 p=v,c=v-.5;float as=uR.x/uR.y;vec2 of=vec2(0.);
 if(uWet>.01){ // water running off the lens
  for(int k=0;k<2;k++){float z=k==0?5.:9.;vec2 g=v*vec2(as,1.)*z;g.y+=uT*(.10+.05*float(k));vec2 id=floor(g),f=fract(g)-.5;vec4 h=texture(uTex,(id*7.+3.5)/512.);vec2 q=f-(h.xy-.5)*.9;float r=.10+.24*h.a*uWet;float m=smoothstep(r,r*.45,length(q*vec2(1.,.75)))*step(1.-uWet*.75,h.b+.25);of+=q*m*-.075*smoothstep(0.,.5,uWet);}
  of+=(texture(uTex,v*vec2(as,1.)*.7+vec2(0.,uT*.12)).xy-.5)*.014*smoothstep(.6,1.,uWet);}
 p+=of;float ab=.0012+.0045*uSpd;vec2 cc=c*dot(c,c)*4.*ab;
 vec3 s=vec3(texture(uSrc,p+cc).r,texture(uSrc,p).g,texture(uSrc,p-cc).b);
 s=ok(s,texture(uSrc,p+vec2(.004)).rgb);{vec2 e=1./uR;vec3 b=(ok(texture(uSrc,p+vec2(e.x,0.)).rgb,s)+ok(texture(uSrc,p-vec2(e.x,0.)).rgb,s)+ok(texture(uSrc,p+vec2(0.,e.y)).rgb,s)+ok(texture(uSrc,p-vec2(0.,e.y)).rgb,s))*.25;float l=dot(s,vec3(.3,.6,.1)),lb=dot(b,vec3(.3,.6,.1));s*=clamp(1.+.55*(l-lb)/(lb+.06),.80,1.22);}s+=ok(texture(uBl,p).rgb,vec3(0.))*.19+ok(texture(uRay,p).rgb,vec3(0.));s=ok(s,vec3(.1))*uExp;
 s*=1.-.42*smoothstep(.25,.95,length(c*vec2(min(as,1.15),1.))*1.25);
 s=aces(s*.92);s=pow(s,vec3(1./2.2));float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,1.13);s=mix(s,s*vec3(1.03,1.,.965),uWarm);s=mix(s,s*s*(3.-2.*s),.34);s+=mix(vec3(-.010,.002,.016),vec3(.012,.003,-.014),smoothstep(.15,.75,l))*(1.-l)*smoothstep(0.,.12,l);
 s+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5)-.5)/170.;
 o=vec4(s*uFade,1.);}`;
