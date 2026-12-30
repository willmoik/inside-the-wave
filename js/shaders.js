/* ================= shaders ================= */
const HEAD=`#version 300 es
precision highp float;precision highp int;
// anything a chip cannot represent becomes a plain colour instead of spreading through the glow
float ok1(float x,float d){return (x>=0.&&x<3e4)?x:d;}vec3 ok(vec3 c,vec3 d){return vec3(ok1(c.r,d.r),ok1(c.g,d.g),ok1(c.b,d.b));}
`;
const SKYFN=`
uniform sampler2D uSky;uniform vec3 uSun,uSunC,uHor,uZen;
vec2 skyUV(vec3 d){return vec2(atan(d.z,d.x)*.1591549+.5,.5+.5*sign(d.y)*sqrt(abs(d.y)));}
vec3 sky(vec3 d,float l){return textureLod(uSky,skyUV(normalize(d)),l).rgb;}
`;
const VQ=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}`;

// sky, clouds and island baked once per time of day
const FSKYBAKE=HEAD+`in vec2 v;out vec4 o;uniform vec3 uSun,uSunC,uHor,uZen,uLand;uniform float uCov,uSeed;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
const mat2 R=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=R*p*2.03+11.3;a*=.5;}return s;}
float dens(vec2 p){vec2 w=vec2(fbm(p*.7+uSeed),fbm(p*.7+7.7+uSeed));return smoothstep(uCov,uCov+.3,fbm(p*vec2(.9,1.25)+w*1.5));}
float ridge(float a,float s,float k){float r=0.,m=.5;float x=a*s+k;for(int i=0;i<6;i++){r+=m*(1.-abs(n(vec2(x,k))*2.-1.));x=x*2.07+3.1;m*=.5;}return r;}
void main(){
  float az=(v.x-.5)*6.2831853,e=(v.y-.5)*2.,y=sign(e)*e*e,c=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(az)*c,y,sin(az)*c);
  float sd=max(dot(d,uSun),0.),yy=max(y,0.);
  vec3 col=mix(uHor,uZen,1.-exp(-yy*3.6));
  float hs=max(dot(normalize(vec2(d.x,d.z)),normalize(uSun.xz)),0.);
  col=mix(col,uHor*1.05+uSunC*.05,exp(-yy*9.)*(.35+.5*hs*hs));
  col+=uSunC*(.045*pow(sd,5.)+.16*pow(sd,40.)+.9*pow(sd,420.));
  if(y>.004){
    vec2 p=d.xz/(yy+.16)*1.05;float a=dens(p);vec2 sdv=normalize(uSun.xz)*.16;
    float sh=dens(p+sdv)*.55+dens(p+sdv*2.3)*.45;
    float f=smoothstep(.0,.16,y);
    vec3 lit=uSunC*(.27*exp(-sh*2.4)+.035)+uZen*.45+uHor*.16;lit+=uSunC*pow(sd,9.)*.55*exp(-a*2.6);
    col=mix(col,lit,a*f*.92);
    vec2 q=d.xz/(yy+.09)*vec2(.35,1.1);q=R*q;float ci=smoothstep(.48,.85,fbm(q+vec2(fbm(q*2.),0.)*.8+uSeed*3.));
    col=mix(col,uSunC*(.20+.28*pow(sd,5.))+uHor*.3,ci*.32*smoothstep(.02,.25,y)*(1.-a));
  }
  // jagged green island on the shore side, layered into haze
  float sideA=az+1.45; // 0 = straight at the beach
  for(int i=0;i<3;i++){float fi=float(i);
    float eb=(sideA-.15+fi*.22)/(1.05-fi*.22);eb*=eb;float env=exp(-min(eb*eb,60.));
    float h=(ridge(az,2.2+fi*1.3,3.7+fi*9.1)-.36)*(.30-fi*.075)*env;
    float m=smoothstep(.0,.0022,h-y)*step(-.002,y);
    float t=y/max(h,.001),sl=ridge(az+y*.6,9.+fi*4.,1.+fi*5.);
    vec3 g=uLand*(.35+.75*sl)*(uSunC*.22+uZen*.55+.05);
    g=mix(g,uHor*.92+uZen*.12,clamp((.80-fi*.24)+.22*(1.-t),0.,1.));
    col=mix(col,g,m);
  }
  if(y<0.)col=mix(uHor*.8,uZen*.22,1.-exp(y*7.));
  o=vec4(ok(col,uHor),1.);}`;

const FSKY=HEAD+SKYFN+`in vec2 v;out vec4 o;uniform mat3 uCam;uniform vec2 uTan;
void main(){vec3 d=normalize(uCam*vec3((v*2.-1.)*uTan,-1.));vec3 c=sky(d,0.);float s=dot(d,uSun);
  c+=uSunC*(28.*smoothstep(.99985,.99996,s)+3.*pow(max(s,0.),2600.));o=vec4(c,1.);}`;

// the wave: a baked overturning surface, blended between a soft and a hollow version
const VWAVE=HEAD+`
layout(location=0)in float aU;layout(location=1)in vec4 aP;layout(location=2)in vec3 aNA;layout(location=3)in vec3 aNB;layout(location=4)in vec4 aA;layout(location=5)in vec4 aB;layout(location=6)in float aR;
uniform mat4 uVP;uniform vec3 uEye;uniform float uH,uHol,uMix,uAmp,uXc,uLab,uT;uniform sampler2D uTex;
out vec3 P,N;out vec2 L;out vec4 A;out float R,U;
void main(){
  vec2 q=mix(aP.zw,aP.xy,uMix);vec3 n=mix(aNB,aNA,uMix);n/=max(length(n),1e-3);A=mix(aB,aA,uMix);
  float x=aU*uH;L=vec2(x+uXc,A.z*uH+uLab);
  float y=q.y*uH*uAmp;n=vec3(n.x*uAmp,n.y+(1.-uAmp)*.02,n.z*uAmp);n/=max(length(n),1e-3);
  // living water: long swell and slow bumps carried by the flow
  float far=smoothstep(1.5,9.,abs(q.x))*smoothstep(44.,30.,abs(q.x));
  y+=far*(.22*sin(L.x*.0429515+L.y*.0859029+uT*.85)+.15*sin(L.x*-.1104466+L.y*.1288544+1.7+uT*1.15)+.07*sin(L.x*.3067962+L.y*.2270291+uT*1.7));
  { // tilt the light with the swell
   float a=L.x*.0429515+L.y*.0859029+uT*.85,b=L.x*-.1104466+L.y*.1288544+1.7+uT*1.15,c=L.x*.3067962+L.y*.2270291+uT*1.7;
   vec2 d=.22*cos(a)*vec2(.0429515,.0859029)+.15*cos(b)*vec2(-.1104466,.1288544)+.07*cos(c)*vec2(.3067962,.2270291);n=normalize(n+far*vec3(-d.x,0.,d.y));}
  float b=textureLod(uTex,L*vec2(1./64.,1./64.),2.).a-.5;vec3 p=vec3(x,y,-q.x*uH)+n*b*uH*.06*(1.-far)*smoothstep(1.2,.2,abs(q.y-.45));
  // ragged lip
  float lip=smoothstep(9.8,11.3,aR)*smoothstep(13.4,12.,aR)*smoothstep(2.,-.4,aU)*uHol;
  p+=vec3(0.,1.,-.6)*lip*(textureLod(uTex,vec2(L.x/16.,uT*.05),0.).a-.5)*uH*.17;
  P=p;N=n;R=aR;U=aU;gl_Position=uVP*vec4(p,1.);}`;

const FWAVE=HEAD+SKYFN+`
in vec3 P,N;in vec2 L;in vec4 A;in float R,U;out vec4 o;
uniform vec3 uEye,uAbs,uSca,uBody;uniform float uH,uT,uHol,uAmp,uWet,uForm;uniform sampler2D uTex;
void main(){
  vec3 V=uEye-P;float D=length(V);V/=D;vec3 n0=N/max(length(N),1e-3);
  float Tk=max(A.x,0.)*uH*uAmp,ao=mix(1.,clamp(A.y,0.,1.),uAmp),fm=A.w,yy=P.y/uH;
  // ripples ride with the water, stretched along the flow where the face is steep
  float face=smoothstep(.95,.35,n0.y);
  vec2 u1=L/16.+uT*vec2(.007,.005),u2=L.yx/vec2(6.4,8.)-uT*vec2(.011,.014),u3=L/2.+uT*vec2(-.03,.024);
  
  vec2 r=mix(texture(uTex,u1).xy,texture(uTex,u1*vec2(1.,.25)+.11).xy,face)-.5;r=r*.62+(mix(texture(uTex,u2.yx+.37).xy,texture(uTex,u2.yx*vec2(2.,.4)).xy,face)-.5)*.44;
  float dl=exp(-D*.035);r+=(texture(uTex,u3).xy-.5)*.34*dl;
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
  vec3 rs=sky(Rv,1.2+smoothstep(10.,300.,D)*2.5);
  vec3 inner=body*1.25+uSca*uSunC*exp(-uAbs*uH*.30)*.20;
  float open=smoothstep(.12,.72,ao)*smoothstep(-.35,.12,up);
  c=mix(c,mix(inner,rs,open),F);
  float sun=exp(-Tk*2.6),sp=max(dot(reflect(-V,n),S),0.);
  c+=uSunC*sun*(pow(sp,900.)*15.+pow(sp,140.)*.45)*(.25+F*3.);
  // foam: lace, whitewater and the broken lip
  vec4 f1=texture(uTex,L/8.),f2=texture(uTex,L/vec2(3.2,3.2)+.21),big=texture(uTex,L/64.+.13);
  vec4 f3=texture(uTex,L/.8+.4);float near=exp(-D*.16);float lace=f1.b*.60+f2.b*.40+(f3.b-.35)*.30*near;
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
  // air
  float hz=1.-exp(-pow(D/1100.,1.35));vec3 hd=-V;hd.y=max(hd.y,.012);c=mix(c,sky(hd,3.),hz);
  o=vec4(ok(c,uBody),1.);}`;

// surfer and board, one smooth signed distance body
const FMAN=HEAD+SKYFN+`in vec2 v;out vec4 o;uniform mat3 uCam;uniform vec2 uTan,uDep;uniform float uPxA;uniform vec3 uEye,uC,uF,uNn,uRr,uLit,uAmb,uBnc;uniform vec4 A[16],B[16];uniform vec3 uBox;
float cap(vec3 p,vec4 a,vec4 b){vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);return length(pa-ba*h)-mix(a.w,b.w,h);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float board(vec3 p){vec3 q=p-uC;vec3 l=vec3(dot(q,uF),dot(q,uNn),dot(q,uRr));float x=l.x/.95;
  l.y-=.075*x*x*(x>0.?1.5:.55)-.0;float w=.262*pow(max(1.-pow(abs(x+.06),2.5),0.),.62)*(x>0.?1.-.18*x*x:1.);
  vec2 d=vec2(abs(l.z)-w+.02,abs(l.y)-.012);return max((length(max(d,0.))+min(max(d.x,d.y),0.)-.02),abs(l.x)-.94)*.8;}
