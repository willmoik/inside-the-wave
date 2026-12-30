/* ================= the wave ================= */
// A wave cross-section as 25 control points, from far offshore, over the crest and lip,
// back round the inside of the tube and out to the beach. q is distance toward shore, y is height,
// both in wave heights. Each key is that section at a distance u ahead of (+) or behind (-) the curl.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,sqrt,floor,random,round}=Math;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,t)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)},damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt));
const QN=[-7,-3.6,-1.9,-.9,-.35,0,.15,.3,.45,.6,.75,.95,1.2,1.55,2.1,3.2,5];
const swell=(a,w)=>QN.map(q=>[q,a/Math.cosh(q/w)**2]);
const full=n=>[[-1600,0],[-60,0],[-22,0],[-12,.0],...n,[9,0],[20,0],[60,0],[1600,0]];
const BK=(s=1)=>[[-7,.02*s],[-3.6,.15*s],[-1.9,.42*s],[-.9,.75*s]];
const KA=[
 [-420,swell(.02,3)],
 [-60,swell(.10,3)],
 [-24,[[-7,.02],[-3.6,.08],[-1.9,.2],[-.9,.33],[-.35,.40],[0,.42],[.3,.42],[.6,.41],[.9,.38],[1.15,.33],[1.35,.28],[1.5,.22],[1.65,.16],[1.8,.11],[2.1,.05],[3.2,0],[5,0]]],
 [-12,[...BK(.8),[-.35,.68],[0,.70],[.35,.69],[.75,.62],[1.05,.52],[1.25,.42],[1.4,.33],[1.5,.25],[1.62,.18],[1.75,.12],[2,.05],[3,0],[5,0]]],
 [-7.4,[...BK(.95),[-.35,.84],[0,.87],[.5,.80],[1.15,.46],[1.32,.30],[1.36,.24],[1.4,.2],[1.44,.17],[1.5,.13],[1.6,.09],[1.9,.03],[2.7,0],[4.6,0]]],
 [-5.2,[...BK(),[-.35,.93],[0,.96],[.66,.93],[1.52,.05],[1.34,-.03],[1.02,.56],[.5,.82],[.07,.74],[-.05,.44],[.07,.15],[.48,-.02],[1.4,-.05],[3.6,0]]],
 [-3.4,[...BK(),[-.35,.95],[0,1.0],[.66,1.0],[1.56,.05],[1.4,-.03],[1.1,.62],[.46,.93],[-.04,.84],[-.18,.5],[-.05,.16],[.44,-.03],[1.3,-.07],[3.4,-.01]]],
 [-2.1,[...BK(),[-.35,.96],[0,1.03],[.64,1.04],[1.5,.08],[1.36,-.01],[1.06,.66],[.42,.96],[-.06,.86],[-.2,.52],[-.08,.17],[.42,-.03],[1.22,-.08],[3.2,-.02]]],
 [-1.3,[...BK(),[-.35,.97],[0,1.05],[.56,1.07],[1.19,.66],[1.12,.56],[.80,.87],[.31,.97],[-.04,.83],[-.14,.52],[-.03,.2],[.4,0],[1.15,-.09],[3.1,-.02]]],
 [-.6,[...BK(),[-.35,.97],[0,1.05],[.36,1.08],[.74,.96],[.72,.87],[.47,.94],[.17,.92],[-.01,.76],[-.05,.5],[.08,.24],[.45,.02],[1.2,-.09],[3,-.02]]],
 [.6,[...BK(),[-.35,.97],[0,1.04],[.2,1.05],[.36,1.0],[.38,.94],[.33,.88],[.28,.77],[.27,.62],[.32,.42],[.48,.2],[.85,.02],[1.5,-.08],[3.4,-.02]]],
 [2.5,[[-7,.02],[-3.6,.15],[-1.9,.42],[-.9,.76],[-.35,.95],[0,1.0],[.12,1.0],[.22,.96],[.28,.89],[.32,.8],[.36,.68],[.41,.54],[.5,.38],[.66,.2],[1.0,.04],[1.7,-.06],[3.6,-.02]]],
 [6,[[-7,.02],[-3.6,.16],[-1.9,.42],[-.9,.72],[-.35,.85],[0,.88],[.14,.85],[.28,.79],[.40,.71],[.5,.61],[.6,.5],[.71,.38],[.85,.26],[1.05,.13],[1.4,.03],[2.2,-.03],[4.2,-.01]]],
 [12,swell(.70,1.75)],[24,swell(.46,2.4)],[70,swell(.30,3)],[420,swell(.1,3)]];
