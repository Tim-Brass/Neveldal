/* A villager made from a still 3D model (Meshy): the skeleton, the hands, the talking mouth, the blinking eyes and the
   borrowed movements are added here. Ottilie, keeper of the lighthouse, with her glasses and her oil can. */
import * as THREE from 'three';
const CW=580,CH=777,FS=480;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=(x=0,y=0,z=0,w=1)=>new THREE.Quaternion(x,y,z,w);
const R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(CW,CH,false);R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0x000000,0);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(17,CW/CH,.1,50);cam.position.set(0,1.6,7);cam.lookAt(0,.86,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
const cam2=new THREE.PerspectiveCamera(17,1,.05,20);
const hemi=new THREE.HemisphereLight(0xdfe8ec,0x6a6250,1.75);scene.add(hemi);const lamp=[0,1,2].map(()=>{const l=new THREE.DirectionalLight(0xffffff,0);scene.add(l);scene.add(l.target);return l});
const key=new THREE.DirectionalLight(0xfff3e2,1.35);key.position.set(-2,4,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.1,right:1.1,top:1.9,bottom:-.3,near:.5,far:12});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.015;key.shadow.radius=4;scene.add(key);
const rim=new THREE.DirectionalLight(0xdcebf2,1.1);rim.position.set(2.4,2.6,-3);scene.add(rim);
/* open sky above, grass and stone below: what shines in leather, brass and hair */
{const e=new THREE.Scene(),b=(x,y,z,w,h,d,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);e.add(m)};
 b(0,0,0,20,12,20,0x8b989c,.6);b(0,-5.8,0,20,.1,20,0x55603c,.6);b(0,5.7,0,18,.1,18,0xd6e4ea,1.3);b(-7,3.4,5,.4,3,5,0xfff2dc,4.5);b(7,2,-6,.4,3,4,0xe6f0f4,2.4);
 const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.5;p.dispose()}
