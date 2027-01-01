/* ================= spray and standing foam =================
   SPRAY.atlas paints sixteen pictures of torn water: fans of strands and beads, loose droplets, and billows.
   Every bit of spray in the game is one of those, turned to fly the way it is moving, stretched by its speed and worn away with age.
   The standing foam is the wave's own surface drawn again in layers, each a little further out and a little more broken,
   which gives whitewater real height and the lip a ragged edge. */
const SPRAY=(()=>{
const Z=1024,C=4,Q=Z/C;
function atlas(){let s=4211;const R=()=>(s=(s*16807)%2147483647)/2147483647,r=(a,b)=>a+(b-a)*R();const W=new Float32Array(Z*Z),M=new Float32Array(Z*Z),E=new Float32Array(Z*Z),H=new Float32Array(Z*Z);
  for(let t=0;t<C*C;t++){const ox=(t%C)*Q,oy=(t/C|0)*Q,px=v=>(v*.5+.5)*Q;
    // one round bead: cover, its own moment to vanish, and a domed height
    const bead=(x,y,d,life,el=1,an=0)=>{const X=px(x),Y=px(y),k=d*Q*.5,m=Math.ceil(k*el+2),ca=Math.cos(an),sa=Math.sin(an);if(hypot(x,y)+d>.97)return;for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){const a=floor(X)+i,b=floor(Y)+j;if(a<1||b<1||a>=Q-1||b>=Q-1)continue;const ux=a+.5-X,uy=b+.5-Y,g=hypot((ux*ca+uy*sa)/el,-ux*sa+uy*ca),c=cl(k-g+.5)*min(1,k*1.6);if(c<=0)continue;const o=(oy+b)*Z+ox+a;if(c>W[o]){W[o]=c;E[o]=life}H[o]=max(H[o],c*sqrt(max(0,1-(g/(k+.5))**2)))}};
    const haze=(x,y,d,a)=>{const X=px(x),Y=px(y),k=d*Q*.5,m=Math.ceil(k*2.2);for(let j=-m;j<=m;j+=1)for(let i=-m;i<=m;i+=1){const u=floor(X)+i,b=floor(Y)+j;if(u<1||b<1||u>=Q-1||b>=Q-1)continue;const e=cl(1.06-hypot((u+.5)/Q*2-1,(b+.5)/Q*2-1))*6;M[(oy+b)*Z+ox+u]+=a*exp(-(i*i+j*j)/(k*k))*min(1,e)}};
    if(t<8){ // a torn sheet: a net of water with holes in it, thick at the foot, thinning and breaking into drops as it spreads
      const G=9,pt=[],sd=r(0,9),nA=r(.5,.85);for(let k=0;k<(G+2)*(G+2);k++)pt.push(R(),R(),R());const fx=r(1.5,3),fy=r(1,2.2),lean=r(-.35,.35),B=8,bl=new Float32Array((B+2)*(B+2)).map(()=>R());
      const vn=(x,y)=>{x=cl(x,0,B-.01);y=cl(y,0,B-.01);const a=floor(x),b=floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v),q=(i,j)=>bl[(b+j)*(B+2)+a+i];return lerp(lerp(q(0,0),q(1,0),U),lerp(q(0,1),q(1,1),U),V)};
      for(let b=1;b<Q-1;b++)for(let a=1;a<Q-1;a++){const x0=(a+.5)/Q*2-1,y=(b+.5)/Q*2-1,g=(y+.93)/1.75,x=(x0-lean*g*g)+.13*sin(y*5+sd)+.05*sin(y*13+x0*7+sd*2);if(g<0||g>1.02)continue;
        const sp=.20+nA*Math.pow(g,.8),e=x/sp,big=vn((x0+1)*4,(y+1)*4),edge=1.15-abs(e)-g*.55+(big-.5)*1.25;if(edge<=0)continue;
        // distance to the borders between random cells gives the strands of the net
        const X=cl(e*.5+.5,0,.999)*G*fx/2+.5,Y=g*G*fy/2+.5,cx=floor(X),cy=floor(Y);let d1=9,d2=9,id=0;for(let q=-1;q<2;q++)for(let w=-1;w<2;w++){const k=(((cy+q+G)%G)*(G+2)+(cx+w+G)%G)*3,dd=hypot(cx+w+pt[k]-X,cy+q+pt[k+1]-Y);if(dd<d1){d2=d1;d1=dd;id=pt[k+2]}else if(dd<d2)d2=dd}
        const th=.25*(1-g*.8)*min(1,edge*1.6)*(.35+1.1*id)+.20*max(0,.25-g),c=cl((th-(d2-d1))*9)*cl(edge*5)*cl(g*14);const film=cl(edge)*(1-g)*.34*cl(g*9);const o=(oy+b)*Z+ox+a;W[o]=max(W[o],max(c,film*(id>.35?1:.3)));E[o]=cl(.66-g*.42+(id-.5)*.34-(1-cl(edge*2))*.25);H[o]=max(H[o],c*.55*cl(1-(d2-d1)/max(th,.01))+film);M[o]+=cl(edge*.9)*(1-g)*.42*cl(g*7)*cl((1-hypot(x0,y))*5)}
      for(let i=0;i<330;i++){const g=Math.pow(R(),.55)*1.8,sw=.12+nA*.62*g,x=(R()+R()+R()-1.5)*sw+lean*g*g*.33;bead(x,-.93+g,.0045+.022*Math.pow(R(),4.5),r(.1,1),r(1,1.9),PI/2+r(-.4,.4))}}
    else if(t<12){ // loose droplets in their own mist
      for(let i=0;i<300;i++){const a=r(0,6.283),g=Math.pow(R(),.75)*.92;bead(cos(a)*g,sin(a)*g,.0045+.021*Math.pow(R(),5),r(.05,1),1.5,PI/2)}for(let i=0;i<14;i++){const a=r(0,6.283),g=R()*.5;haze(cos(a)*g,sin(a)*g,r(.2,.4),.085)}}
    else{ // a billow: lumps upon lumps, ragged at the rim, with droplets coming off it
      const B=40,bl=new Float32Array((B+1)*(B+1)).map(()=>R()),vn=(x,y)=>{x=((x%B)+B)%B;y=((y%B)+B)%B;const a=floor(x),b=floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v),q=(i,j)=>bl[(b+j)*(B+1)+a+i];return lerp(lerp(q(0,0),q(1,0),U),lerp(q(0,1),q(1,1),U),V)},sq=r(.8,1.25);
      for(let b=1;b<Q-1;b++)for(let a=1;a<Q-1;a++){const x=(a+.5)/Q*2-1,y=(b+.5)/Q*2-1,X=x+.16*(vn(x*3+9,y*3)-.5),Y=y+.16*(vn(x*3,y*3+21)-.5);let f=0,m=.5,k=3.1;for(let o=0;o<5;o++){f+=m*(1-abs(vn(X*k+o*7.3,Y*k+o*3.1)*2-1));m*=.52;k*=2.05}const g=hypot(x*sq,y/sq),h=1.02-g*1.42+(f-.62)*1.35,o=(oy+b)*Z+ox+a;H[o]=cl(h*.75+(f-.55)*.5);M[o]=cl(h*1.9)*cl((1-hypot(x,y))*3.2)}
      for(let i=0;i<90;i++){const a=r(0,6.283),g=r(.45,.93);bead(cos(a)*g,sin(a)*g,.006+.018*Math.pow(R(),3),r(.1,.9))}}}
  const d=new Uint8Array(Z*Z*4);for(let i=0;i<Z*Z;i++){d[i*4]=W[i]*255;d[i*4+1]=min(1,M[i])*255;d[i*4+2]=cl(E[i])*255;d[i*4+3]=H[i]*255}return STAGE.picture({data:d,width:Z,height:Z})}