float body(vec3 p){float d=1e3;for(int i=0;i<16;i++)d=sm(d,cap(p,A[i],B[i]),i==14?.012:.045);return d;}
float map(vec3 p){return min(body(p),board(p));}
void main(){
  vec3 rd=normalize(uCam*vec3((v*2.-1.)*uTan,-1.));vec3 oc=uEye-uBox;float b=dot(oc,rd),c=dot(oc,oc)-2.4,h=b*b-c;if(h<0.)discard;
  h=sqrt(h);float t=max(-b-h,.05),e=-b+h,d=1.,m=1e3,tm=t,al8=1.;for(int i=0;i<56;i++){d=map(uEye+rd*t);if(d/t<m){m=d/t;tm=t;}if(d<.0009*t||t>e)break;t+=d;}
  if(d>.0009*t||t>e){al8=1.-m/(uPxA*1.1);if(!(al8>.1&&al8<=1.))discard;t=tm;} // soft pixel at the outline
  vec3 p=uEye+rd*t;vec2 k=vec2(1,-1)*.0025;
  vec3 n=k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx);n=dot(n,n)>1e-14?normalize(n):-rd;
  float bd=board(p),by=body(p);vec3 al;float gl;
  if(bd<by){vec3 q=p-uC;float x=dot(q,uF),z=dot(q,uRr);al=vec3(.93,.90,.82);al=mix(al,vec3(.05,.23,.34),smoothstep(.012,.0,abs(abs(z)-.10+x*.03)-.018)*step(x,.7));al=mix(al,vec3(.95,.42,.20),smoothstep(-.62,-.64,x));al=mix(al,al*.35,smoothstep(.006,.003,abs(z)));gl=.75;}
  else{int id=0;float mm=1e3;for(int i=0;i<16;i++){float f=cap(p,A[i],B[i]);if(f<mm){mm=f;id=i;}}
    al=vec3(.022,.030,.042);gl=.45;                       // wetsuit
    if(id==1||id==3||id==6)al=vec3(.030,.052,.075);
    if(id==5||id==8||id==11||id==14){al=vec3(.56,.32,.20);gl=.3;} // hands, feet, neck and face
    if(id==2){al=vec3(.56,.32,.20);gl=.3;}
    if(id==12){al=vec3(.10,.055,.03);gl=.6;}}
  float nl=clamp(dot(n,uSun),0.,1.),wr=clamp(dot(n,uSun)*.6+.4,0.,1.),fr=pow(1.-clamp(dot(n,-rd),0.,1.),4.);
  float ao=clamp(map(p+n*.09)/.09,.25,1.);
  vec3 col=al*(uLit*(nl*.95+wr*.12)+uAmb*(.5+.5*n.y)*ao+uBnc*(.55-.45*n.y)*ao);
  vec3 r=reflect(rd,n);col+=gl*(uLit*(pow(max(dot(r,uSun),0.),70.)*2.2)+uAmb*fr*.45*ao);
  col+=uLit*fr*pow(clamp(dot(rd,uSun),0.,1.),2.)*.42;     // sun wrapping round the edges
  float zv=t*dot(rd,-uCam[2]);gl_FragDepth=clamp((uDep.x*-zv+uDep.y)/zv*.5+.5,0.,1.);
  o=vec4(ok(col,al*.2),al8);}`;

// spray, mist and boil: positions come from the seed and the clock
const VPART=HEAD+`layout(location=0)in vec4 aS;layout(location=1)in vec4 aD;uniform mat4 uVP;uniform vec3 uEye;uniform float uH,uT,uHol,uVp,uPx,uKind,uAmp,uCurl;out vec4 C;out float Q;
void main(){vec3 p;float a,s;Q=aS.w*61.;
 if(uKind>.5){p=aS.xyz;s=aS.w;a=aD.x;Q=aD.y;C=vec4(1.,1.,1.,a);}
 else{float k=aD.x,life=mix(1.1,2.6,aS.z);float ag=fract(uT/life+aS.w),t=ag*life;float g=aS.x,h=aS.y;
  if(k<.34){ // the lip exploding on the flats
    float u=-2.05-pow(g,1.6)*6.;p=vec3(u*uH-uVp*t*.55,0.,-(1.35+.5*h)*uH);p.y=.1+t*(2.6+5.2*aD.y*uH/3.6)-4.9*t*t*.8;p.z-=(aD.z-.3)*3.2*t;p.x+=(aD.w-.5)*3.*t;s=.35+1.5*ag;a=.40*(1.-ag)*smoothstep(0.,.08,ag)*uHol;}
  else if(k<.56){ // offshore wind peeling mist off the crest
    float u=mix(-4.,3.2,g);p=vec3(u*uH-uVp*t*.25,uH*(1.02+.02*h)+t*(1.3+1.6*aD.y)-t*t*.7,.1*uH+t*(3.5+4.*aD.z));s=.3+1.9*ag;a=.13*(1.-ag)*smoothstep(0.,.1,ag)*smoothstep(3.4,.5,u);}
  else if(k<.88){ // whitewater boil behind the curl
    float so=1.-uHol,u=mix(-6.2,-1.2,so)-g*g*22.;float mh=mix(.78,.3,clamp((-u-5.)/18.,0.,1.));p=vec3(u*uH,uH*mh*(.25+.85*h)+sin(ag*3.14)*uH*.16,-(1.5*(1.-h*.75)+.5*aD.z)*uH);s=uH*(.26+.28*aD.y);a=.5*sin(ag*3.14)*smoothstep(26.,8.,-u);}
  else{ // breath of the barrel, drifting out past you
    p=vec3((-5.6+4.6*ag*aD.y)*uH,uH*(.25+.5*h),-(.15+.8*aD.z)*uH);s=.5+1.6*ag;a=.085*(1.-ag)*smoothstep(0.,.2,ag)*uHol*smoothstep(3.,9.,length(p-uEye));}
  p.y*=mix(.4,1.,uAmp);C=vec4(1.,1.,1.,a*uCurl);}
 vec3 e=p-uEye;float D=length(e);C.a*=smoothstep(.5,2.6,D);gl_Position=uVP*vec4(p,1.);gl_PointSize=min(uPx*s/max(gl_Position.w,.1),420.);
 C.rgb=normalize(e);}`;
const FPART=HEAD+SKYFN+`in vec4 C;in float Q;out vec4 o;uniform sampler2D uTex;uniform float uT;uniform vec3 uLit;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float n=texture(uTex,gl_PointCoord*.23+vec2(Q*.37,Q*.71)).a,n2=texture(uTex,gl_PointCoord*.42+vec2(Q*.11,Q*.53)).a;
 float a=C.a*smoothstep(1.,.05,r+(n-.5)*1.3)*exp(-r*2.2)*(.4+1.3*n2);if(a<.004)discard;float f=clamp(dot(C.rgb,uSun),0.,1.);
 vec3 c=uLit*(.30+.55*f*f+1.3*pow(f,14.))+uZen*.42+uHor*.34;a=clamp(a,0.,1.);o=vec4(ok(c,vec3(0.))*a,a);}`;
const VRIB=HEAD+`layout(location=0)in vec4 aS;layout(location=1)in vec2 aD;uniform mat4 uVP;out vec2 W;out float E;out vec3 P;void main(){W=aD;E=aS.w;P=aS.xyz;gl_Position=uVP*vec4(aS.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}`;
const FRIB=HEAD+SKYFN+`in vec2 W;in float E;in vec3 P;out vec4 o;uniform sampler2D uTex;uniform vec3 uLit;uniform float uAl;
void main(){float s=abs(E),f=texture(uTex,vec2(W.x*.33,E*.4+W.y*.05)).b*.6+texture(uTex,vec2(W.x*.9,E*.9)).b*.4;float core=smoothstep(1.,.3,s)*(1.-W.y),ed=smoothstep(.55,.85,s)*smoothstep(1.,.88,s);if(s>1.||W.y>1.)discard;
 float a=smoothstep(.62-.42*core-.2*ed,1.05-.3*core,f+.22)*pow(clamp(1.-W.y,0.,1.),1.6)*smoothstep(1.,.75,s)*uAl;vec3 c=uLit*.42+uZen*.5+uHor*.42;a=ok1(clamp(a,0.,1.),0.);o=vec4(c*a,a);}`;

// what you see when it holds you under
const FUNDER=HEAD+SKYFN+`in vec2 v;out vec4 o;uniform float uT,uA,uAsp;uniform vec3 uAbs;uniform sampler2D uTex;
void main(){vec2 p=(v-.5)*vec2(uAsp,1.)*2.;float r=(1.-uA)*(1.-uA)*2.4*sin(uT*.9)+.12*sin(uT*.4);p=mat2(cos(r),sin(r),-sin(r),cos(r))*p;
 float up=p.y+.9;vec2 s=vec2(.2,2.6);vec2 d=p-s;float an=atan(d.x,-d.y);
 float ray=texture(uTex,vec2(an*.55+uT*.010,.2+uT*.006)).a*texture(uTex,vec2(an*1.3-uT*.013,.7)).a;ray=smoothstep(.17,.42,ray);
 float dep=mix(16.,3.,clamp(up*.5+.05,0.,1.))*mix(1.35,.55,uA);
 vec3 w=exp(-uAbs*dep*1.5);vec3 c=(uZen*.5+uSunC*.13)*w;
 c+=uSunC*w*ray*exp(-length(d)*.42)*.95;
 vec2 sf=p/(max(1.55-p.y,.12));float ca=texture(uTex,sf*.22+uT*.02).b*texture(uTex,sf*.31-uT*.017+.3).b;c+=uSunC*w*smoothstep(.25,.7,ca)*smoothstep(-.1,1.2,p.y)*1.6;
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
 s=ok(s,texture(uSrc,p+vec2(.004)).rgb);s+=ok(texture(uBl,p).rgb,vec3(0.))*.16+ok(texture(uRay,p).rgb,vec3(0.));s=ok(s,vec3(.1))*uExp;
 s*=1.-.42*smoothstep(.25,.95,length(c*vec2(min(as,1.15),1.))*1.25);
 s=aces(s*.92);s=pow(s,vec3(1./2.2));float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,1.10);s=mix(s,s*vec3(1.03,1.,.965),uWarm);s=mix(s,s*s*(3.-2.*s),.22);
 s+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5)-.5)/170.;
 o=vec4(s*uFade,1.);}`;