// the soft version crumbles from the top instead of throwing
const soft=k=>{const s=KA.find(x=>x[0]==2.5)[1],e=KA.find(x=>x[0]==-7.4)[1],u=k[0];if(u>=2.5||u<=-7.4)return k;const t=sm(1.5,-7.4,u);return[u,s.map((p,i)=>[lerp(p[0],e[i][0],t),lerp(p[1],e[i][1],t)*(1-.03*sin(t*PI))])]};
const KB=KA.map(soft);
// before it breaks: one smooth unbroken swell with no lip and no folds
const KC=[[-420,swell(.02,3)],[-60,swell(.12,3)],[-24,swell(.46,2.4)],[-11,swell(.74,1.8)],[-4.5,KA.find(x=>x[0]==6)[1]],[-1.5,KA.find(x=>x[0]==2.5)[1]],...KA.filter(k=>k[0]>=2.5)];
// samples across the section (B-spline parameter) and along the crest
const TS=[];{const den=[0,3,8,12,9,8,7,7,8,8,8,8,8,8,8,8,8,8,8,9,14,34,14];for(let i=1;i<23;i++)for(let j=0;j<den[i];j++)TS.push(i+j/den[i]);TS.push(22.99)}
const US=[];{const t=[11,12.5,14.5,17,20,24,29,36,46,62,90,150,260,419];for(const x of [...t].reverse())US.push(-x);for(let x=-10;x<=10.01;x+=.125)US.push(x);US.push(...t)}
const NP=TS.length,NU=US.length,KAP=1/1.2; // flow: v^2 = c^2 - 2gy, with c^2 = 1.2 * 2gH
const rowOf=t=>{let i=0;while(i<NP-1&&TS[i]<t)i++;return i};
const CREST=rowOf(9),TIP=rowOf(11.6),ROOF0=rowOf(12.2),ROOF1=rowOf(14.4);
function table(K){
  const n=K.length,F=K.map(k=>full(k[1])),Q=new Float32Array(NU*NP*2),tau=new Float32Array(NU*NP),nor=new Float32Array(NU*NP*3),foam=new Float32Array(NU*NP),ao=new Float32Array(NU*NP),th=new Float32Array(NU*NP);
  const soft=K===KB;
  US.forEach((u,a)=>{
    let i=0;while(i<n-2&&K[i+1][0]<u)i++;const x0=K[i][0],x1=K[i+1][0],w=x1-x0,t=cl((u-x0)/w),t2=t*t,t3=t2*t;
    const C=F[i].map((p,j)=>[0,1].map(d=>{const y0=p[d],y1=F[i+1][j][d],s=(y1-y0)/w,sl=i?(y0-F[i-1][j][d])/(x0-K[i-1][0]):s,sr=i<n-2?(F[i+2][j][d]-y1)/(K[i+2][0]-x1):s;
      const lim=(a,b)=>a*b<=0?0:2*a*b/(a+b),m0=lim(sl,s)*w,m1=lim(s,sr)*w;return y0*(2*t3-3*t2+1)+m0*(t3-2*t2+t)+y1*(3*t2-2*t3)+m1*(t3-t2)}));
    TS.forEach((v,b)=>{const j=floor(v),f=v-j,g=1-f,B=[g*g*g/6,(3*f*f*f-6*f*f+4)/6,(-3*f*f*f+3*f*f+3*f+1)/6,f*f*f/6];let q=0,y=0;for(let k=0;k<4;k++){q+=B[k]*C[j-1+k][0];y+=B[k]*C[j-1+k][1]}const o=(a*NP+b)*2;Q[o]=q;Q[o+1]=y});
    // travel time of the water along the section, used to carry texture, foam and wake
    const O=a*NP;for(let dir of [1,-1])for(let b=CREST+dir;b>=0&&b<NP;b+=dir){const p=(O+b)*2,r=(O+b-dir)*2,ds=hypot(Q[p]-Q[r],Q[p+1]-Q[r+1]);tau[O+b]=tau[O+b-dir]+dir*ds/sqrt(max(1-(Q[p+1]+Q[r+1])*.5*KAP,.12))}
    TS.forEach((v,b)=>{const q=Q[(O+b)*2],y=Q[(O+b)*2+1];let f=0;
      const ww=sm(-5.6,-7.6,u)*sm(-300,-14,u);f=max(f,ww*sm(6.5,8.5,v)*sm(20.6,18.8,v)*lerp(.62,1.1,sm(-60,-9,u)));
      if(!soft){f=max(f,sm(-1.75,-2.4,u)*sm(-.2,.0,-abs(q-1.75)+.55+.1*-u)*sm(18.2,18.9,v)*.95);f=max(f,sm(-3.6,-5.8,u)*sm(12,13,v)*.9)}
      else{const reach=lerp(9.2,18.4,sm(1.2,-2.6,u));f=max(f,sm(1.3,.2,u)*sm(reach+1.2,reach-.8,v)*sm(8.2,9.2,v)*1.05)}
      f=max(f,.22*sm(5,-1,u)*sm(-8,-1,u)*sm(17.6,18.6,v)*sm(20.4,19,v)); // old foam lying in the trough
      f=max(f,sm(0,-3,u)*.45*sm(-90,-10,u)*sm(4.2,7.5,v)*sm(9.6,8,v));
      foam[O+b]=K===KC?0:f});
  });
  for(let a=0;a<NU;a++)for(let b=0;b<NP;b++){const a0=max(0,a-1),a1=min(NU-1,a+1),b0=max(0,b-1),b1=min(NP-1,b+1),i=(x,y,d)=>Q[(x*NP+y)*2+d],du=US[a1]-US[a0];
    const uq=(i(a1,b,0)-i(a0,b,0))/du,uy=(i(a1,b,1)-i(a0,b,1))/du;let sq=i(a,b0,0)-i(a,b1,0),sy=i(a,b0,1)-i(a,b1,1);const l=hypot(sq,sy)||1;sq/=l;sy/=l; // up-face direction
    // cross( (1,uy,-uq), (0,sy,-sq) ), flipped to the air side
    let nx=uy*-sq+uq*sy,ny=sq,nz=sy;if(ny*-sq+nz*-sy<0){nx=-nx;ny=-ny;nz=-nz}const m=hypot(nx,ny,nz);nor.set([nx/m,ny/m,nz/m],(a*NP+b)*3)}
  const T={Q,tau,nor,foam,ao,th};shade(T,[[.98,.2],[.8,.6],[.45,.9],[0,1],[-.45,.9],[-.8,.6],[-.98,.2]],1);return T;
}
// cast rays through each section: open sky for ambient light, or metres of water between a point and the sun
function shade(T,dirs,isAO){const {Q,nor}=T,lo=rowOf(4),hi=rowOf(21);
  for(let a=0;a<NU;a++){const O=a*NP;for(let b=0;b<NP;b++){const o=O+b;if(US[a]>30||US[a]<-60||b<lo||b>hi){if(isAO)T.ao[o]=1;else T.th[o]=0;continue}
    const nq=-nor[o*3+2],ny=nor[o*3+1];let sum=0,wt=0;
    for(const [dq,dy] of dirs){const nd=nq*dq+ny*dy;if(isAO&&nd<=.02){continue}
      const e=nd>0?.006:-.006,pq=Q[o*2]+nq*e,py=Q[o*2+1]+ny*e;const hits=[];
      for(let k=lo;k<hi;k++){if(isAO&&hits.length)break;const i=(O+k)*2,ax=Q[i]-pq,ay=Q[i+1]-py,bx=Q[i+2]-Q[i],by=Q[i+3]-Q[i+1],den=dq*by-dy*bx;if(abs(den)<1e-9)continue;const t=(ax*by-ay*bx)/den,s=(ax*dy-ay*dx(dq))/den;if(t>1e-4&&s>=0&&s<1)hits.push(t)}
      if(isAO){wt+=nd;if(!hits.length)sum+=nd}
      else{hits.sort((x,y)=>x-y);let inside=nd<0,last=0,w=0;for(const t of hits){if(inside)w+=t-last;last=t;inside=!inside}sum=min(w,8)}
    }
    if(isAO)T.ao[o]=wt?sum/wt:0;else T.th[o]=sum}}
}
const dx=v=>v;