// a square per bit of spray
const quad=(data,live)=>{const g=STAGE.packed(data,{iP:4,iV:4,iD:4},null,{inst:1,live}),b=g.buf;g.setAttribute('aC',new THREE.BufferAttribute(new Float32Array([-1,-1,1,-1,1,1,-1,1]),2));g.setIndex([0,1,2,0,2,3]);g.buf=b;return g};
// layers of the wave's surface, outermost first so the hidden ones cost little
const LAY=12;function layers(ME){for(const k in ME){const M=ME[k],ix=[];for(let a=0;a<NU-1;a++){if(US[a]<-30||US[a]>3.4)continue;for(let b=0;b<NP-1;b++){const i=a*NP+b,f=max(M.hi.foam[i],M.lo.foam[i],M.hi.foam[i+1],M.hi.foam[i+NP],M.lo.foam[i+NP]);if(TS[b]>6&&TS[b]<22&&(f>.16||TS[b]>10.2&&TS[b]<12.9))ix.push(i,i+1,i+NP,i+1,i+NP+1,i+NP)}}
  const g=new THREE.InstancedBufferGeometry();for(const n in M.geo.attributes)g.setAttribute(n,M.geo.attributes[n]);g.setAttribute('iL',new THREE.InstancedBufferAttribute(new Float32Array(LAY).map((_,i)=>(LAY-i-.35)/LAY),1));g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));g.instanceCount=LAY;M.foam=g}}
