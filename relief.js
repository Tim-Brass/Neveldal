/* Relief figures: a painting plus its depth map becomes a shape that can turn a little, catches the light of the
   scene, blinks and talks. Used for the villagers and for the portraits in conversations. */
window.FACEGL=`
/* e: eye centre+radii, a lid slides over it in the skin colour from just above; m: mouth centre, half width, slope */
vec2 mouthUV(vec2 p,vec4 m,float o,out float hole){hole=0.;if(o<.01||m.z<=0.)return p;vec2 q=(p-m.xy)/m.z;if(m.w>5.){float f=smoothstep(-.1,.9,q.y)*(1.-smoothstep(1.2,3.4,q.y))*(1.-smoothstep(1.,2.2,abs(q.x)));return vec2(p.x,p.y-o*.34*f*m.z);}float y=q.y-m.w*q.x;float w=1.-q.x*q.x/1.1;if(w<=0.||y<-.12)return p;
 float g=o*.50*sqrt(w);if(y<0.)return p;if(y<g){hole=smoothstep(0.,.10,y)*smoothstep(0.,.08,g-y)*.95+.05;return vec2(p.x,m.y+m.z*(m.w*q.x-.02));}
 float f=1.-smoothstep(0.,2.6,y-g);return vec2(p.x,p.y-g*f*m.z);}
vec3 mouthCol(vec3 c,float hole,vec2 p,vec4 m){if(hole<=0.)return c;float y=(p.y-m.y)/m.z-m.w*(p.x-m.x)/m.z;vec3 in_=mix(vec3(.20,.06,.05),vec3(.55,.24,.20),smoothstep(.16,.42,y));in_=mix(vec3(.80,.74,.66),in_,smoothstep(.05,.10,y));return mix(c,in_,hole);}
`;
window.RELIEF=(()=>{
const CW=640,CH=900,NX=110,NY=190,A='assets/';
/* eyes [x,y,rx,ry] and mouth [x,y,half width,slope] in parts of the picture's own width */
const P=(w,e,m)=>({e:e.map(a=>a.map(v=>v/w)),m:m?[m[0]/w,m[1]/w,m[2]/w,m[3]||0]:[0,0,0,0]});
const FACE={
 npc_pim:P(183,[[64,60,8,7],[95,60,9,7]],[78,85,14,-.02]),npc_ottilie:P(329,[[122,80,8,7],[151,85,9,7]],[134,113,11,.12]),
 npc_mira:P(296,[[117,66,7,5],[142,66,8,5]],[128,92,14,-.03]),npc_joost:P(329,[[124,66,7,4],[144,65,7,4]],[138,95,12,9]),npc_fog:P(442,[]),npc_fog_shawl:P(441,[]),
 npc_elsje:P(889,[[468,178,24,14],[556,148,21,13]],[550,234,38,-.25]),npc_tolman:P(1011,[[316,149,20,13],[402,126,20,13]],[379,223,58,-.30]),npc_teun:P(950,[[385,338,20,10],[455,312,15,8]],[490,400,16,-.2]),npc_geertruida:P(812,[[415,155,17,9],[475,142,13,8]],[483,202,13,-.3]),face_elsje:P(100,[[46.8,38.7,5.2,3.2],[65.5,32.3,4.4,2.8]],[64.3,50.6,8,-.25]),face_tolman:P(100,[[26.5,34.3,4.2,2.8],[45.2,29.3,4.4,2.9]],[40.2,50.4,12.5,-.3]),face_teun:P(100,[[46.9,45.4,4.2,2.2],[61.5,40,3.2,1.8]],[68.7,58.3,3.4,-.2]),face_geertruida:P(100,[[53.9,38.2,3.8,2.1],[67.5,35.2,3,1.8]],[69.3,48.9,3.1,-.3]),npc_koopman:P(614,[[393,117,12,8],[443,114,10,7]]),face_koopman:P(100,[[56.4,33.9,3.5,2.3],[70.3,33.1,3,2.1]]),face_wren:P(100,[[52.3,32.2,4.6,3.4],[68,30.2,4.3,3.2]],[62.6,46.2,5.6,-.10]),face_ottilie:P(100,[[38.6,28.6,3.7,2.9],[51.6,31.4,3.7,2.9]],[42.3,41.6,4.6,.16]),
 face_mira:P(100,[[54,28.7,3.4,2.5],[65,26.4,3.2,2.4]],[62.2,40,5.6,-.12]),face_pim:P(100,[[52.6,32.4,4.4,3.8],[67.2,30,4,3.5]],[63.4,46,5.5,-.12]),
 face_bram:P(100,[[54.4,22.3,3.7,1.8],[65.8,20,2.7,1.6]],[64.2,33.2,3.6,-.28]),face_bram_cough:P(100,[]),face_joost:P(100,[[51,24,3.4,1.7],[62.2,21.6,2.7,1.5]],[60,35.5,6,9]),
 face_fog:P(100,[[42.4,25.6,3.6,2.4],[31,30,2,1.9]],[37,40.8,3.8,-.12]),face_fog_warm:P(100,[[38,21.8,3,1.8],[30,24,2,1.6]],[35.5,32.4,4,-.2])};
/* joints: hip, shoulder, neck, ankle height; hip x, neck x; how much the clothes swing */
const JN={npc_elsje:[.50,.74,.80,.10,0,.02,.9],npc_tolman:[.50,.77,.82,.09,0,-.10,.2],npc_teun:[.40,.63,.68,.10,0,0,.5],npc_koopman:[.53,.80,.845,.07,.0,0,.7],npc_pim:[.545,.77,.81,.10,.006,0,.3],npc_ottilie:[.57,.757,.79,.085,0,0,1.3],npc_mira:[.60,.78,.82,.10,0,.01,1.3],npc_joost:[.555,.80,.827,.11,-.03,0,.3]},ZB=new Float32Array(11);
/* plays a recorded movement: 11 channels, looped, degrees turned into radians */
window.MOVE=(n,t,amp=1,out=new Float32Array(11),mix=1)=>{const c=window.MOTION&&MOTION[n];if(!c||mix<=0)return out;const N=c.k.length/11,f=((t/c.d)%N+N)%N,i=f|0,j=(i+1)%N,q=f-i;for(let k=0;k<11;k++){const v=(c.k[i*11+k]*(1-q)+c.k[j*11+k]*q)/4*amp;out[k]+=mix*(k<2?v/1000:v*.01745)}return out};
const VS=`#version 300 es
in vec2 g;uniform sampler2D dp;uniform vec4 fr;uniform vec2 rot;uniform float amp,asp,breath,flow,t,B[11],cloth;uniform vec4 J,JX;uniform vec2 look;
vec3 turn(vec3 p,vec3 c,float y,float x,float z){p-=c;float s=sin(y),k=cos(y);p=vec3(k*p.x+s*p.z,p.y,k*p.z-s*p.x);s=sin(x);k=cos(x);p=vec3(p.x,k*p.y-s*p.z,k*p.z+s*p.y);s=sin(z);k=cos(z);return vec3(k*p.x-s*p.y,k*p.y+s*p.x,p.z)+c;}
out vec2 u;out vec3 P3;
void main(){u=g;float d=texture(dp,g).b-.5;float h=1.-g.y;vec3 p=vec3((g.x-.5)*asp,h,d*amp);
 p.x+=flow*sin(t*1.5+g.y*5.)*(.012+g.y*g.y*.06);
 if(J.x>0.){ /* feet stay planted; hips, chest and head follow the recorded body */
  float wh=smoothstep(J.w-.02,J.x,h),wc=smoothstep(J.x-.03,J.y-.02,h),wn=smoothstep(J.z-.02,J.z+.045,h);
  float hem=clamp((J.x+.02-h)/(J.x-J.w),0.,1.);p.x-=cloth*sin(hem*3.1416)*JX.z;p.z+=cloth*.5*sin(hem*3.1416)*JX.z;
  p=turn(p,vec3(JX.y,J.z,0.),(B[8]*.55+look.x)*wn,(-B[9]*.7+look.y)*wn,B[10]*.75*wn);
  p.y+=breath*(wc*(1.-wn*.3));p.z+=breath*1.2*wc*(1.-wn);
  p=turn(p,vec3(JX.x,J.x+.06,0.),B[5]*wc,-B[6]*wc,B[7]*wc);
  p=turn(p,vec3(JX.x,J.x,0.),B[2]*wh*wh,-B[3]*.4*wh,B[4]*wc);
  p.x+=B[0]*wh;p.y+=min(B[1],.004)*wh;}
 else{p.x+=B[7]*.10*h*h;p.y*=1.+breath*h;}
 float a=rot.x*mix(.75,1.15,smoothstep(.3,.95,h));float c=cos(a),s=sin(a);p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
 float b=rot.y,cb=cos(b),sb=sin(b);float y=p.y-.5;p=vec3(p.x,.5+cb*y-sb*p.z,cb*p.z+sb*y);
 P3=p;float w=1.-p.z*.16;gl_Position=vec4((p.x*fr.x+fr.z)*2.*1.,(p.y*fr.y+fr.w)*2.-1.,-p.z*.3*w,w);gl_Position.xy=vec2(gl_Position.x,gl_Position.y);}`;
const FS=`#version 300 es
precision highp float;in vec2 u;in vec3 P3;uniform sampler2D im,dp;uniform vec2 rot;uniform vec4 E[2],M;uniform float blink,talk,asp,ghost,t,cold;uniform vec3 ld[4],lc[4],amb,skyc;out vec4 o;
${FACEGL}
void main(){vec2 p=vec2(u.x,u.y/asp),q=p;float hole;q=mouthUV(p,M,talk,hole);vec4 c=texture(im,vec2(q.x,q.y*asp));if(c.a<.02)discard;
 c.rgb=mouthCol(c.rgb,hole,p,M);if(cold>0.&&hole>0.)c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.33)))*vec3(.7,.85,1.1),hole);
 for(int i=0;i<2;i++){if(E[i].z<=0.||blink<.02)continue;vec2 e=(p-E[i].xy)/E[i].zw;float r=length(e*vec2(.86,.80));if(r>1.35)continue;float lid=mix(-1.25,.72,blink)-e.x*e.x*mix(-.45,.40,blink);
  vec3 sk=texture(im,vec2(E[i].x+E[i].z*e.x*.8,(E[i].y+E[i].w*(-1.62+e.y*.16))*asp)).rgb;sk*=.93+.10*smoothstep(1.,-1.,e.y);
  float a=smoothstep(.10,-.06,e.y-lid)*smoothstep(1.32,1.02,r);float ln=smoothstep(.24,.05,abs(e.y-lid))*smoothstep(1.2,.9,abs(e.x))*smoothstep(1.32,1.05,r);c.rgb=mix(c.rgb,sk,a);c.rgb=mix(c.rgb,vec3(.16,.08,.05),ln*.85*smoothstep(.02,.3,blink));}
 vec4 nm=texture(dp,u);vec3 n=vec3(nm.r*2.-1.,-(nm.g*2.-1.),0.);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));float ca=cos(rot.x),sa=sin(rot.x);n=normalize(vec3(ca*n.x+sa*n.z,n.y,ca*n.z-sa*n.x));
 vec3 base=c.rgb;vec3 L=amb*(.86+.14*n.y)+skyc*max(0.,n.y*.6+n.z*.1)*.22;float key=.80+.30*dot(n,normalize(vec3(-.45,.6,.66)));vec3 r=base*L*key;
 for(int i=0;i<4;i++){float w=max(0.,dot(n,ld[i])*.80+.20);float f=pow(1.-max(0.,n.z),2.5)*max(0.,dot(n.xy,normalize(ld[i].xy+1e-4)));r+=base*lc[i]*w*w*1.5+lc[i]*f*(.10+.5*base);}
 if(ghost>0.){float f=pow(1.-n.z,1.4);r=base*(.52+.42*key)*vec3(.92,.97,1.05)+vec3(.30,.46,.75)*f*.30*(.8+.2*sin(t*1.4+u.y*9.));}
 float a=ghost>0.?min(1.,c.a*1.35):c.a;o=vec4(r*a,a);}`;
let g=null,pr,u={},cv=document.createElement('canvas'),T={},ok=false,cnt=0,busy={};
function init(){cv.width=CW;cv.height=CH;g=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)return;
 const sh=(ty,s)=>{const o=g.createShader(ty);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error('relief '+g.getShaderInfoLog(o));return o};
 pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,VS));g.attachShader(pr,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(pr));g.useProgram(pr);
 const v=[],ix=[];for(let y=0;y<=NY;y++)for(let x=0;x<=NX;x++)v.push(x/NX,y/NY);for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const a=y*(NX+1)+x;ix.push(a,a+1,a+NX+1,a+1,a+NX+2,a+NX+1)}cnt=ix.length;
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);const l=g.getAttribLocation(pr,'g');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW);
 for(const k of['im','dp','fr','rot','amp','asp','B','cloth','J','JX','look','breath','flow','t','E','M','blink','talk','ghost','cold','ld','lc','amb','skyc'])u[k]=g.getUniformLocation(pr,k);
 g.uniform1i(u.im,0);g.uniform1i(u.dp,1);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.clearColor(0,0,0,0);ok=true;
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;T={}});cv.addEventListener('webglcontextrestored',()=>{try{init()}catch(e){}})}
try{init()}catch(e){console.error(e);ok=false}
const img=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=A+s});
const X={canvas:cv,FACE,get ok(){return ok},has:k=>!!T[k],
 load(k){if(!ok||T[k]||busy[k]||!FACE[k])return;busy[k]=1;Promise.all([img('hd_'+k+'.webp'),img('rl_'+k+'.webp')]).then(([a,b])=>{const mk=(i,mip)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);if(mip)g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
  g.activeTexture(g.TEXTURE0);T[k]={im:mk(a,true),dp:mk(b,false),w:a.width,h:a.height}}).catch(()=>{}).finally(()=>{delete busy[k]})},
 /* o: yaw,pitch,blink,talk,sway,breath,nod,lights[[dx,dy,dz,r,g,b]],amb,sky,ghost,flow. Returns how the picture lies in the canvas. */
 draw(k,o){const t=T[k];if(!ok||!t)return null;const asp=t.w/t.h,port=k[0]==='f',mx=port?0:.13,W=port?CH*.71:CW,H=port?W:CH;const hh=port?H:Math.min(H*.90,(W*(1-mx*2))/asp),by=port?0:CH*.03;
  g.viewport(0,CH-H,W,H);g.disable(g.SCISSOR_TEST);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(pr);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,t.dp);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.im);
  const z=port?1.06:1;g.uniform4f(u.fr,hh/W*z,hh/H*z,0,port?-.03:by/H);g.uniform2f(u.rot,o.yaw||0,o.pitch||0);g.uniform1f(u.amp,o.amp??(port?.42:.20));g.uniform1f(u.asp,asp);g.uniform1fv(u.B,o.body||ZB);g.uniform1f(u.cloth,o.cloth||0);const jn=JN[k];g.uniform4fv(u.J,jn?jn.slice(0,4):[0,0,0,0]);g.uniform4fv(u.JX,jn?[...jn.slice(4,7),0]:[0,0,0,0]);g.uniform2f(u.look,o.lookYaw||0,o.lookPitch||0);g.uniform1f(u.breath,o.breath||0);g.uniform1f(u.flow,o.flow||0);g.uniform1f(u.t,(o.t||0)%1000);g.uniform1f(u.ghost,o.ghost?1:0);g.uniform1f(u.cold,k.includes('fog')?1:0);
  const f=FACE[k],e=new Float32Array(8);f.e.forEach((a,i)=>e.set(a,i*4));g.uniform4fv(u.E,e);g.uniform4fv(u.M,f.m);g.uniform1f(u.blink,o.blink||0);g.uniform1f(u.talk,o.talk||0);
  const d=new Float32Array(12),c=new Float32Array(12);(o.lights||[]).slice(0,4).forEach((l,i)=>{d.set(l.slice(0,3),i*3);c.set(l.slice(3,6),i*3)});for(let i=0;i<4;i++)if(!d[i*3]&&!d[i*3+1]&&!d[i*3+2])d[i*3+2]=1;g.uniform3fv(u.ld,d);g.uniform3fv(u.lc,c);g.uniform3fv(u.amb,o.amb||[1,1,1]);g.uniform3fv(u.skyc,o.sky||[.7,.76,.8]);
  g.drawElements(g.TRIANGLES,cnt,g.UNSIGNED_SHORT,0);return{c:cv,w:W,h:H,fx:W/2,fy:H-by,ph:hh}}};
return X})();
