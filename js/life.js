/* ================= sea life =================
   Every animal is a body lofted from a few cross-sections plus flat fins, bent by a travelling wave as it swims.
   LIFE.surface draws the dolphins that ride with you. LIFE.below draws what lives under each spot. */
const LIFE=(()=>{
const S=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
// secs: [along (nose +.5 to tail -.5), middle height, half height, half width]. fins: fans of points
function build(secs,fins,col,ring=12){const v=[],ix=[],P=[];const n=secs.length;
  const at=(i,c)=>{const s=secs[Math.max(0,Math.min(n-1,i))],a=c/ring*6.28318;return[s[0],s[1]+Math.sin(a)*s[2],Math.cos(a)*s[3]]},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sb=(a,b)=>a.map((x,i)=>x-b[i]),nn=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
  for(let i=0;i<n;i++)for(let c=0;c<ring;c++){const p=at(i,c);let q=nn(cr(sb(at(i,c+1),at(i,c-1)),sb(at(i+1,c),at(i-1,c))));const m=[0,p[1]-secs[i][1],p[2]];if(q[1]*m[1]+q[2]*m[2]<0)q=q.map(x=>-x);v.push(...p,...q,...col(p,q,0))}
  for(let i=0;i<n-1;i++)for(let c=0;c<ring;c++){const a=i*ring+c,b=i*ring+(c+1)%ring;ix.push(a,b,a+ring,b,b+ring,a+ring)}
  for(const f of fins){const q=nn(cr(sb(f[1],f[0]),sb(f[2],f[0]))),o=v.length/9;for(const p of f)v.push(...p,...q,...col(p,q,1));for(let k=1;k<f.length-1;k++)ix.push(o,o+k,o+k+1)}
  return{v:new Float32Array(v),i:new Uint16Array(ix)}}
const mirror=f=>[f,f.map(p=>[p[0],p[1],-p[2]])];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const KINDS={
 dolphin:()=>build([[.5,-.018,.004,.005],[.47,-.017,.013,.013],[.43,-.013,.017,.017],[.405,-.004,.031,.028],[.37,.006,.05,.045],[.30,.008,.068,.063],[.20,.008,.082,.077],[.08,.006,.088,.082],[-.05,.004,.079,.071],[-.18,.004,.058,.048],[-.30,.004,.036,.026],[-.40,.003,.020,.013],[-.455,.002,.009,.006]],
   [[[.05,.085,0],[-.03,.135,0],[-.085,.165,0],[-.075,.125,0],[-.09,.072,0]],...mirror([[-.40,.004,.004],[-.455,.004,.065],[-.515,.004,.135],[-.485,.004,.055],[-.468,.004,0]]),...mirror([[.25,-.035,.055],[.20,-.065,.115],[.12,-.09,.155],[.15,-.05,.06]])],
   (p,n,f)=>f?[.10,.13,.165]:mix([.095,.125,.16],mix([.30,.36,.41],[.66,.70,.72],S(-.2,-.75,n[1])),S(.45,-.25,n[1]+.25*S(.1,-.3,p[0])))),
 fish:()=>build([[.5,-.01,.01,.006],[.44,0,.07,.03],[.34,.005,.16,.05],[.18,.005,.235,.06],[0,.005,.245,.055],[-.18,.005,.17,.038],[-.31,.0,.07,.018],[-.37,0,.045,.008]],
   [[[.22,.22,0],[.05,.33,0],[-.16,.30,0],[-.28,.10,0],[-.1,.2,0]],[[.10,-.22,0],[-.05,-.31,0],[-.18,-.27,0],[-.28,-.08,0],[-.1,-.2,0]],[[-.35,0,0],[-.42,.10,0],[-.53,.20,0],[-.46,0,0],[-.53,-.20,0],[-.42,-.10,0]]],
   (p,n,f)=>f?[.85,.85,.85]:p[0]>.36&&p[0]<.43&&p[1]>.03&&Math.abs(n[2])>.6?[.02,.02,.02]:[1,1,1],10),
 sardine:()=>build([[.5,0,.008,.006],[.42,0,.045,.028],[.25,0,.085,.045],[.05,0,.09,.045],[-.18,0,.062,.03],[-.36,0,.025,.012],[-.41,0,.015,.006]],[[[-.39,0,0],[-.52,.10,0],[-.45,0,0],[-.52,-.10,0]],[[.06,.085,0],[-.03,.14,0],[-.08,.08,0]]],(p,n)=>n[1]>.35?[.10,.20,.28]:[.72,.80,.84],8),
 shark:()=>build([[.5,.005,.006,.012],[.46,.005,.025,.035],[.38,.004,.046,.056],[.25,.004,.066,.066],[.10,.002,.072,.066],[-.06,0,.058,.05],[-.22,0,.036,.028],[-.34,0,.02,.014],[-.40,.004,.012,.007]],
   [[[.12,.068,0],[.05,.15,0],[.0,.175,0],[.01,.12,0],[-.02,.058,0]],...mirror([[.22,-.03,.055],[.10,-.05,.17],[.03,-.06,.215],[.08,-.04,.10],[.09,-.03,.055]]),[[-.38,.004,0],[-.46,.09,0],[-.55,.175,0],[-.48,.03,0],[-.51,-.07,0],[-.43,-.035,0]],[[-.20,.034,0],[-.25,.06,0],[-.26,.03,0]]],
   (p,n,f)=>f?[.20,.21,.20]:mix([.22,.23,.21],[.62,.62,.58],S(.0,-.5,n[1]))),
 leopard:()=>{const m=KINDS.shark();for(let i=0;i<m.v.length;i+=9){const x=m.v[i],b=Math.sin(x*62)>.15&&m.v[i+4]>-.1;const c=b?[.12,.10,.08]:[.46,.40,.31];m.v[i+6]=c[0];m.v[i+7]=c[1];m.v[i+8]=c[2]}return m},
 ray:()=>build([[.36,0,.008,.03],[.30,0,.03,.10],[.18,0,.045,.17],[.02,0,.045,.20],[-.12,0,.03,.14],[-.22,0,.012,.05],[-.34,0,.006,.007],[-.9,0,.002,.002]],[...mirror([[.24,0,.13],[.14,0,.36],[.02,0,.56],[-.04,0,.42],[-.14,0,.12]])],(p,n)=>n[1]>-.1?[.16,.17,.16]:[.72,.70,.64]),
 turtle:()=>{const m=build([[.50,.02,.012,.012],[.47,.02,.04,.036],[.40,.02,.045,.042],[.35,.01,.03,.034],[.31,.015,.045,.10],[.24,.02,.085,.20],[.10,.03,.115,.262],[-.06,.028,.112,.265],[-.22,.018,.08,.20],[-.34,.004,.035,.09],[-.40,0,.008,.012]],
   [...mirror([[.27,.0,.16],[.22,-.01,.36],[.06,-.015,.55],[-.05,-.02,.60],[.03,-.01,.42],[.13,0,.20]]),...mirror([[-.27,0,.12],[-.36,-.01,.24],[-.46,-.02,.27],[-.38,-.01,.13]])],
   (p,n,f)=>f||p[0]>.33?((Math.sin(p[0]*90)*Math.sin(p[2]*70)>.1)?[.16,.15,.09]:[.36,.35,.20]):n[1]<-.1?[.70,.62,.36]:mix([.30,.22,.09],[.13,.12,.05],S(-.3,.4,Math.sin(p[0]*24)*Math.cos(p[2]*22))),16);return m},
 rock:()=>{const s=[];for(let i=0;i<=14;i++){const x=.5-i/14,h=Math.sqrt(Math.max(0,.25-x*x))*2;s.push([x,-.05,Math.max(.004,h*(.30+.07*Math.sin(i*2.3)+.05*Math.sin(i*4.1))),Math.max(.004,h*(.44+.08*Math.sin(i*1.7+1)))])}const m=build(s,[],(p,n)=>{const k=.55+.45*Math.sin(p[0]*31+p[2]*23)*Math.sin(p[1]*37+p[2]*17);return[k,k,k]},18);for(let i=0;i<m.v.length;i+=9){const k=1+.12*Math.sin(m.v[i]*28+m.v[i+2]*19)*Math.sin(m.v[i+1]*23+3);m.v[i+1]*=k;m.v[i+2]*=k}return m},
 coral:()=>{const fins=[];for(let a=0;a<9;a++){const t=a*2.4,r=.10+.05*(a%3),c=Math.cos(t),s=Math.sin(t);for(const e of [-.5,.5]){const l=.55+.25*((a*7)%4)/4;fins.push([[-.5,c*r*.3,s*r*.3],[-.5+l*.5,c*r*1.2-s*.04,s*r*1.2+c*.04],[-.5+l,c*r*2.4+e*.12*-s,s*r*2.4+e*.12*c],[-.5+l*.55,c*r*1.2+s*.04,s*r*1.2-c*.04]])}}return build([[-.44,0,.10,.10],[-.5,0,.14,.14]],fins,p=>{const k=.55+.6*(p[0]+.5);return[k,k,k]},8)},
 kelp:()=>{const secs=[],f=[];for(let i=0;i<=16;i++)secs.push([.5-i/16,0,.0022,.0022]);for(let i=1;i<34;i++){const x=-.47+i*.029,a=i*2.4,c=Math.cos(a),s=Math.sin(a),l=.055+.012*(i%3),o=[x,c*.004,s*.004];f.push([o,[x+.012,c*l*.4-s*.008,s*l*.4+c*.008],[x+.004,c*l,s*l],[x-.006,c*l*.4+s*.008,s*l*.4-c*.008]])}return build(secs,f,(p,n,fin)=>fin?[.34,.29,.07]:[.22,.18,.05],5)}};
const VS=HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iC;
uniform mat4 uVP;uniform vec4 uW;uniform float uT,uRoot;out vec3 P,N,C;
void main(){vec3 p=aP;float s=mix(max(.30-p.x,0.),p.x+.5,uRoot),ph=uT*uW.w+iB.z;
 float a=s*s*sin(ph+p.x*5.);p.z+=uW.x*a;p.y+=uW.y*a;p.y+=uW.z*pow(max(abs(p.z)-.10,0.),1.25)*sin(ph+p.x*2.5);
 float cp=cos(iB.y),sp=sin(iB.y);vec3 F=vec3(cp*cos(iB.x),sp,cp*sin(iB.x)),R=normalize(vec3(-sin(iB.x),0.,cos(iB.x))),U=cross(R,F);float cr=cos(iB.w),sr=sin(iB.w);vec3 U2=U*cr+R*sr,R2=R*cr-U*sr;
 P=iA.xyz+(F*p.x+U2*p.y+R2*p.z)*iA.w;N=F*aN.x+U2*aN.y+R2*aN.z;C=aC*iC.rgb;gl_Position=uVP*vec4(P,1.);}`;
const FS=HEAD+`in vec3 P,N,C;out vec4 o;uniform vec3 uEye,uSun,uLit,uAmb,uFog,uAbs;uniform float uDen,uGhost,uCau,uT;uniform sampler2D uTex;
void main(){vec3 V=uEye-P;float D=length(V);V/=D;vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;if(uGhost>.5){float a=.55*exp(-D*.03);o=vec4(uFog*a,a);return;}
 float nl=clamp(dot(n,uSun)*.6+.4,0.,1.);vec3 c=C*(uLit*nl*.75+uAmb*(.6+.4*n.y));
 if(uCau>.0){float k=texture(uTex,P.xz*.13+uT*.013).b*texture(uTex,P.xz*.19-uT*.011+.3).b;c+=C*uLit*smoothstep(.22,.62,k)*max(n.y,0.)*uCau;c*=exp(-uAbs*D*.35);}
 else{vec3 h=normalize(V+uSun);c+=uLit*(pow(max(dot(n,h),0.),60.)*1.3+pow(1.-max(dot(n,V),0.),4.)*.16)+uAmb*pow(1.-max(dot(n,V),0.),3.)*.35;}
 c=mix(uFog,c,exp(-D*uDen));o=vec4(max(c,vec3(0.)),1.);}`;
// how each one swims: side to side, up and down, wing beat, speed
const SWIM={dolphin:[0,.26,0,6],fish:[.55,0,0,9],sardine:[.6,0,0,13],shark:[.42,0,0,3],leopard:[.42,0,0,3.2],ray:[0,0,.75,2.6],turtle:[0,0,.80,2.1],rock:[0,0,0,0],coral:[0,0,0,0],kelp:[.10,.07,0,1.1]};
const M={};let g,ib,prog,use;const CAP=220,buf=new Float32Array(CAP*12);
function init(gl,program,use_){g=gl;use=use_;prog=program(VS,FS);ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferData(g.ARRAY_BUFFER,buf,g.DYNAMIC_DRAW)}
function mesh(k){if(M[k])return M[k];const m=KINDS[k](),vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,m.v,g.STATIC_DRAW);for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12)}
  g.bindBuffer(g.ARRAY_BUFFER,ib);for(let i=0;i<3;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,48,i*16);g.vertexAttribDivisor(3+i,1)}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.i,g.STATIC_DRAW);g.bindVertexArray(null);return M[k]={vao,n:m.i.length}}
// list: [x,y,z,size, yaw,pitch,phase,roll, r,g,b,0]
function draw(k,list,u){if(!list.length)return;const m=mesh(k),n=Math.min(CAP,list.length);for(let i=0;i<n;i++)buf.set(list[i],i*12);g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferSubData(g.ARRAY_BUFFER,0,buf,0,n*12);use(prog,{...u,uW:SWIM[k],uRoot:k=='kelp'?1:0});g.bindVertexArray(m.vao);g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,n);g.bindVertexArray(null)}
/* ---- under the surface ---- */
const h=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)},FLOOR=-2.7;
const school=(n,c,R,sp,size,tints,t,k0)=>Array.from({length:n},(_,i)=>{const a=h(i,k0)*6.283+t*sp*(.8+.4*h(i,k0+1)),r=R*(.45+.6*h(i,k0+2)),x=c[0]+Math.cos(a)*r,z=c[2]+Math.sin(a)*r*.7,y=c[1]+(h(i,k0+3)-.5)*c[3]+.12*Math.sin(t*1.1+i),q=tints[i%tints.length];return[x,y,z,size*(.75+.5*h(i,k0+4)),Math.atan2(Math.cos(a)*.7*Math.sign(sp),-Math.sin(a)*Math.sign(sp)),.1*Math.sin(t+i),i*1.7,0,...q,0]});
// swims a gentle line across the view, looping once it is out of sight
const pass=(t,a,b,sec,size,o={})=>{const q=((t+(o.at||0))/sec)%1,x=a[0]+(b[0]-a[0])*q,z=a[2]+(b[2]-a[2])*q,y=a[1]+(b[1]-a[1])*q+(o.bob||.15)*Math.sin(t*.7+(o.at||0));return[x,y,z,size,Math.atan2(b[2]-a[2],b[0]-a[0])+.12*Math.sin(t*.5),o.p||.05*Math.cos(t*.7),o.at||0,.12*Math.sin(t*.6),...(o.c||[1,1,1]),0]};
const REEF=[[.52,.34,.30],[.44,.40,.28],[.55,.42,.24],[.36,.33,.36],[.58,.30,.34]],bed=(n,k,x,y0,s0,s1,cols)=>Array.from({length:n},(_,i)=>{const s=s0+(s1-s0)*h(i,k+2);return[(h(i,k)-.5)*x,y0+s*.10,-2.6-h(i,k+1)*11,s,h(i,k+3)*6.28,0,0,0,...cols[i%cols.length],0]}),
 stand=(n,k,x,s0,s1,cols,zn=-3,zf=-11)=>Array.from({length:n},(_,i)=>{const s=s0+(s1-s0)*h(i,k+2);return[(h(i,k)-.5)*x,FLOOR+s*.48,zn+h(i,k+1)*(zf-zn),s,h(i,k+3)*6.28,1.5707,i*1.3,0,...cols[i%cols.length],0]});
const YT=[1.5,1.15,.08],SB=[.75,.95,1.15],OR=[1.6,.48,.05];
const SEA_={
 0:t=>({rock:bed(26,1,20,FLOOR,1.2,3.2,REEF),coral:stand(26,9,16,.5,1.1,[[.75,.35,.34],[.70,.55,.25],[.52,.38,.60]]),fish:[...school(26,[-1.7,-1.1,-5.2,1.1],1.9,.42,.26,[YT],t,3),...school(16,[2.6,-1.5,-6,1.2],1.7,-.5,.22,[SB],t,21)],turtle:[pass(t,[5.5,.1,-5.6],[-6,.7,-3.9],19,1.25,{at:5.2})]}),
 1:t=>({rock:bed(11,31,22,FLOOR,.9,2.3,REEF),coral:stand(9,35,16,.4,.8,[[.75,.40,.34],[.70,.58,.3]]),fish:[...school(18,[1.7,-1.5,-4.8,.9],1.6,.5,.25,[YT,YT,SB],t,41)],turtle:[pass(t,[-5,-.2,-4.6],[5.5,.6,-3.8],18,1.2,{at:4.6}),pass(t,[5,-1.2,-8],[-6,-.4,-8.5],26,1.1,{at:9})]}),
 2:t=>({kelp:stand(17,51,17,6.5,9,[[1,1,1],[1.15,1.05,.8],[.85,.95,.8]],-3.4,-12),rock:bed(13,55,20,FLOOR,1,2.4,[[.34,.32,.26],[.40,.34,.24]]),fish:school(13,[-.6,-1,-4.4,1.6],2.1,.33,.33,[OR],t,61),sardine:school(60,[2.5,.5,-8,1.1],2.8,.42,.24,[[.9,1,.9]],t,71),leopard:[pass(t,[-6,-1.9,-5.2],[6.5,-1.7,-4.2],17,1.6,{at:5,bob:.06})]}),
 3:t=>({rock:bed(6,81,22,FLOOR,.8,1.8,[[.40,.36,.28]]),sardine:school(70,[2.4,-.3,-7.5,1.4],2.6,.5,.24,[[1,1,1]],t,85),ray:[pass(t,[4.5,-1.7,-4.8],[-6,-1.3,-4.2],16,1.7,{at:4.2})],shark:[pass(t,[-10,-.6,-11.5],[11,-.2,-10.5],24,3.3,{at:8})]}),
 4:t=>({sardine:[...school(170,[.4,-.4,-7.2,3],3.3,.62,.30,[[1,1,1],[.85,.95,1.05]],t,91)],shark:[pass(t,[10,-1.6,-12.5],[-11,-1,-11],27,3.4,{at:9})]})};
function below(kind,t,dolph,u){const L=SEA_[kind](t);if(dolph)DOLPHIN.draw([0,1,2].map(i=>{const q=pass(t,[-6,.5-i*.5,-5.2-i*1.3],[6.5,1.0-i*.35,-4.4-i*1.3],8.5,2.3,{at:3.1-i*.75,bob:.3}),e=.5+.5*Math.sin(t*.9+i*2);return[...q.slice(0,6),t*6.283*(1.0+.12*i)+i*2,q[7],.45+.5*e,.18*Math.sin(t*.7+i),.12*Math.cos(t*.5+i),0]}),{...u,uGhost:0});for(const k in L)draw(k,L[k],u)}
return{init,draw,below}})();