return{atlas,quad,layers,LAY}})();

// uKind 0: spray that the wave itself throws, placed by the clock. 1: bits followed one at a time by the game
const VPART=HEAD+`in vec2 aC;in vec4 iP,iV,iD;uniform mat4 uVP;uniform vec3 uEye,uMe;uniform float uH,uT,uHol,uVp,uKind,uAmp,uCurl;out vec2 Uv;out vec3 Dr;out vec4 K;out vec2 Ax;
void main(){vec3 p,v;float s,a,age,soft,tile,st=1.;float q=iV.w;
 if(uKind>.5){p=iP.xyz;s=iP.w;v=iV.xyz;a=iD.x;age=iD.y;soft=iD.z;tile=iD.w;}
 else{float k=iV.x,life=mix(1.1,2.6,iP.z);age=fract(uT/life+iP.w);float t=age*life,g=iP.x,h=iP.y;q=iV.w*61.;
  if(k<.42){ // the lip exploding on the flats: heavy fans low down, billows behind them
    float f=step(k,.20),u=-2.05-pow(g,1.6)*6.,up=(f>.5?3.4:2.2)+5.4*iV.y*uH/3.6;v=vec3((iV.w-.5)*3.4-uVp*.5,up-7.8*t,-(iV.z-.3)*(f>.5?4.6:3.));
    p=vec3(u*uH-uVp*t*.5+(iV.w-.5)*3.4*t,.05+t*up-3.9*t*t,-(1.35+.5*h)*uH-(iV.z-.3)*(f>.5?4.6:3.)*t);s=(f>.5?.30+.70*age:.42+1.25*age)*mix(.75,1.25,fract(q*7.))*sqrt(uH/3.);a=(f>.5?.85:.60)*(1.-age*age)*smoothstep(0.,.07,age)*uHol;soft=f>.5?.10:.9;tile=f>.5?floor(fract(q)*8.):12.+floor(fract(q)*4.);}
  else if(k<.64){ // wind tearing the top off the crest
    float u=mix(-4.2,3.,g);v=vec3(-uVp*.3,1.5+1.7*iV.y-1.5*t,4.+4.*iV.z);p=vec3(u*uH-uVp*t*.25,uH*(1.02+.02*h)+t*(1.5+1.7*iV.y)-t*t*.75,.1*uH+t*v.z);s=.22+.95*age;a=.50*(1.-age)*smoothstep(0.,.08,age)*smoothstep(3.2,.4,u);soft=.45;tile=8.+floor(fract(q)*4.);st=1.6;}
  else if(k<.90){ // whitewater jumping behind the curl
    float so=1.-uHol,u=mix(-5.8,-1.2,so)-g*g*22.,mh=mix(.78,.3,clamp((-u-5.)/18.,0.,1.)),f=step(k,.80),up=2.+3.*iV.y;v=vec3(-uVp*.3,up-8.*t,-1.5+3.*iV.z);
    p=vec3(u*uH-uVp*.25*t,uH*mh*(.12+.80*h)+t*up-4.*t*t,-(1.5*(1.-h*.75)+.5*iV.z)*uH);s=uH*(f>.5?.10+.16*age:.16+.18*age);a=(f>.5?.9:.5)*(1.-age)*smoothstep(0.,.1,age)*smoothstep(26.,8.,-u);soft=f>.5?.08:.85;tile=f>.5?floor(fract(q)*8.):12.+floor(fract(q)*4.);}
  else{ // breath of the barrel, drifting out past you
    v=vec3(3.,.2,0.);p=vec3((-5.6+4.6*age*iV.y)*uH,uH*(.25+.5*h),-(.15+.8*iV.z)*uH);s=.5+1.5*age;a=.16*(1.-age)*smoothstep(0.,.2,age)*uHol*smoothstep(3.,9.,length(p-uEye));soft=.7;tile=8.+floor(fract(q)*4.);}
  p.y*=mix(.4,1.,uAmp);vec3 sg=uMe-uEye;float sk=clamp(dot(p-uEye,sg)/dot(sg,sg),0.,1.05);a*=mix(1.,smoothstep(.5,2.4,length(p-uEye-sg*sk)-s*.6),step(-500.,uMe.y));a*=uCurl;}
 vec3 e=p-uEye;float D=length(e);e/=max(D,.01);if(tile<7.5&&s>D*.17)tile=8.+mod(tile,4.);a*=mix(1.,.55,smoothstep(.2,.6,s/max(D,.1)));a*=smoothstep(.45,2.,D-s*.5);
 // its up is the way it flies, as seen from here
 vec3 w=v-e*dot(v,e);float wl=length(w);float sp=fract(q*3.7)*6.2832;vec3 up=wl>.25?w/wl:vec3(0.,1.,0.);if(tile>11.5||wl<=.25){vec3 r0=normalize(cross(e,vec3(0.,1.,.01))),u0=cross(r0,e);up=normalize(u0*cos(sp)+r0*sin(sp));}
 up=normalize(up+normalize(cross(e,up))*(fract(q*5.3)-.5)*.9);vec3 rt=normalize(cross(e,up));float lng=tile>11.5?1.:1.+min(wl*.022*st/max(s,.05),.9);vec3 c=p+rt*aC.x*s*(tile<7.5?.8:1.)+up*(aC.y*s*lng+(tile<7.5?s*lng*.7:0.));
 if(mod(floor(q*13.),2.)>.5)Uv=vec2(-aC.x,aC.y);else Uv=aC;Uv=(Uv*.485+.5+vec2(mod(tile,4.),floor(tile/4.+.01)))/4.;
 Dr=e;K=vec4(a,age,soft,q);vec3 ry=vec3(dot(uMe-uMe,e),0.,0.);Ax=vec2(up.y,rt.y)*(mod(floor(q*13.),2.)>.5?vec2(1.,-1.):vec2(1.));
 gl_Position=uVP*vec4(c,1.);if(a<.004||D<.3)gl_Position=vec4(2.,2.,2.,1.);
 else{vec4 z=uVP*vec4(c-e*min(s*.8,D*.4),1.);gl_Position.z=z.z/z.w*gl_Position.w;}}`; // lean toward the eye, so nothing is sliced by the water it came from