const O={ready:false,canvas:R.domElement,fx:0,fy:0,ph:1};
const bn={},J={},par={},A={},D={};let model,mesh,rot=0,body=null,ta=0,bl=0,tk=0,stamp=-9,moves,HL,HR,can,uni={bk:{value:0},skin:{value:new THREE.Color(.74,.42,.25)}},wT=0,wG=0,wM=0,clock=0,gt=0;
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
function setView(o){const v=o.view||{pitch:.12,az:0,dist:7},d=v.dist,p=v.pitch,a=v.az;cam.fov=2*Math.atan(2.12/2/d)*57.29578;cam.position.set(-Math.sin(a)*Math.cos(p)*d,.84+Math.sin(p)*d,Math.cos(a)*Math.cos(p)*d);cam.lookAt(0,.84,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();const f=proj(V(0,0,0)),t=proj(V(0,1.6,0));o.fx=f[0];o.fy=f[1];o.ph=f[1]-t[1]}
async function boot(){const b=Uint8Array.from(atob((await import('./assets/ottilie_mesh.js')).default),c=>c.charCodeAt(0)),buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl;
 const TY={'<i2':Int16Array,'|i1':Int8Array,'<u2':Uint16Array,'|u1':Uint8Array,'<u4':Uint32Array},arr=([o,n,t])=>new TY[t](buf,base+o,n),p=H.parts,g=new THREE.BufferGeometry(),pos=Float32Array.from(arr(p.pos),v=>v*H.qs);
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(arr(p.nrm),3,true));g.setAttribute('uv',new THREE.BufferAttribute(arr(p.uv),2,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(arr(p.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(arr(p.sw),4,true));g.setIndex(new THREE.BufferAttribute(arr(p.idx),1));
 const hid=arr(p.hid),names=Object.keys(H.shapes);g.morphTargetsRelative=true;g.morphAttributes.position=names.map(n=>{const s=arr(H.shapes[n]),a=new Float32Array(H.n*3);for(let i=0;i<hid.length;i++)for(let k=0;k<3;k++)a[hid[i]*3+k]=s[i*3+k]/32767*.02;const q=new THREE.BufferAttribute(a,3);q.name=n;return q});
 const TL=new THREE.TextureLoader(),tx=async(f,srgb)=>{const t=await TL.loadAsync('./assets/'+f);t.flipY=false;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t},[c,n,m]=await Promise.all([tx('ottilie_base.webp',1),tx('ottilie_nrm.webp'),tx('ottilie_mr.webp')]);
 const mat=new THREE.MeshStandardMaterial({map:c,normalMap:n,roughnessMap:m,metalnessMap:m,metalness:.35,roughness:1});
 /* eyelids: the skin slides down over the painted eyes */
 mat.onBeforeCompile=s=>{s.uniforms.bk=uni.bk;s.uniforms.skin=uni.skin;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOb=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOb;uniform float bk;uniform vec3 skin;').replace('#include <map_fragment>',`#include <map_fragment>
 if(bk>.01&&vOb.z>.075&&abs(vOb.y-1.433)<.02){float u=(abs(vOb.x)-.0352)/.0192;if(abs(u)<1.){float hi=1.4407-.0118*u*u,lo=1.4252+.0038*u*u,L=mix(hi,lo,bk);if(vOb.y<hi+.0006&&vOb.y>L-.0009){float e=smoothstep(.0016,.0,abs(vOb.y-L));vec3 k=skin*(.86+.16*smoothstep(L,hi,vOb.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(k,vec3(.05,.025,.015),e*.8),smoothstep(1.,.90,abs(u)));}}}`)};
 const bones=H.bones.map(([nm,pi,x,y,z])=>{const o=new THREE.Bone();o.name=nm;bn[nm]=o;J[nm]=V(x,y,z);par[nm]=pi<0?null:H.bones[pi][0];if(pi>=0){bn[par[nm]].add(o);o.position.copy(J[nm]).sub(J[par[nm]])}else o.position.copy(J[nm]);return o});
 model=new THREE.Group();mesh=new THREE.SkinnedMesh(g,mat);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.updateMorphTargets();model.add(bones[0]);model.add(mesh);model.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));scene.add(model);
 for(const s of['l','r']){const q=s==='l'?1:-1,d=dirs(V(.036*q,-.076,.012),V(-.3*q,0,.95),s);const h={F:d.F,N:d.N,b:basis(d.F,d.N)};s==='l'?HL=h:HR=h}
 mouth();glasses();oilcan();
 moves=(await import('./assets/moves_kind.js')).default;fit();
 const a=proj(V(0,0,0)),e=proj(V(0,1.6,0));O.fx=a[0];O.fy=a[1];O.ph=a[1]-e[1];pose('idle',.016,0,0);R.render(scene,cam);O.ready=true}
const add=(b,o,x,y,z)=>{o.position.set(x-J[b].x,y-J[b].y,z-J[b].z);bn[b].add(o);o.traverse(q=>{q.frustumCulled=false;if(q.isMesh)q.castShadow=true});return o};
function mouth(){const o=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0x30100c,side:THREE.BackSide}));o.scale.set(.0335,.019,.024);add('head',o,0,1.359,.0955);o.castShadow=false;
 const t=new THREE.Mesh(new THREE.CylinderGeometry(.0235,.0225,.0065,24,1,true,-.95,1.9),new THREE.MeshStandardMaterial({color:0xb9a98c,roughness:.45,side:THREE.DoubleSide}));add('head',t,0,1.3672,.0905);t.castShadow=false}
const brass=()=>new THREE.MeshStandardMaterial({color:0xb98a3a,metalness:.75,roughness:.33});
function glasses(){const m=brass(),g=new THREE.Group();for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.0225,.00105,10,48),m);r.position.set(s*.0325,0,0);r.rotation.y=s*.16;g.add(r);const l=new THREE.Mesh(new THREE.CircleGeometry(.0222,40),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.07,roughness:.05,metalness:0,specularIntensity:1}));l.position.copy(r.position);l.rotation.y=s*.16;l.castShadow=false;g.add(l);
  const c=new THREE.CatmullRomCurve3([V(s*.0546,.004,-.0035),V(s*.069,.006,-.018),V(s*.083,.005,-.055),V(s*.088,.0,-.088)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(c,24,.0009,8),m))}
 const b=new THREE.CatmullRomCurve3([V(-.0105,.003,.0035),V(0,.0065,.0075),V(.0105,.003,.0035)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(b,16,.00105,8),m));g.rotation.x=.05;O.glasses=add('head',g,0,1.4215,.1285)}
function oilcan(){const m=brass(),g=new THREE.Group(),pr=[[0,0],[.040,0],[.0425,.003],[.043,.008],[.0425,.040],[.040,.047],[.030,.053],[.015,.057],[.012,.064],[.0135,.066],[.0135,.070],[.006,.071],[.004,.088],[.0115,.089],[.012,.092],[0,.093]].map(q=>new THREE.Vector2(...q));g.add(new THREE.Mesh(new THREE.LatheGeometry(pr,48),m));
 const sp=new THREE.CatmullRomCurve3([V(.030,.045,.004),V(.052,.066,.008),V(.072,.100,.012),V(.088,.120,.014),V(.106,.124,.016)]),tb=new THREE.TubeGeometry(sp,40,.0042,10),a=tb.attributes.position;for(let i=0;i<=40;i++){const c=sp.getPointAt(i/40),k=1.5-.85*i/40;for(let j=0;j<=10;j++){const n=i*11+j;a.setXYZ(n,c.x+(a.getX(n)-c.x)*k,c.y+(a.getY(n)-c.y)*k,c.z+(a.getZ(n)-c.z)*k)}}tb.computeVertexNormals();g.add(new THREE.Mesh(tb,m));
 const h=new THREE.CatmullRomCurve3([V(-.038,.048,0),V(-.062,.052,0),V(-.074,.034,0),V(-.066,.012,0),V(-.042,.010,0)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(h,24,.0034,8),m));g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});can=g;scene.add(g)}
/* the movements come from another body: line up the resting poses first */
function fit(){const B=moves.bind,sv=n=>V(...B[n]);for(const s of['l','r']){for(const[a,b,ta,tb]of[['upperarm','lowerarm','upperarm','lowerarm'],['lowerarm','hand','lowerarm','hand']])A[a+'_'+s]=Q().setFromUnitVectors(J[tb+'_'+s].clone().sub(J[ta+'_'+s]).normalize(),sv(b+'_'+s).sub(sv(a+'_'+s)).normalize());
  const d=dirs(sv('middle_01_'+s).sub(sv('hand_'+s)),sv('index_01_'+s).sub(sv('pinky_01_'+s)),s),h=s==='l'?HL:HR;A['hand_'+s]=Q().setFromRotationMatrix(basis(d.F,d.N).multiply(h.b.clone().invert()))}
 for(const c of Object.values(moves.clips))c.f=Float32Array.from(c.f,v=>v/32767)}
const qa=Q(),qb=Q();
function sample(c,t,i,o){const n=moves.bones.length,x=(t%c.d)/c.d*(c.n-1),f=Math.floor(x),k=x-f,g=Math.min(f+1,c.n-1);qa.fromArray(c.f,(f*n+i)*4);qb.fromArray(c.f,(g*n+i)*4);return o.copy(qa).slerp(qb,k)}
const tmp=Q(),I=Q();
/* name: idle | talk | greet */
function pose(name,dt,want,t){clock+=dt;const e=(a,b,s)=>a+(b-a)*Math.min(1,dt*s);wT=e(wT,name==='talk'?1:0,4);if(name==='greet'&&wG<.02)gt=.35;gt+=dt;wG=e(wG,name==='greet'?1:0,5);
 let d=((want-rot+Math.PI*3)%(Math.PI*2))-Math.PI;rot+=d*Math.min(1,dt*3);model.rotation.y=0;
 const C=moves.clips;moves.bones.forEach((n,i)=>{const o=sample(C['Rustig staan'],clock*.8,i,Q());if(wT>.01)o.slerp(sample(C.Praten,clock*.85,i,tmp),wT);if(wG>.01)o.slerp(sample(C.Groeten,Math.min(gt,C.Groeten.d-.05),i,tmp),wG);if(!/arm|hand|middle/.test(n))o.copy(tmp.copy(I).slerp(o,/pelvis/.test(n)?.25:.6));D[n]=o});
 for(const n in bn){let q=D[n]?D[n].clone():/fing|thumb/.test(n)?D['hand_'+n.slice(-1)].clone().multiply(A['hand_'+n.slice(-1)]):I.clone();if(A[n])q.multiply(A[n]);const p=par[n];bn[n].quaternion.copy(p?bn[p].userData.w.clone().invert().multiply(q):q);bn[n].userData.w=q}
 bn.pelvis.position.y=J.pelvis.y+Math.sin(t*1.6)*.0012;model.updateMatrixWorld(true);
 const u=body||new Float32Array(11),lk=Math.max(-.6,Math.min(.6,O.look||0)),br=Math.sin(t*1.7);turn('spine_02',.045+u[3]*.12,u[5]*.25+lk*.12,0);turn('spine_03',.03+br*.008,0,0);turn('neck_01',-.03,lk*.25,0);turn('head',-.03-u[9]*.35+Math.sin(t*2.7)*.03*tk,lk*.4+u[8]*.35,u[10]*.35+Math.sin(t*1.1)*.03*tk);
 /* both hands round her oil can; when she talks the right one is free to help */
 const hr=1-Math.max(wT,wG),hl=1,c=V(.012,.872+br*.0015,.232);{const q=lay(HL,V(-.62,.10,.78),V(-.62,.45,-.62)),w=V(.118,.853+br*.0015,.158);reach('l',w,V(.42,.95,-.12),hl);setW(bn.hand_l,q,hl)}
 if(hr>.01){const q=lay(HR,V(.60,.02,.80),V(.75,.15,-.55));reach('r',V(-.120,.893+br*.0015,.160),V(-.42,.97,-.12),hr);setW(bn.hand_r,q,hr)}
 /* free arms stay outside her wide skirt */
 if(hr<.99){const h=wp(bn.hand_r),f=Math.max(0,.17-h.z)*Math.max(0,1-Math.abs(h.x)/.40)*(h.y<1?1:0);if(f>0){const q=wq(bn.hand_r);h.z+=f*(1-hr);reach('r',h,wp(bn.lowerarm_r),1);setW(bn.hand_r,q)}}
 const curl=(s,a,b,th)=>{const h=s==='l'?HL:HR,ax=h.F.clone().cross(h.N).normalize();bn['fing1_'+s].quaternion.copy(Q().setFromAxisAngle(ax,a));bn['fing2_'+s].quaternion.copy(Q().setFromAxisAngle(ax,b));bn['thumb_'+s].quaternion.copy(Q().setFromAxisAngle(ax,th))};
 curl('l',.55,.60,.12);curl('r',.18+hr*.52,.20+hr*.55,.12);
 can.position.copy(c);can.rotation.set(.05,-.25,-.03);can.updateMatrix();
 model.rotation.y=rot;can.position.applyAxisAngle(V(0,1,0),rot);can.rotation.y+=rot;scene.updateMatrixWorld(true);
 const v1=Math.max(0,Math.sin(t*7.1)),v2=Math.max(0,Math.sin(t*4.9+2));wM=ta;M('jaw',Math.min(1,ta*.80));M('oo',(v1*.55+v2*.35)*ta);M('smile',(name==='greet'?.8:.25+.25*tk)*(1-ta*.4));M('brow',Math.max(0,Math.sin(t*.9))*.8*tk+(name==='greet'?.5:0));M('worry',.25+Math.max(0,Math.sin(t*.6+1))*.6*tk);uni.bk.value=bl}
O.light=(ls,sky,b,t,u,k,dark)=>{for(let i=0;i<3;i++){const l=ls[i];lamp[i].intensity=0;if(l){lamp[i].position.set(l[0]*4,.8+l[1]*4,l[2]*4);lamp[i].target.position.set(0,.8,0);const m=Math.max(l[3],l[4],l[5],.01);lamp[i].color.setRGB(l[3]/m,l[4]/m*.94,l[5]/m*.88);lamp[i].intensity=.95*m}}if(sky)hemi.color.setRGB(sky[0]*1.05+.1,sky[1]*1.05+.1,sky[2]*1.05+.1);key.intensity=dark?.95:1.35;rim.intensity=dark?.6:1.1;bl=b;ta=t;body=u;tk=k};
O.update=(name,dt,yaw,t)=>{if(!O.ready)return null;stamp=t;pose(name,dt,yaw,t);setView(O);R.setViewport(0,0,CW,CH);R.shadowMap.autoUpdate=true;R.render(scene,cam);return R.domElement};
O.face=(dt,t)=>{if(!O.ready)return null;if(t-stamp>.4||t<stamp)pose('talk',dt,0,t);const h=wp(bn.head),a=rot+.10+Math.sin(t*.45)*.10,d=1.50;h.y+=.065;cam2.position.set(h.x+Math.sin(a)*d,h.y+.02,h.z+Math.cos(a)*d);cam2.lookAt(h);cam2.updateMatrixWorld(true);cam2.updateProjectionMatrix();R.shadowMap.autoUpdate=t-stamp>.4;R.clear();R.setViewport(0,0,FS,FS);R.render(scene,cam2);return{c:R.domElement,x:0,y:CH-FS,s:FS}};
window.V3D=window.V3D||{};window.V3D.ottilie=O;boot().catch(e=>console.error('Ottilie',e));
