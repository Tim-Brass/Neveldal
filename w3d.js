/* Wren: a still 3D model (Meshy) with a skeleton, a talking mouth and blinking eyes added here. His walking, running, picking up,
   pointing, talking and waving come from Tim's own Character Studio figure; his steps follow the ground he covers. */
import * as THREE from 'three';
const CW=640,CH=936,FS=480;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=(x=0,y=0,z=0,w=1)=>new THREE.Quaternion(x,y,z,w);
const R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(CW,CH,false);R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0x000000,0);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(17,CW/CH,.1,50);cam.position.set(0,1.75,7);cam.lookAt(0,.82,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
const cam2=new THREE.PerspectiveCamera(17,1,.05,20);
const hemi=new THREE.HemisphereLight(0xdfe8ec,0x6a6250,1.75);scene.add(hemi);const lamp=[0,1,2].map(()=>{const l=new THREE.DirectionalLight(0xffffff,0);scene.add(l);scene.add(l.target);return l});
const key=new THREE.DirectionalLight(0xfff3e2,1.35);key.position.set(-2,4,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.1,right:1.1,top:1.9,bottom:-.3,near:.5,far:12});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.015;key.shadow.radius=4;scene.add(key);
const rim=new THREE.DirectionalLight(0xdcebf2,1.1);rim.position.set(2.4,2.6,-3);scene.add(rim);
/* open sky above, grass and stone below: what shines in leather, brass and hair */
{const e=new THREE.Scene(),b=(x,y,z,w,h,d,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);e.add(m)};
 b(0,0,0,20,12,20,0x8b989c,.6);b(0,-5.8,0,20,.1,20,0x55603c,.6);b(0,5.7,0,18,.1,18,0xd6e4ea,1.3);b(-7,3.4,5,.4,3,5,0xfff2dc,4.5);b(7,2,-6,.4,3,4,0xe6f0f4,2.4);
 const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.5;p.dispose()}
const W={ready:false,canvas:R.domElement,fx:0,fy:0,ph:1,run:0};
const bn={},J={},par={},A={},D={},gait={},ord=[];let model,mesh,rot=0,body=null,ta=0,bl=0,tk=0,stamp=-9,moves,HL,HR,uni={bk:{value:0},skin:{value:new THREE.Color(.68,.37,.21)}},clock=0,rT=0,was='',bagW=.15;
const proj=v=>{const p=v.clone().project(cam);return[(p.x+1)/2*CW,(1-p.y)/2*CH]};
const wp=o=>o.getWorldPosition(V()),wq=o=>o.getWorldQuaternion(Q());
const setW=(o,q,w=1)=>{const l=wq(o.parent).invert().multiply(q);w>=1?o.quaternion.copy(l):o.quaternion.slerp(l,w);o.updateWorldMatrix(false,true)};
/* turn a bone around an axis given in the character's own space */
const turn=(n,x,y,z)=>{const o=bn[n];if(!o||!(x||y||z))return;const m=wq(model),q=Q().setFromEuler(new THREE.Euler(x,y,z)),r=m.clone().multiply(q).multiply(m.clone().invert());setW(o,r.multiply(wq(o)))};
const basis=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize();return new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y))};
/* put a wrist at a spot; the elbow bends towards the pole */
function reach(s,T,pole,w){const A=bn['upperarm_'+s],E=bn['lowerarm_'+s],H=bn['hand_'+s],a=wp(A),b=wp(E),c=wp(H),la=a.distanceTo(b),lb=b.distanceTo(c),d=V().subVectors(T,a),D=Math.min(la+lb-.004,Math.max(.12,d.length()));d.normalize();
 const k=Math.max(-1,Math.min(1,(la*la+D*D-lb*lb)/(2*la*D))),p=pole.clone().sub(a);p.addScaledVector(d,-p.dot(d)).normalize();const el=a.clone().addScaledVector(d,la*k).addScaledVector(p,la*Math.sqrt(1-k*k)),ed=a.clone().addScaledVector(d,D);
 setW(A,Q().setFromUnitVectors(b.clone().sub(a).normalize(),el.clone().sub(a).normalize()).multiply(wq(A)),w);
 const b2=wp(E),c2=wp(H);setW(E,Q().setFromUnitVectors(c2.sub(b2).normalize(),ed.sub(b2).normalize()).multiply(wq(E)),w)}
