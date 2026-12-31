/* ================= open water and foam =================
   Swell and chop: a wind sea of 128 x 128 waves, summed with a fast Fourier transform every frame.
   The same heights lift the board, so what you see is what it rides over.
   Foam: laid down wherever the wave breaks, then carried by the water it lies on until it dissolves. */
const SEA=(()=>{
const N=128,PATCH=64,n2=N*N,h0r=new Float32Array(n2),h0i=new Float32Array(n2),hmr=new Float32Array(n2),hmi=new Float32Array(n2),om=new Float32Array(n2),kx=new Float32Array(n2),ky=new Float32Array(n2);
let s=90210;const R=()=>(s=(s*16807)%2147483647)/2147483647,gs=()=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.2831853*R());
{ // waves run mostly toward the beach (+y here), short ones in every direction
 let e=0;const wind=[.32,.95],lp=26;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,a=(i<N/2?i:i-N)*2*Math.PI/PATCH,b=(j<N/2?j:j-N)*2*Math.PI/PATCH,k=Math.hypot(a,b);kx[o]=a;ky[o]=b;om[o]=Math.sqrt(9.8*k*(1+k*k*7e-5));if(k<1e-6||i==N/2||j==N/2)continue;
  const L=lp/6.2831853,c=(a*wind[0]+b*wind[1])/k,ph=Math.exp(-1/(k*L)**2)/k**4*(.12+.88*c*c)*(c<0?.10:1)*Math.exp(-k*k*.012),am=Math.sqrt(ph/2);h0r[o]=gs()*am;h0i[o]=gs()*am;e+=2*am*am*2}
 const f=.105/Math.sqrt(e);for(let o=0;o<n2;o++){h0r[o]*=f;h0i[o]*=f}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,m=((N-j)%N)*N+(N-i)%N;hmr[o]=h0r[m];hmi[o]=-h0i[m]}}
const rev=new Uint8Array(N),cs=new Float32Array(N/2),sn=new Float32Array(N/2);for(let i=0;i<N;i++){let r=0;for(let b=0;b<7;b++)r|=((i>>b)&1)<<(6-b);rev[i]=r}for(let i=0;i<N/2;i++){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=Math.sin(2*Math.PI*i/N)}
function line(x,y,o,st){for(let i=0;i<N;i++){const r=rev[i];if(r>i){const a=o+i*st,b=o+r*st;let t=x[a];x[a]=x[b];x[b]=t;t=y[a];y[a]=y[b];y[b]=t}}
 for(let l=1;l<N;l<<=1){const q=N/(l*2);for(let i=0;i<N;i+=l*2)for(let k=0;k<l;k++){const a=o+(i+k)*st,b=a+l*st,c=cs[k*q],d=sn[k*q],u=x[b]*c-y[b]*d,v=x[b]*d+y[b]*c;x[b]=x[a]-u;y[b]=y[a]-v;x[a]+=u;y[a]+=v}}}
function ifft(x,y){for(let j=0;j<N;j++)line(x,y,j*N,1);for(let i=0;i<N;i++)line(x,y,i,N)}
const ar=new Float32Array(n2),ai=new Float32Array(n2),br=new Float32Array(n2),bi=new Float32Array(n2),out=new Float32Array(n2*4);
function wave(t){for(let o=0;o<n2;o++){const w=om[o]*t,c=Math.cos(w),d=Math.sin(w),r=h0r[o]*c-h0i[o]*d+hmr[o]*c+hmi[o]*d,i=h0r[o]*d+h0i[o]*c-hmr[o]*d+hmi[o]*c; // height, and i times the slope along x packed beside it
   ar[o]=r-kx[o]*r;ai[o]=i-kx[o]*i;br[o]=-ky[o]*i;bi[o]=ky[o]*r}
 ifft(ar,ai);ifft(br,bi);for(let o=0;o<n2;o++){out[o*4]=ar[o];out[o*4+1]=ai[o];out[o*4+2]=br[o];out[o*4+3]=0}}
let g,tx,mips=false,HDR_=false,FS=512,FW=128,ft=[],fc=[0,0],cur=0,fp,fd,foamOn=false,emptyV;
function init(gl,hdr,prog,ev){g=gl;HDR_=hdr;emptyV=ev;tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,tx);g.texStorage2D(g.TEXTURE_2D,hdr?8:1,g.RGBA16F,N,N);mips=hdr;for(const [k,v] of [[g.TEXTURE_MIN_FILTER,hdr?g.LINEAR_MIPMAP_LINEAR:g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.REPEAT],[g.TEXTURE_WRAP_T,g.REPEAT]])g.texParameteri(g.TEXTURE_2D,k,v);{const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8)}
 foamOn=hdr;fp=prog.fade;fd=prog.lay;fw=prog.wk;for(let i=0;i<2;i++){const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,hdr?g.RGBA16F:g.RGBA8,hdr?FS:1,hdr?FS:1);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);ft.push({t,f})}g.bindFramebuffer(g.FRAMEBUFFER,null)}
