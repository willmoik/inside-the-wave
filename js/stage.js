/* ================= the stage =================
   Everything drawn goes through three.js: one renderer, one scene, one camera, and a full-screen pass for each effect.
   The water, skin and sky are our own GLSL on RawShaderMaterial, so any ordinary three.js mesh can be added to STAGE.scene beside them.
   Draw order inside the scene is set by renderOrder, because some things are seen through others:
   0 wave, 1-2 dolphins (sunken part, then the rest), 3 the part of him under water, 4 him and his board, 5 sky, 6+ wake, mist and spray. */
const STAGE=(()=>{
const T=THREE;let R=null,HDR=false,aniso=1;const scene=new T.Scene(),cam=new T.PerspectiveCamera(),flat=new T.Scene(),flatCam=new T.Camera(),all=[];
scene.matrixWorldAutoUpdate=flat.matrixWorldAutoUpdate=false;for(const c of [cam,flatCam]){c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false}
function init(canvas){R=new T.WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});R.autoClear=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.setPixelRatio(1);R.setClearColor(0,1);
  R.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f)+' '+gl.getProgramInfoLog(p))};
  HDR=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float');R.extensions.has('OES_texture_float_linear');aniso=min(8,R.capabilities.getMaxAnisotropy());return R}
/* ---- materials: our GLSL, with a uniform made for every one it declares ---- */
const ZERO={float:()=>0,int:()=>0,vec2:()=>[0,0],vec3:()=>[0,0,0],vec4:()=>[0,0,0,0],mat3:()=>[1,0,0,0,1,0,0,0,1],mat4:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
const FADE={blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthWrite:false}, // colour already multiplied by its cover
 GLOW={blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false,depthTest:false},
 MOST={blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false,depthTest:false,side:T.DoubleSide};
function material(vs,fs,o={}){const uniforms={},fix=s=>s.replace(/^#version 300 es\n/,'').replace(/uniform mat4 uVP;/,'\nuniform mat4 projectionMatrix,viewMatrix;\n#define uVP projectionMatrix*viewMatrix\n');
  for(const m of (vs+fs).matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g))for(const n of m[2].split(',')){const a=n.trim().split('['),k=a[0];if(uniforms[k]||k=='uVP')continue;const z=ZERO[m[1]];uniforms[k]={value:!z?null:a[1]?new Float32Array(parseInt(a[1])*z().length):z()}}
  const mt=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:fix(vs),fragmentShader:fix(fs),uniforms,blending:T.NoBlending,side:T.DoubleSide,depthFunc:T.LessEqualDepth,...o});all.push(mt);return mt}
function set(m,v){for(const k in v){const u=m.uniforms[k];if(u)u.value=v[k]}m.uniformsNeedUpdate=true;return m}
/* ---- geometry: one packed array, cut into named parts ---- */
function packed(data,parts,index,o={}){const st=Object.values(parts).reduce((a,b)=>a+b),b=o.inst?new T.InstancedInterleavedBuffer(data,st,1):new T.InterleavedBuffer(data,st),geo=o.on||(o.inst?new T.InstancedBufferGeometry():new T.BufferGeometry());if(o.live)b.setUsage(T.DynamicDrawUsage);let k=0;for(const n in parts){geo.setAttribute(n,new T.InterleavedBufferAttribute(b,parts[n],k));k+=parts[n]}if(index)geo.setIndex(index.isBufferAttribute?index:new T.BufferAttribute(index,1));geo.buf=b;return geo}
// a ribbon of n pairs of points
function strip(data,parts,n){const ix=new Uint16Array((n-1)*6);for(let i=0;i<n-1;i++)ix.set([i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2],i*6);const geo=packed(data,parts,ix,{live:1});geo.pairs=k=>{geo.buf.needsUpdate=true;geo.setDrawRange(0,max(0,k-1)*6)};return geo}
function mesh(geo,mt,order=0,to=scene,Kind=T.Mesh){const m=new Kind(geo,mt);m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=order;to.add(m);return m}
/* ---- pictures and targets ---- */
function picture(img,o={}){const t=img.data?new T.DataTexture(img.data,img.width,img.height,T.RGBAFormat,o.type||T.UnsignedByteType):new T.Texture(img);t.flipY=false;t.minFilter=o.flat?T.LinearFilter:T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=!o.flat;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;if(o.as)t.internalFormat=o.as;t.needsUpdate=true;return t}
const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:HDR?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false,stencilBuffer:false,...o});
// depth only, read back as a shadow test
function shadowMap(n){const d=new T.DepthTexture(n,n,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;return new T.WebGLRenderTarget(n,n,{depthBuffer:true,depthTexture:d,generateMipmaps:false})}
/* ---- drawing ---- */
const tri=new T.BufferGeometry();tri.setDrawRange(0,3);const sheet=mesh(tri,null,0,flat);
function pass(mt,v,to=null,strips=0){if(v)set(mt,v);sheet.material=mt;if(!strips){R.setRenderTarget(to);return R.render(flat,flatCam)}
  // a heavy picture is drawn a strip at a time, so no single job is long enough to trouble a phone
  const mip=to.texture.generateMipmaps,w=to.width/strips;to.scissorTest=true;for(let i=0;i<strips;i++){to.texture.generateMipmaps=mip&&i==strips-1;to.scissor.set(Math.floor(i*w),0,Math.ceil(w)+1,to.height);R.setRenderTarget(to);R.render(flat,flatCam);R.getContext().flush()}to.scissorTest=false;to.texture.generateMipmaps=mip}
function look(P,V,c=cam){c.projectionMatrix.fromArray(P);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.matrixWorldInverse.fromArray(V);c.matrixWorld.copy(c.matrixWorldInverse).invert()}
function render(s,c,to,wipe=true){R.setRenderTarget(to);if(wipe)R.clear(true,true,false);R.render(s,c)}
const view=()=>{const c=new T.Camera();c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;return c};
// have every shader ready before the first wave
async function warm(){const s=new T.Scene();for(const m of all)mesh(tri,m,0,s);await R.compileAsync(s,cam)}
return{init,scene,cam,tri,material,set,packed,strip,mesh,picture,target,shadowMap,pass,look,render,view,warm,FADE,GLOW,MOST,T,get R(){return R},get HDR(){return HDR}}})();