const M=(n,v)=>{const i=mesh.morphTargetDictionary[n];if(i!==undefined)mesh.morphTargetInfluences[i]=v};
const dirs=(f,t,s)=>{const F=f.clone().normalize(),T=t.clone().addScaledVector(F,-t.dot(F)).normalize();return{F,N:(s==='r'?T.clone().cross(F):F.clone().cross(T)).normalize()}};
/* lay a hand down: where the fingers point, where the palm looks */
const lay=(h,f,n)=>Q().setFromRotationMatrix(basis(f,n).multiply(h.b.clone().invert()));
/* look at him the way the camera of the painting does */
function setView(o){const v=o.view||{pitch:.12,az:0,dist:7},d=v.dist,p=v.pitch,a=v.az;cam.fov=2*Math.atan(2.22/2/d)*57.29578;cam.position.set(-Math.sin(a)*Math.cos(p)*d,.80+Math.sin(p)*d,Math.cos(a)*Math.cos(p)*d);cam.lookAt(0,.80,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();const f=proj(V(0,0,0)),t=proj(V(0,1.6,0));o.fx=f[0];o.fy=f[1];o.ph=f[1]-t[1]}
async function boot(){const b=Uint8Array.from(atob((await import('./assets/wrenm_mesh.js')).default),c=>c.charCodeAt(0)),buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl;
 const TY={'<i2':Int16Array,'|i1':Int8Array,'<u2':Uint16Array,'|u1':Uint8Array,'<u4':Uint32Array},arr=([o,n,t])=>new TY[t](buf,base+o,n),p=H.parts,g=new THREE.BufferGeometry(),pos=Float32Array.from(arr(p.pos),v=>v*H.qs);
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(arr(p.nrm),3,true));g.setAttribute('uv',new THREE.BufferAttribute(arr(p.uv),2,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(arr(p.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(arr(p.sw),4,true));g.setIndex(new THREE.BufferAttribute(arr(p.idx),1));
 const hid=arr(p.hid),names=Object.keys(H.shapes);g.morphTargetsRelative=true;g.morphAttributes.position=names.map(n=>{const s=arr(H.shapes[n]),a=new Float32Array(H.n*3);for(let i=0;i<hid.length;i++)for(let k=0;k<3;k++)a[hid[i]*3+k]=s[i*3+k]/32767*.02;const q=new THREE.BufferAttribute(a,3);q.name=n;return q});
 const TL=new THREE.TextureLoader(),tx=async(f,srgb)=>{const t=await TL.loadAsync('./assets/'+f);t.flipY=false;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t},[c,n,m]=await Promise.all([tx('wrenm_base.webp',1),tx('wrenm_nrm.webp'),tx('wrenm_mr.webp')]);
 const mat=new THREE.MeshStandardMaterial({map:c,normalMap:n,roughnessMap:m,metalnessMap:m,metalness:.3,roughness:1});
 /* eyelids: the skin slides down over the painted eyes */
 mat.onBeforeCompile=s=>{s.uniforms.bk=uni.bk;s.uniforms.skin=uni.skin;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOb=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOb;uniform float bk;uniform vec3 skin;').replace('#include <map_fragment>',`#include <map_fragment>
 if(bk>.01&&vOb.z>.085&&abs(vOb.y-1.430)<.02){float u=(abs(vOb.x)-.0405)/.0232;if(abs(u)<1.){float bs=1.4272+.0040*u,hi=bs+.0168*(1.-u*u*u*u),lo=bs-.0094*(1.-u*u),L=mix(hi,lo,bk);if(vOb.y<hi+.0008&&vOb.y>L-.0010){float e=smoothstep(.0019,.0,abs(vOb.y-L));vec3 k=skin*(.86+.16*smoothstep(L,hi,vOb.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(k,vec3(.035,.018,.012),e*.9),smoothstep(1.,.94,abs(u)));}}}`)};
 const bones=H.bones.map(([nm,pi,x,y,z])=>{const o=new THREE.Bone();o.name=nm;bn[nm]=o;J[nm]=V(x,y,z);par[nm]=pi<0?null:H.bones[pi][0];if(pi>=0){bn[par[nm]].add(o);o.position.copy(J[nm]).sub(J[par[nm]])}else o.position.copy(J[nm]);return o});
 model=new THREE.Group();mesh=new THREE.SkinnedMesh(g,mat);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.updateMorphTargets();model.add(bones[0]);model.add(mesh);model.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));scene.add(model);
 for(const b of H.bones)ord.push(b[0]);
 for(const s of['l','r']){const q=s==='l'?1:-1,d=dirs(V(.042*q,-.080,.012),V(-.3*q,0,.95),s);const h={F:d.F,N:d.N,b:basis(d.F,d.N)};s==='l'?HL=h:HR=h}
 mouth();moves=(await import('./assets/moves_wren.js')).default;fit();measure('run','Joggen');measure('slow','Lopen');gait.walk={land:0};stride('walk');
 const a=proj(V(0,0,0)),e=proj(V(0,1.6,0));W.fx=a[0];W.fy=a[1];W.ph=a[1]-e[1];W.gait=gait;pose({name:'idle'},.016,0);R.render(scene,cam);W.ready=true}
const add=(b,o,x,y,z)=>{o.position.set(x-J[b].x,y-J[b].y,z-J[b].z);bn[b].add(o);o.frustumCulled=false;return o};
function mouth(){const o=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0x35120e,side:THREE.BackSide}));o.scale.set(.0365,.019,.027);add('head',o,0,1.355,.1075);
 const t=new THREE.Mesh(new THREE.CylinderGeometry(.0262,.0252,.0070,24,1,true,-.95,1.9),new THREE.MeshStandardMaterial({color:0xc9bfa8,roughness:.4,side:THREE.DoubleSide}));add('head',t,0,1.3642,.1035)}
/* the movements come from another body: line up the resting poses first */
function fit(){const B=moves.bind,sv=n=>V(...B[n]),al=(a,b,n)=>A[n||a]=Q().setFromUnitVectors(J[b].clone().sub(J[a]).normalize(),sv(b).sub(sv(a)).normalize());
 for(const s of['l','r']){al('upperarm_'+s,'lowerarm_'+s);al('lowerarm_'+s,'hand_'+s);al('thigh_'+s,'calf_'+s);al('calf_'+s,'foot_'+s);const h=s==='l'?HL:HR,side=sv('index_01_'+s).sub(sv('pinky_01_'+s));
  for(const[n,a,b]of[['hand','hand','middle_01'],['fing1','middle_01','middle_02'],['fing2','middle_02','middle_03']]){const d=dirs(sv(b+'_'+s).sub(sv(a+'_'+s)),side,s);A[n+'_'+s]=Q().setFromRotationMatrix(basis(d.F,d.N).multiply(h.b.clone().invert()))}}
 for(const c of Object.values(moves.clips))c.f=Float32Array.from(c.f,v=>v/32767)}
const qa=Q(),qb=Q(),tmp=Q(),I=Q(),SRC={fing1:'middle_01',fing2:'middle_02'};
function sample(c,t,i,o){const n=moves.bones.length,x=((t%c.d)+c.d)%c.d/c.d*(c.n-1),f=Math.floor(x),k=x-f,g=Math.min(f+1,c.n-1);qa.fromArray(c.f,(f*n+i)*4);qb.fromArray(c.f,(g*n+i)*4);return o.copy(qa).slerp(qb,k)}
const low=(c,t)=>{const x=Math.round(((t%c.d)+c.d)%c.d/c.d*(c.n-1))*4,l=c.low;return Math.max(0,Math.min(l[x]-.012,l[x+1]-.012,l[x+2]-.066,l[x+3]-.066))};
const MIXK=.24;
/* one state as a pose: fills o[] with world turns per bone, gives back the height above the ground */
function state(n,o,ph){const C=moves.clips;if(n==='walk'){const a=C.Lopen,b=C.Joggen,ta=(ph+gait.slow.land)*a.d,tb=(ph+gait.run.land)*b.d;moves.bones.forEach((_,i)=>{sample(a,ta,i,o[i]).slerp(sample(b,tb,i,tmp),MIXK)});return 0}
 if(n==='run'){const b=C.Joggen,t=(ph+gait.run.land)*b.d;moves.bones.forEach((_,i)=>sample(b,t,i,o[i]));return low(b,t)}
 const[c,t]=n==='low'?[C.Oppakken,Math.min(rT,C.Oppakken.d-.03)]:n==='high'?[C['Knop indrukken'],Math.min(rT,C['Knop indrukken'].d-.03)]:n==='talk'?[C.Praten,clock]:n==='greet'?[C.Groeten,Math.min(rT,C.Groeten.d-.03)]:n==='slow'?[C.Lopen,ph*C.Lopen.d]:n==='jog'?[C.Joggen,ph*C.Joggen.d]:[C['Rustig staan'],clock];moves.bones.forEach((_,i)=>sample(c,t,i,o[i]));return low(c,t)}
let now=null,from=null,fw=1,h0=0,hf=0;
function apply(){moves.bones.forEach((n,i)=>D[n]=now[i]);
 for(const n of ord){const s=n.slice(-1),k=n.slice(0,-2),src=SRC[k]?SRC[k]+'_'+s:k==='thumb'?'hand_'+s:n,q=D[src]?D[src].clone():I.clone();const a=k==='thumb'?A['hand_'+s]:A[n];if(a)q.multiply(a);const p=par[n];bn[n].quaternion.copy(p?bn[p].userData.w.clone().invert().multiply(q):q);bn[n].userData.w=q}}
const feet=()=>['l','r'].map(s=>[wp(bn['ball_'+s]),wp(bn['foot_'+s])]);
/* put him on the ground: his lowest sole at height h; standing still, his feet stay where they are */
function ground(h,go){bn.root.position.set(0,0,0);model.rotation.y=0;model.updateMatrixWorld(true);const f=feet();let m=9;f.forEach(([b,a],i)=>{const s=i?'r':'l';m=Math.min(m,b.y-J['ball_'+s].y,a.y-J['foot_'+s].y)});const c=f.reduce((t,[b,a])=>t.add(b).add(a),V()).multiplyScalar(.25);bn.root.position.set(go?0:-c.x*.9,h-m,go?0:(.034-c.z)*.9)}
const blank=()=>moves.bones.map(()=>Q());
function measure(k,clip){now=blank();const n=k==='run'?'jog':'slow',N=48,Y=[];for(let i=0;i<N;i++){state(n,now,i/N);apply();ground(0,true);model.updateMatrixWorld(true);Y.push(feet()[0].map(v=>v.clone()))}
 /* landing: the foot is furthest ahead */let b=0;Y.forEach((v,i)=>{if(v[1].z>Y[b][1].z)b=i});gait[k]={land:b/N};stride(k,n)}
function stride(k,n=k){now=blank();const N=48,S=[];for(let i=0;i<N;i++){state(n,now,i/N);apply();ground(0,true);model.updateMatrixWorld(true);S.push(feet().map(([b])=>[b.z,b.y]))}const v=[];for(let i=0;i<N;i++){const j=(i+1)%N;for(const s of[0,1])if(S[i][s][1]<J.ball_l.y+.02&&S[j][s][1]<J.ball_l.y+.02){const d=S[i][s][0]-S[j][s][0];if(d>0)v.push(d*N)}}v.sort((a,b)=>a-b);gait[k].stride=v[v.length>>1]||1}
/* how far one step cycle goes, in his own heights */
Object.defineProperty(W,'cycle',{get:()=>(gait[W.run?'run':'walk']?.stride||1)/1.6});
const palm=s=>bn['fing1_'+s].getWorldPosition(V()).lerp(wp(bn['hand_'+s]),.25);
/* s: name idle|walk|run|low|high|talk|greet, yaw, wd (place in the step cycle), look (left-right) */
function pose(s,dt,t){clock+=dt;const n=s.name,go=n==='walk'||n==='run';if(n!==was){from=now&&was?now.map(q=>q.clone()):null;hf=h0;fw=0;was=n;rT=n==='low'?.12:n==='high'?.2:n==='greet'?.35:0}if(s.at!==undefined)rT=s.at;else
 if(n==='low')rT+=dt*1.35;else if(n==='high')rT+=dt*1.15;else if(n==='greet')rT+=dt;fw=Math.min(1,fw+dt/(n==='low'||n==='high'?.16:.24));
 const P=((s.wd||0)+.04)%1,cur=blank();h0=state(n,cur,P<0?P+1:P);if(from&&fw<1){const k=fw*fw*(3-2*fw);cur.forEach((q,i)=>{q.copy(tmp.copy(from[i]).slerp(q,k))});h0=hf+(h0-hf)*k}now=cur;apply();ground(h0,go);
 if(s.yaw!==undefined)rot=s.yaw;model.rotation.y=rot;model.updateMatrixWorld(true);
 const u=body||new Float32Array(11),z=go?0:n==='idle'?1:.4,lk=Math.max(-.7,Math.min(.7,s.look||0));turn('spine_02',u[3]*.15*z+Math.sin(t*1.8)*.006,u[5]*.3*z+lk*.15,0);turn('neck_01',0,lk*.3,0);turn('head',-u[9]*.4*z,lk*.5+u[8]*.45*z,u[10]*.4*z);
 /* his hand stays clear of the bag */bagW+=((n==='idle'?.15:n==='walk'?.12:n==='run'?.08:0)-bagW)*Math.min(1,dt*6);turn('upperarm_r',0,0,-bagW);
 /* the hand really goes to the thing, and then to the bag on his hip */
 if(s.grab){const G=s.grab,hs=G.s,H=hs==='l'?HL:HR;if(G.w>.01){const sh=wp(bn['upperarm_'+hs]),T=V(G.q.x,Math.max(.05,G.q.y),G.q.z),d=T.clone().sub(sh),l=d.length();d.normalize();const lean=Math.max(0,Math.min(.30,l-.50))*G.w*Math.max(0,Math.min(1,(1.2-T.y)/.35));if(lean>0){const m=V(Math.cos(rot),0,-Math.sin(rot)),q=Q().setFromAxisAngle(m,lean*1.3);for(const n of['spine_01','spine_02'])setW(bn[n],q.clone().multiply(wq(bn[n])))}
   const s2=wp(bn['upperarm_'+hs]),e=T.clone().sub(s2),L=Math.max(.05,e.length()-.085);e.normalize();const w=s2.clone().addScaledVector(e,L),pole=wp(bn['lowerarm_'+hs]);pole.y-=.05;reach(hs,w,pole,G.w);turn('head',.22*G.w,0,0)}
  if(G.bag>.01){const w=model.localToWorld(hs==='r'?V(-.20,.86,.13):V(-.10,.90,.20)),pole=model.localToWorld(hs==='r'?V(-.45,1.0,-.15):V(.35,.95,.10));reach(hs,w,pole,G.bag);turn('head',.30*G.bag,-.25*G.bag,0)}}
 const v1=Math.max(0,Math.sin(t*7.9)),v2=Math.max(0,Math.sin(t*5.6+2));M('jaw',Math.min(1,ta*.78));M('oo',(v1*.55+v2*.3)*ta);M('smile',(n==='greet'?1:.22+.2*tk)*(1-ta*.4));M('brow',n==='greet'?.8:Math.max(0,Math.sin(t*.83))*.8*tk);M('worry',Math.max(0,Math.sin(t*1.3+1))*.5*tk);uni.bk.value=bl;scene.updateMatrixWorld(true)}
W.light=(ls,sky,b,t,u,k,dark)=>{for(let i=0;i<3;i++){const l=ls[i];lamp[i].intensity=0;if(l){lamp[i].position.set(l[0]*4,.8+l[1]*4,l[2]*4);lamp[i].target.position.set(0,.8,0);const m=Math.max(l[3],l[4],l[5],.01);lamp[i].color.setRGB(l[3]/m,l[4]/m*.94,l[5]/m*.88);lamp[i].intensity=.95*m}}if(sky)hemi.color.setRGB(sky[0]*1.05+.1,sky[1]*1.05+.1,sky[2]*1.05+.1);key.intensity=dark?.95:1.35;rim.intensity=dark?.6:1.1;bl=b;ta=t;body=u;tk=k};
W.update=(s,dt,t)=>{if(!W.ready)return null;stamp=t;pose(s,dt,t);setView(W);W.hand=s.grab?proj(palm(s.grab.s)):null;R.setViewport(0,0,CW,CH);R.shadowMap.autoUpdate=true;R.render(scene,cam);return R.domElement};
W.face=(dt,t)=>{if(!W.ready)return null;if(t-stamp>.4||t<stamp)pose({name:'talk'},dt,t);const h=wp(bn.head),a=rot-.12+Math.sin(t*.45)*.10,d=1.72;h.y+=.080;cam2.position.set(h.x+Math.sin(a)*d,h.y+.02,h.z+Math.cos(a)*d);cam2.lookAt(h);cam2.updateMatrixWorld(true);cam2.updateProjectionMatrix();R.shadowMap.autoUpdate=t-stamp>.4;R.clear();R.setViewport(0,0,FS,FS);R.render(scene,cam2);return{c:R.domElement,x:0,y:CH-FS,s:FS}};
window.W3D=W;boot().catch(e=>console.error('Wren',e));