const FPART=HEAD+SKYFN+`in vec2 Uv;in vec3 Dr;in vec4 K;in vec2 Ax;out vec4 o;uniform sampler2D uAt,uTex;uniform vec3 uLit;
void main(){vec4 t=texture(uAt,Uv);float n=texture(uTex,Uv*1.3+K.w*.37).a;
 // beads go out one by one, mist thins through its own texture
 float w=t.r*smoothstep(K.y-.12,K.y+.06,t.b+.10),m=t.g*smoothstep(.10+.75*K.y,.55+.75*K.y,n*.75+t.g*.75);float a=clamp(w*(1.-K.z*.35)+m*mix(.30,.95,K.z),0.,1.)*K.x;if(a<.006)discard;
 vec2 d=vec2(.0035,0.);float hx=texture(uAt,Uv+d).a-texture(uAt,Uv-d).a,hy=texture(uAt,Uv+d.yx).a-texture(uAt,Uv-d.yx).a; // lit from above, by the slope of the heap
 float up=clamp(.5-(hy*Ax.x+hx*Ax.y)*1.1+.18*(t.a-.4),0.,1.),f=clamp(dot(Dr,uSun),0.,1.),thin=1.-a*.6;
 vec3 c=uLit*(.16+.42*up+.50*f*f*thin+1.5*pow(f,12.)*thin)+mix(uHor*.30+uZen*.10,uZen*.62+uHor*.42,up);o=vec4(ok(c,vec3(0.))*a,a);}`;

// standing foam
const VSHELL=VWAVE.replace('layout(location=0)in float aU','in float iL;layout(location=0)in float aU').replace('out float R,U;','out float R,U,H,Lp,Th;').replace('P=p;N=n;',`
  float fl=smoothstep(.22,.85,A.w)*smoothstep(-29.,-16.,aU);Lp=smoothstep(10.5,11.3,aR)*smoothstep(12.7,11.9,aR)*smoothstep(1.3,-.9,aU)*smoothstep(-16.,-6.,aU)*mix(.35,1.,uHol);
  Th=max(fl*min(.115*uH,.50),Lp*min(.034*uH,.17))*uAmp;H=iL;p+=n*iL*Th+vec3(0.,-.55,0.)*Lp*iL*Th;P=p;N=n;`);