let last=-1;function run(t){if(t==last)return;last=t;wave(t+40);if(g){g.bindTexture(g.TEXTURE_2D,tx);g.texSubImage2D(g.TEXTURE_2D,0,0,0,N,N,g.RGBA,g.FLOAT,out);if(mips)g.generateMipmap(g.TEXTURE_2D)}}
function height(x,y){x=x/PATCH*N-.5;y=y/PATCH*N-.5;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,q=(a,b)=>out[(((b%N)+N)%N*N+((a%N)+N)%N)*4];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}
function wipe(){for(const f of ft){g.bindFramebuffer(g.FRAMEBUFFER,f.f);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT)}}
// foam map: follows the surfer in whole texels, so what lies on the water stays put on it
let wv,wb,fw;function foam(use,com,dt,at,xc,lab,vao,count,jump,trail,tw,tv){if(!foamOn)return;const px=FW/FS,c=[Math.round(at[0]/px)*px,Math.round(at[1]/px)*px];if(jump||Math.abs(c[0]-fc[0])>FW*.5||Math.abs(c[1]-fc[1])>FW*.5){wipe();fc=c}
 const a=ft[cur],b=ft[cur^=1];g.bindFramebuffer(g.FRAMEBUFFER,b.f);g.viewport(0,0,FS,FS);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);use(fp,{uSrc:a.t,uSh:[(c[0]-fc[0])/FW,(c[1]-fc[1])/FW],uK:Math.exp(-dt/7.5),uD:dt*.010});g.bindVertexArray(emptyV);g.drawArrays(g.TRIANGLES,0,3);fc=c;
 g.enable(g.BLEND);g.blendEquation(g.MAX);g.blendFunc(g.ONE,g.ONE);use(fd,{...com,uAt:[xc-c[0],lab-c[1]],uW:FW*.5});g.bindVertexArray(vao);g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,0);if(trail&&trail.length>3){if(!wb){wv=g.createVertexArray();wb=g.createBuffer();g.bindVertexArray(wv);g.bindBuffer(g.ARRAY_BUFFER,wb);g.bufferData(g.ARRAY_BUFFER,192,g.DYNAMIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,12,0)}
  const d=[];const m=trail.slice(-5);m.forEach((w,i)=>{const p=m[Math.max(0,i-1)],q=m[Math.min(m.length-1,i+1)],dx=q.x-p.x,dy=q.l-p.l,l=Math.hypot(dx,dy)+1e-4;for(const s of [-1,1])d.push((w.x-c[0]-dy/l*s*tw)/(FW*.5),(w.l-c[1]+dx/l*s*tw)/(FW*.5),tv)});use(fw,{});g.bindVertexArray(wv);g.bindBuffer(g.ARRAY_BUFFER,wb);g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(d));g.drawArrays(g.TRIANGLE_STRIP,0,d.length/3)}
 g.blendEquation(g.FUNC_ADD);g.disable(g.BLEND)}
return{init,run,height,foam,wipe,get tex(){return tx},get foamTex(){return ft[cur]?.t},off:(xc,lab)=>[(xc%1024)-(xc-fc[0]),(lab%1024)-(lab-fc[1])],FW,PATCH,wave,out}})();
const FFADE=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uSh;uniform float uK,uD;void main(){vec2 p=v+uSh;float a=p.x<0.||p.y<0.||p.x>1.||p.y>1.?0.:texture(uSrc,p).r;o=vec4(ok1(max(a*uK-uD,0.),0.));}`;
const VLAY=HEAD+`layout(location=0)in float aU;layout(location=4)in vec4 aA;layout(location=5)in vec4 aB;layout(location=6)in float aR;uniform vec2 uAt;uniform float uW,uH,uMix,uHol;out float Fm;
void main(){vec4 A=mix(aB,aA,uMix);vec2 l=vec2(aU*uH,A.z*uH)+uAt;
 // the lip landing, and the crest tearing as it throws
 float hit=smoothstep(-1.6,-2.3,aU)*smoothstep(-9.,-3.,aU)*smoothstep(17.6,18.4,aR)*smoothstep(20.4,19.4,aR)*uHol,cr=smoothstep(.5,-.8,aU)*smoothstep(-12.,-2.,aU)*smoothstep(8.6,9.8,aR)*smoothstep(12.6,11.6,aR)*.75;
 Fm=max(A.w,max(hit,cr));gl_Position=vec4(l/uW,0.,1.);}`;
const FLAY=HEAD+`in float Fm;out vec4 o;void main(){o=vec4(ok1(clamp(Fm,0.,1.1),0.));}`;
const VWK=HEAD+`layout(location=0)in vec3 aP;out float F;void main(){F=aP.z;gl_Position=vec4(aP.xy,0.,1.);}`;
const FWK=HEAD+`in float F;out vec4 o;void main(){o=vec4(ok1(F,0.));}`;