const FSHELL=FWAVE.slice(0,FWAVE.indexOf('void main(){')).replace('in float R,U;','in float R,U,H,Lp,Th;')+`
float heap(vec2 l,out vec4 a,out vec4 b){a=texture(uTex,l/5.2+uT*vec2(.010,.016));b=texture(uTex,l/2.1-uT*vec2(.021,.012)+a.xy*.05);vec4 c=texture(uTex,l/17.+.3);return (c.a-.5)*.75+.5+((1.-a.b*1.25)-.62)*.55+((1.-b.b*1.2)-.62)*.34;}
void main(){if(Th<.006)discard;vec3 V=uEye-P;float D=length(V);V/=D;vec3 n0=normalize(N);vec4 f1,f2;float h=heap(L,f1,f2);
 // whitewater piles up in lumps, the lip pulls out into strands
 float m=clamp(A.w+(texture(uTex,L/64.+.13).a-.5)*.5,0.,1.1),hp=smoothstep(.12,.98,h)*smoothstep(.18,.75,m);
 vec2 lw=vec2(L.x+.35*(texture(uTex,L/9.).a-.5),L.y);float s1=texture(uTex,vec2(lw.x/3.3,L.y/26.+uT*.02)).a,s2=texture(uTex,vec2(lw.x/.85+.4,L.y/5.)).b,s3=texture(uTex,vec2(lw.x/.55,L.y/7.)+.3).a;
 float hs=clamp((s1-.36)*1.9+(s3-.5)*1.1+(s2-.30)*.7,0.,1.)*smoothstep(0.,.5,Lp);
 // the layers are dithered into one another so they never show as steps
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;float Hj=H+ig/12.;
 float k=max(hp,hs),w=max(fwidth(k),.05),gz=smoothstep(.10,.42,abs(dot(n0,V))),a=clamp((k-Hj)/w+.5,0.,1.)*mix(1.,gz,smoothstep(.05,.5,Lp));if(a<.05)discard;
 float Tk=max(A.x,0.)*uH*uAmp,ao=mix(1.,clamp(A.y,0.,1.),uAmp),dig=smoothstep(.0,.9,H/max(k,.08))*.35+.65*smoothstep(.04,.80,H);
 vec3 tx=vec3(1.,0.,0.)-n0*n0.x;tx/=max(length(tx),1e-3);vec3 ty=cross(n0,tx),n=normalize(n0+(tx*(f1.x-.5)+ty*(f1.y-.5))*2.1+(tx*(f2.x-.5)+ty*(f2.y-.5))*1.5);
 float sun=exp(-max(Tk-Th*2.,0.)*2.2),nl=dot(n,uSun),fw=clamp(dot(-V,uSun),0.,1.);vec3 amb=uZen*.75+uHor*.46;
 vec3 deep=uBody*(amb*.8+uSunC*.10)+uSca*uSunC*exp(-uAbs*(Tk*1.9+.25))*.14;
 vec3 c=uSunC*(sun*(clamp(nl*.72+.28,0.,1.)*.56+.22*fw*fw*H)+.10*exp(-Tk*.35))*mix(.34,1.,dig)+amb*(.30+.66*ao)*mix(.34,.92,dig)*(.66+.34*n.y);
 c=mix(c*vec3(.50,.82,.92)+deep*.7,c,smoothstep(.10,.75,dig));c=mix(c,deep*1.9+uSunC*uSca*(.10+.35*fw)+amb*.30,Lp*step(hp,hs)*mix(.78,.15,smoothstep(.25,.9,k)));
 c+=Lp*uSunC*mix(uSca*.55,vec3(.50,.66,.68),smoothstep(.2,.9,k))*(.16+.62*fw*fw)*exp(-Tk*.4)*smoothstep(.35,-.5,nl); // the sun behind it
 if(D<40.)c*=mix(1.,.66,1.-his(P));
 float hz=1.-exp(-pow(D/1100.,1.35));vec3 hd=-V;hd.y=max(hd.y,.012);c=mix(c,sky(hd,3.),hz);o=vec4(ok(c,uBody),a);}`;
