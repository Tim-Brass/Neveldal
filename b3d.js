/* Bram the smith: Tim's own 3D character (Character Studio), with his own hammer and tongs, his own
   forging, talking and greeting movements, and a face that speaks. */
import * as THREE from 'three';
import {GLTFLoader} from './vendor/jsm/loaders/GLTFLoader.js';
const CW=800,CH=960,FS=480;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(CW,CH,false);R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0x000000,0);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(19,CW/CH,.1,50);cam.position.set(0,1.95,7);cam.lookAt(0,1,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
const cam2=new THREE.PerspectiveCamera(17,1,.05,20);
const hemi=new THREE.HemisphereLight(0xdfe8ec,0x5f5348,1.55);scene.add(hemi);const lamp=[0,1,2].map(()=>{const l=new THREE.DirectionalLight(0xffffff,0);scene.add(l);scene.add(l.target);return l});
const key=new THREE.DirectionalLight(0xe6eef2,1.25);key.position.set(-2,4,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.3,right:1.3,top:2.2,bottom:-.4,near:.5,far:12});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.02;key.shadow.radius=4;scene.add(key);
/* what shines in leather, skin and hair: the fire on one side, daylight on the other, dark beams above */
{const e=new THREE.Scene(),b=(x,y,z,w,h,d,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);e.add(m)};
 b(0,0,0,20,12,20,0x3a322b,.55);b(0,-5.8,0,20,.1,20,0x6b4a34,.5);b(8,0,-4,.4,4,5,0xff8a3a,7);b(3,1,-9,6,2.4,.3,0xffa75a,3.5);b(-8,3,5,.4,6,8,0xcfe2ee,3.2);b(0,5.6,4,9,.2,3,0xdfe9ee,2.4);b(5,4.5,8,3,1.2,.3,0xfff0d8,3);
 const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.55;p.dispose()}
/* the forge stands behind him, to the right */
const fire=new THREE.DirectionalLight(0xffa25e,1.5);fire.position.set(3,1.6,-1.2);scene.add(fire);
const glow=new THREE.PointLight(0xff8a3a,0,2.2,1.6);scene.add(glow);
const B={ready:false,canvas:R.domElement,fx:0,fy:0,ph:1,strike:null,cough:0,lift:.265};
const bn={},J0={},R0={},A={},D={},morph=[];let moves,GRIP,REST,clock=0,gt=0,wG=0,wK=0,wP=0,wk=0;const clean=[];let mixer,acts={},cur=null,model,rot=0,hammer,tongs,iron,HR,HL,S=-1,wW=0,wH=0,wC=0,wT=0,gr=[],heat=1,tk=0,body=null,ta=0,bl=0,stamp=-9,now=0,PT=0;const HITS=[.80,2.07,3.16,4.33,5.43];
const proj=(v,c=cam,w=CW,h=CH)=>{const p=v.clone().project(c);return[(p.x+1)/2*w,(1-p.y)/2*h]};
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
/* how a hand lies in its own space: thumb side, palm, and where a handle would sit */
function hand(s){const h=bn['hand_'+s],o=wp(h),i=wq(h).invert(),f=wp(bn['middle_01_'+s]).sub(o),t=wp(bn['index_01_'+s]).sub(wp(bn['pinky_01_'+s])),n=V();
 const T=t.clone().normalize(),F=f.clone().normalize();T.addScaledVector(F,-T.dot(F)).normalize();if(s==='r')n.crossVectors(T,F).normalize();else n.crossVectors(F,T).normalize();f.applyQuaternion(i);T.applyQuaternion(i);const N=n.clone().applyQuaternion(i);
 return{f,T,N,b:basis(T,N),c:f.clone().multiplyScalar(.86).addScaledVector(N,.034)}}
const aim=(h,t,n)=>Q().setFromRotationMatrix(basis(t,n).multiply(h.b.clone().invert()));
/* the new head: painted close-up laid over the front, eyelids that slide over the painted eyes */
const uni={bk:{value:0},gz:{value:null},gs:{value:null}};
async function kop(o,lijf){const TL=new THREE.TextureLoader(),tx=async(f,c)=>{const t=await TL.loadAsync('./assets/'+f);t.anisotropy=4;if(c)t.colorSpace=THREE.SRGBColorSpace;return t},[b,n,m,g,g2]=await Promise.all([tx('bramk_base.webp',1),tx('bramk_nrm.webp'),tx('bramk_mr.webp'),tx('bram_gezicht.webp',1),tx('bram_zij.webp',1)]);for(const t of[b,n,m])t.flipY=false;g.flipY=true;uni.gz.value=g;uni.gs.value=g2;
 const M=new THREE.MeshStandardMaterial({map:b,normalMap:n,roughnessMap:m,roughness:1,metalness:0,side:THREE.DoubleSide,envMapIntensity:.8});M.normalScale.set(.8,.8);
 M.onBeforeCompile=s=>{s.uniforms.bk=uni.bk;s.uniforms.gz=uni.gz;s.uniforms.gs=uni.gs;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOb,vNb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOb=position;vNb=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOb,vNb;uniform float bk;uniform sampler2D gz,gs;').replace('#include <map_fragment>',`#include <map_fragment>
 float fr=0.;vec3 nb=normalize(vNb);{vec2 q=vec2((-vOb.z+.145)/.28,(vOb.y-1.485)/.30);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 k=texture2D(gs,q);fr=k.a*smoothstep(.30,.62,abs(nb.x));diffuseColor.rgb=mix(diffuseColor.rgb,k.rgb,fr);}}{vec2 q=vec2((vOb.x+.10)/.20,(vOb.y-1.48)/.26);if(vOb.z>.0&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 k=texture2D(gz,q);float f1=k.a*smoothstep(.12,.50,nb.z);fr=max(fr,f1);diffuseColor.rgb=mix(diffuseColor.rgb,k.rgb,f1);}}
 if(vOb.z>.05&&abs(vOb.y-1.6455)<.014){float sd=sign(vOb.x),cx=sd<0.?-.0365:.0330,u=(vOb.x-cx)/.0185;if(abs(u)<1.){float hi=1.6512-.0075*u*u,lo=1.6405+.0028*u*u,L=mix(hi,lo,bk);if(bk>.02&&vOb.y<hi+.0008&&vOb.y>L-.0008){float e=smoothstep(.0014,.0,abs(vOb.y-L));vec3 sk=texture2D(gz,vec2((vOb.x+.10)/.20,(hi+.0022-1.48)/.26),5.5).rgb*(.80+.16*smoothstep(L,hi,vOb.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(sk,vec3(.045,.028,.018),e*.8),smoothstep(1.,.88,abs(u)));}}}`).replace('#include <normal_fragment_maps>','vec3 nBase=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nBase,fr*.75));').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.68,fr);')};
 o.material=M;const l=new THREE.MeshStandardMaterial({map:b,normalMap:n,roughnessMap:m,roughness:1,metalness:0,side:THREE.DoubleSide,envMapIntensity:.8});lijf.material=l}
async function boot(){const get=async m=>{const b=Uint8Array.from(atob((await m).default),c=>c.charCodeAt(0)),buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return new Promise((y,n)=>new GLTFLoader().parse(buf,'',y,n))};
 const[g,gh,gt]=await Promise.all([get(import('./assets/bram8_glb.js')),get(import('./assets/hamer_glb.js')),get(import('./assets/tang_glb.js'))]);model=g.scene;scene.add(model);
 model.traverse(o=>{bn[o.name]=o;if(o.isMesh){o.frustumCulled=false;const m=o.material;if(/plukken|Wimpers/.test(o.name))m.alphaToCoverage=true;if(o.name==='Schort'&&m.normalScale)m.normalScale.multiplyScalar(.55);o.castShadow=!/plukken|Wimpers/.test(o.name);o.receiveShadow=true;if(o.name==='Tanden')m.color.setRGB(.62,.55,.45);for(const t of[m.map,m.normalMap,m.roughnessMap])if(t)t.anisotropy=4;if(o.morphTargetDictionary)morph.push(o)}});{let h,l;model.traverse(o=>{if(o.isMesh&&/Nieuw/.test(o.name))/lijf/.test(o.name)?l=o:h=o});await kop(h,l)}
mixer=new THREE.AnimationMixer(model);for(const c of g.animations)acts[c.name]=mixer.clipAction(c);
 model.traverse(o=>{if(o.isBone){clean.push([o,o.quaternion.clone(),o.position.clone()]);cleanQ[o.name]=o.quaternion.clone()}});
 /* his tools fit his hands as they are; remember how the left hand holds the tongs */
 hammer=gh.scene;tongs=gt.scene;bn.hand_r.add(hammer);bn.hand_l.add(tongs);for(const q of[hammer,tongs])q.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;const m=o.material;if(m.metalness>.3){m.metalness=.6;m.roughness=.42;m.color.multiplyScalar(1.4)}if(/Gloeiend/.test(m.name))iron=o}});
 scene.updateMatrixWorld(true);for(const n in bn){const o=bn[n];if(o.isBone){J0[n]=wp(o);R0[n]=wq(o)}}
 /* his fingers: at rest, and closed round a handle */
 const fing=(clip,at)=>{mixer.stopAllAction();acts[clip].reset().play();mixer.setTime(at);const o={};model.traverse(q=>{if(/^(thumb|index|middle|ring|pinky)_/.test(q.name))o[q.name]=q.quaternion.clone()});return o};GRIP=fing('Smeden',.5);REST=fing('Rustig staan',.5);mixer.stopAllAction();for(const c of clean){c[0].quaternion.copy(c[1]);c[0].position.copy(c[2])}
 moves=(await import('./assets/moves_bram.js')).default;fit();
 scene.updateMatrixWorld(true);S=Math.sign(wp(bn.hand_r).x)||-1;HR=hand('r');HL=hand('l');HL.b=basis(V(-.012,.01,.50),HL.N);
 const a=proj(V(0,0,0)),c=proj(V(0,1.78,0));B.fx=a[0];B.fy=a[1];B.ph=a[1]-c[1];pose('idle',.016,0,0);R.render(scene,cam);B.ready=true}
/* the lamps of the scene, blinking and speech */
B.light=(ls,sky,b,t,u,k)=>{for(let i=0;i<3;i++){const l=ls[i];lamp[i].intensity=0;if(l){lamp[i].position.set(l[0]*4,1+l[1]*4,l[2]*4);lamp[i].target.position.set(0,1,0);const m=Math.max(l[3],l[4],l[5],.01);lamp[i].color.setRGB(l[3]/m,l[4]/m*.92,l[5]/m*.85);lamp[i].intensity=1.25*m}}if(sky)hemi.color.setRGB(sky[0]*1.05+.1,sky[1]*1.05+.1,sky[2]*1.05+.1);bl=b;ta=t;body=u;tk=k};
const M=(n,v)=>{for(const o of morph){const i=o.morphTargetDictionary[n];if(i!==undefined)o.morphTargetInfluences[i]=v}},ez=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* the movements come from another body: line up arms and legs in the resting pose first */
function fit(){HAMB=basis(HAMA,V(.722,.639,-.264)).invert();const B=moves.bind,sv=n=>V(...B[n]);for(const s of['l','r'])for(const[a,b]of[['upperarm','lowerarm'],['lowerarm','hand'],['thigh','calf'],['calf','foot']])A[a+'_'+s]=Q().setFromUnitVectors(J0[b+'_'+s].clone().sub(J0[a+'_'+s]).normalize(),sv(b+'_'+s).sub(sv(a+'_'+s)).normalize());for(const s of['l','r'])A['hand_'+s]=A['lowerarm_'+s];
 for(const c of Object.values(moves.clips))c.f=Float32Array.from(c.f,v=>v/32767);order=[];const go=o=>{if(o.isBone)order.push(o.name);o.children.forEach(go)};go(bn.pelvis);root=bn.pelvis.parent}
let order=[],root;const qa=Q(),qb=Q(),qc=Q();
function sample(c,t,i,o){const n=moves.bones.length,x=((t%c.d)+c.d)%c.d/c.d*(c.n-1),f=Math.floor(x),k=x-f,g=Math.min(f+1,c.n-1);qa.fromArray(c.f,(f*n+i)*4);qb.fromArray(c.f,(g*n+i)*4);return o.copy(qa).slerp(qb,k)}
const lin=(a,w,c,t)=>{const x=((t%c.d)+c.d)%c.d/c.d*(c.n-1),f=Math.floor(x),k=x-f,g=Math.min(f+1,c.n-1),r=[];for(let i=0;i<w;i++)r.push(a[f*w+i]*(1-k)+a[g*w+i]*k);return r};
/* two bones to a spot: for legs as well */
function limb(a,b,c,T,pole,w=1){const A=bn[a],E=bn[b],H=bn[c],p0=wp(A),p1=wp(E),p2=wp(H),la=p0.distanceTo(p1),lb=p1.distanceTo(p2),d=V().subVectors(T,p0),L=Math.min(la+lb-.003,Math.max(.1,d.length()));d.normalize();const k=Math.max(-1,Math.min(1,(la*la+L*L-lb*lb)/(2*la*L))),p=pole.clone().sub(p0);p.addScaledVector(d,-p.dot(d)).normalize();const el=p0.clone().addScaledVector(d,la*k).addScaledVector(p,la*Math.sqrt(1-k*k)),ed=p0.clone().addScaledVector(d,L);setW(A,Q().setFromUnitVectors(p1.sub(p0).normalize(),el.sub(p0).normalize()).multiply(wq(A)),w);const b2=wp(E),c2=wp(H);setW(E,Q().setFromUnitVectors(c2.sub(b2).normalize(),ed.sub(b2).normalize()).multiply(wq(E)),w)}
/* the forearm turns along with the hand, as a real one does */
function spin(s,q,w){const E=bn['lowerarm_'+s],H=bn['hand_'+s],ax=wp(H).sub(wp(E)).normalize(),rest=wq(E).multiply(R0['lowerarm_'+s].clone().invert()).multiply(R0['hand_'+s]),d=q.clone().multiply(rest.invert()),p=ax.x*d.x+ax.y*d.y+ax.z*d.z;let a=2*Math.atan2(p,d.w);if(a>Math.PI)a-=2*Math.PI;if(a<-Math.PI)a+=2*Math.PI;a=Math.max(-1.9,Math.min(1.9,a));setW(E,Q().setFromAxisAngle(ax,a*.55*w).multiply(wq(E)));setW(H,q,w)}
/* a hand round a handle: the tool stays where it has to be, the hand turns round the handle until the wrist is straight */
const HAMA=V(.187,.188,.964).normalize(),HAMG=V(-.047,-.074,.040),HAMS=V(-.0205,-.0421,.3765),TONA=V(-.12,.19,.97).normalize(),TONG=V(.043,-.072,.040);let HAMB;
const RL={l:0,r:0};
function grip(s,Qt,O,a,G,tool,pole,w){const g=O.clone().add(G.clone().applyQuaternion(Qt)),ref=FA[s].clone().addScaledVector(a,-FA[s].dot(a)).normalize();let q,h;for(let i=0;i<2;i++){q=Qt.clone().multiply(Q().setFromAxisAngle(a,RL[s]));h=g.clone().sub(G.clone().applyQuaternion(q));reach(s,h,pole,w);const e=wp(bn['lowerarm_'+s]).sub(h).applyQuaternion(Qt.clone().invert());e.addScaledVector(a,-e.dot(a)).normalize();const r=Math.atan2(ref.clone().cross(e).dot(a),ref.dot(e));RL[s]+=(Math.max(-1.15,Math.min(1.15,r))-RL[s])*.10}
 setW(bn['hand_'+s],q,w);spin(s,q,w);const b=Q().setFromAxisAngle(a,-RL[s]);tool.quaternion.copy(b);tool.position.copy(G).sub(G.clone().applyQuaternion(b))}
const FA={l:V(-.147,.111,-.186).normalize(),r:V(.145,.109,-.183).normalize()};
/* the beat at the anvil: three full blows, two light taps while he turns the iron */
const BEAT=5.6,BL=[[.95,1],[2.05,1],[3.15,1],[3.78,.26],[4.12,.20]],YW=.30,IRON=V(-.040,1.092,.812).applyAxisAngle(V(0,1,0),-YW),TU={lr:0,ld:[-.60,-.08,.80],lp:[.62,.60,.05],b0:.80,b1:.25,a0:-.06,a1:2.0,p1:[-.52,1.42,.42],p2:[-.43,1.60,.10],rp:[-.80,.80,-.15,.45]};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* height of the hammer: 0 on the iron, 1 behind his ear */
function lift(t){t=((t%BEAT)+BEAT)%BEAT;let i=BL.findIndex(b=>t<b[0]);const n=i<0?[BL[0][0]+BEAT,BL[0][1]]:BL[i],p=i<0?BL[BL.length-1]:i?BL[i-1]:[BL[BL.length-1][0]-BEAT,BL[BL.length-1][1]],g=n[0]-p[0],x=t-p[0],a=n[1],dn=a>.5?.235:.12,up=Math.max(.12,g-dn-(a>.5?.13:.03)),bounce=p[1]*.13;
 if(g-x<dn){const d=1-(g-x)/dn;return a*(1-Math.pow(d,2.15))}
 const st=a>.5&&g>1.2?g-1.02:0;return bounce*Math.min(1,x/.07)*(1-sm(st+.05,up,x))+a*sm(st+.05,up,x)}
const HAM=V(0,-.088,.362);
function pose(name,dt,want,t){now=t;clock+=dt;const w=name==='work',f=name==='heat',go=name==='walk',gr_=name==='greet',e=(a,b,s)=>a+(b-a)*Math.min(1,dt*s);
 wW=e(wW,w?1:0,w?3.2:4.5);wH=e(wH,f||go?1:0,4);wC=e(wC,B.cough&&!w&&!f&&!go?1:0,5);wK=e(wK,go?1:0,6);if(gr_&&wG<.02)gt=.2;gt+=dt;wG=e(wG,gr_?1:0,5);wP=e(wP,tk>.4&&!B.cough&&!f&&!w&&!go?1:0,3.5);B.strike=null;
 want+=YW*wW;let d=((want-rot+Math.PI*3)%(Math.PI*2))-Math.PI;rot+=d*Math.min(1,dt*(go?7:4.5));model.rotation.y=0;model.updateMatrixWorld(true);
 const C=moves.clips,tp=Q();wk+=dt*wK;moves.bones.forEach((n,i)=>{const o=sample(C.staan,clock*.9,i,Q());if(wP>.01)o.slerp(sample(C.praten,clock*.85,i,tp),wP);if(wG>.01)o.slerp(sample(C.groeten,Math.min(gt,C.groeten.d-.05),i,tp),wG*(/upperarm_r|clavicle_r/.test(n)?.58:/lowerarm_r|hand_r/.test(n)?1:/spine|pelvis/.test(n)?.3:/head|neck/.test(n)?.5:/arm|hand|clav/.test(n)?.5:0));if(wK>.01)o.slerp(sample(C.lopen,wk*.86,i,tp),wK);D[n]=o});
 /* at work the body itself swings: legs planted, back and shoulders behind every blow */
 if(w&&wW<.05)PT=0;PT+=dt;const bt=PT%BEAT,u=lift(PT),lead=lift(PT+.09),lag=lift(PT-.05);let since=9,hit=null;for(const b of BL){const x=((bt-b[0])%BEAT+BEAT)%BEAT;if(x<since){since=x;hit=b}}const shock=hit[1]*Math.exp(-since/.075)*Math.sin(Math.min(since/.05,1)*Math.PI*.5),turnI=sm(3.35,3.70,bt)-sm(4.55,5.05,bt),I=Q();
 const mixv=(a,b,k)=>a.map((v,i)=>v*(1-k)+b[i]*k);let hv=lin(C.staan.h,3,C.staan,clock*.9),fv=lin(C.staan.v,6,C.staan,clock*.9);if(wP>.01){hv=mixv(hv,lin(C.praten.h,3,C.praten,clock*.85),wP);fv=mixv(fv,lin(C.praten.v,6,C.praten,clock*.85),wP)}if(wG>.01){const g=Math.min(gt,C.groeten.d-.05);}if(wK>.01){hv=mixv(hv,lin(C.lopen.h,3,C.lopen,wk*.86),wK);fv=mixv(fv,lin(C.lopen.v,6,C.lopen,wk*.86),wK)}
 const E=(x,y,z)=>Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
 if(wW>.005){const L=1-lead,tw=-.34*lead+.07,W={pelvis:E(.10+.05*L,tw*.35,0),spine_01:E(.13+.10*L,tw*.55,.02),spine_02:E(.17+.15*L-.02*shock,tw*.80,.03*lead),spine_03:E(.20+.19*L-.03*shock,tw,.05*lead),neck_01:E(.30+.12*L,tw*.35,0),head:E(.40+.10*L+.03*shock,tw*.10-.02,.03),clavicle_l:E(.16+.10*L,tw+.06,.04),clavicle_r:E(.16+.10*L,tw-.05,-.20*lag+.03)};for(const n in W)D[n].slerp(W[n],wW);for(const n of['thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'])D[n].slerp(E(0,/_l/.test(n)?.10:-.42,0),wW);
  hv=mixv(hv,[-.012-.020*lead,-.022-.022*L-.008*shock,-.055+.035*L],wW);fv=mixv(fv,[.165,.160,.150,-.225,.160,-.150],wW)}
 bn.pelvis.userData.w=null;const rw=wq(root);for(const n of order){const o=bn[n];let q;if(D[n]){q=D[n].clone();if(A[n])q.multiply(A[n]);q.multiply(R0[n])}else{const f0=REST[n];o.quaternion.copy(f0?f0:cleanQ[n]);if(f0&&GRIP[n]){const k=/_r$/.test(n)?wW:Math.max(wW,wH);if(k>.01)o.quaternion.slerp(GRIP[n],k)}o.userData.w=o.parent.userData.w.clone().multiply(o.quaternion);continue}
  const p=o.parent.userData.w||rw;o.quaternion.copy(p.clone().invert().multiply(q));o.userData.w=q}
 bn.pelvis.position.copy(root.worldToLocal(J0.pelvis.clone().add(V(hv[0]*.9,hv[1]*.9-.004,hv[2]*.9))));model.updateMatrixWorld(true);
 for(const[s,k]of[['l',0],['r',3]]){const T=V(fv[k],fv[k+1]-.160+J0['foot_'+s].y,fv[k+2]+.045),fq=wq(bn['foot_'+s]),kn=wp(bn['calf_'+s]).add(V((s==='l'?.10:-.10),0,.6));limb('thigh_'+s,'calf_'+s,'foot_'+s,T,kn);setW(bn['foot_'+s],fq)}
 const X=v=>v,eff=wW*Math.max(0,1-Math.min(Math.abs(since),Math.abs(BEAT))/.22)*hit[1];
 heat=f?Math.min(1.15,heat+dt*.30):Math.max(.30,heat-dt*.075);iron.material.emissiveIntensity=heat*1.9;iron.material.emissive.setRGB(1,.13+.20*heat,.015+.035*heat*heat);
 if(wW>.005){/* left hand: the tongs keep the iron on the anvil, and roll it over between the blows */
  const tip=IRON.clone().add(V(0,.030*Math.sin(turnI*Math.PI)-.003*shock,-.012*Math.sin(turnI*Math.PI))),z=V(TU.ld[0]+.02*turnI,TU.ld[1]-.03*shock,TU.ld[2]).normalize(),x0=V(0,1,0).cross(z).normalize(),yy=z.clone().cross(x0),ro=1.15*turnI+TU.lr,x=x0.clone().multiplyScalar(Math.cos(ro)).addScaledVector(yy,Math.sin(ro)),q=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,z.clone().cross(x),z)),T=tip.clone().sub(V(-.012,.01,.50).applyQuaternion(q));grip('l',q,T,TONA,TONG,tongs,V(...TU.lp),wW);
  /* right hand: from the iron, forward and up in an arc, to behind his ear; the head of the hammer comes last */
  const lk=Math.max(Math.max(0,1-BL.reduce((m,b)=>Math.min(m,((b[0]-bt)%BEAT+BEAT)%BEAT),9)/.09),1-sm(.03,.16,since)),v=u*lk+lag*(1-lk),be=TU.b0+(TU.b1-TU.b0)*v,an=TU.a0+(TU.a1-TU.a0)*v,frame=(be,an)=>{const h=V(Math.sin(be),0,Math.cos(be)),z=h.clone().multiplyScalar(Math.cos(an)).add(V(0,Math.sin(an),0)),y=h.clone().multiplyScalar(-Math.sin(an)).add(V(0,Math.cos(an),0));return Q().setFromRotationMatrix(basis(z,y).multiply(HAMB))};
  const top=tip.clone().add(V(0,.018,0)),Qh=frame(be,an),o0=top.sub(HAMS.clone().applyQuaternion(frame(TU.b0,TU.a0))),p1=V(...TU.p1),p2=V(...TU.p2),a=1-u,O=o0.multiplyScalar(a*a).addScaledVector(p1,2*a*u).addScaledVector(p2,u*u);O.y+=.010*shock;
  grip('r',Qh,O,HAMA,HAMG,hammer,V(TU.rp[0],TU.rp[1]+TU.rp[3]*u,TU.rp[2]-.10*u),wW)}
 if(w&&wW>.9)for(const b of BL)if(PTo!==null){const a=PTo%BEAT;if(a<b[0]&&bt>=b[0]&&bt-a<.6&&b[1]>.5)B.strike=proj(IRON.clone().applyAxisAngle(V(0,1,0),rot))}PTo=PT;
 const bu=body||new Float32Array(11),zz=(1-wW)*(gr_?.4:1);turn('spine_01',.08*wH+bu[3]*.16*zz,0,0);turn('spine_02',.04*wC*(1+.8*Math.sin(t*15)),bu[5]*.25*zz,0);turn('spine_03',.06*wC*Math.max(0,Math.sin(t*15)),0,0);
 const Dq=Q(),Dv=v=>v.normalize();
 if(wH>.01){const q=aim(HL,Dv(V(0,.02,1)),Dv(V(S,-.25,0))),off=V(-.012,.01,.50),tpp=go?V(-S*.16,.98,.86):V(-S*.10,1.13+Math.sin(t*1.7)*.012,.98);reach('l',tpp.sub(off.applyQuaternion(q)),V(-S*.9,.75,-.3),wH);setW(bn.hand_l,q,wH)}
 if(wC>.01){const m=wp(bn.head).add(V(0,0,.19));m.y-=.135;const q=aim(HR,Dv(V(-S*.2,1,.1)),Dv(V(-S*.4,0,-1)));reach('r',m.sub(HR.f.clone().multiplyScalar(1.2).applyQuaternion(q)),V(S*.8,.9,.2),wC);setW(bn.hand_r,q,wC)}
 turn('head',.10*wH+.10*wC-bu[9]*.3*zz,bu[8]*.35*zz,bu[10]*.3*zz);
 const v1=Math.max(0,Math.sin(t*7.3)),v2=Math.max(0,Math.sin(t*5.1+2));uni.bk.value=Math.min(1,Math.max(bl,eff*.85,wW*.28));M('eyeSquint',.15+.30*wW);M('jawOpen',Math.min(1,ta*.42+wC*.25*Math.max(0,Math.sin(t*15))));M('lipsPart',ta*.18);M('mouthPucker',v1*.25*ta);M('mouthFunnel',v2*.20*ta);M('mouthStretch',(1-v1)*.16*ta);M('mouthGrimace',eff*.35);M('mouthPress',.35*wW*(1-eff));
 M('mouthSmile',gr_?.45:.14*tk*(1-wC));M('browDown',.30*wW+eff*.3+wC*.3+Math.max(0,Math.sin(t*1.9))*.18*tk);M('browInnerUp',Math.max(0,Math.sin(t*1.3+1))*.4*tk);M('browUp',gr_?.45:Math.max(0,Math.sin(t*.83))*.25*tk);
 fire.intensity=.62+Math.sin(t*11)*.14+Math.sin(t*23+1)*.1+wH*.5;model.rotation.y=rot;scene.updateMatrixWorld(true);glow.position.copy(bn.hand_l.localToWorld(V(-.012,.01,.50)));glow.intensity=.35*heat*Math.max(wW,wH)+.5*wW*Math.exp(-since/.05)*hit[1]}
let PTo=null;const cleanQ={};
/* returns the drawn canvas; strike is set only on the frame in which the hammer lands */
B.update=(name,dt,want,t)=>{if(!B.ready)return null;stamp=t;pose(name,dt,want,t);if(B.skip)return null;hammer.visible=wW>.4;tongs.visible=wW>.4||wH>.4;R.setViewport(0,0,CW,CH);R.shadowMap.autoUpdate=true;R.render(scene,cam);return R.domElement};
/* close-up for the conversations: 1100 x 1100, bottom left corner of the canvas */
B.face=(dt,t)=>{if(!B.ready)return null;if(t-stamp>.4||t<stamp)pose('idle',dt,0,t);const h=wp(bn.head),a=rot-.10+Math.sin(t*.45)*.10,d=1.62;h.y+=.045;cam2.position.set(h.x+Math.sin(a)*d,h.y+.05,h.z+Math.cos(a)*d);cam2.lookAt(h);cam2.updateMatrixWorld(true);cam2.updateProjectionMatrix();R.shadowMap.autoUpdate=t-stamp>.4;const v=hammer.visible;hammer.visible=tongs.visible=false;R.setScissorTest(false);R.clear();R.setViewport(0,0,FS,FS);R.render(scene,cam2);hammer.visible=tongs.visible=v;return{c:R.domElement,x:0,y:CH-FS,s:FS}};
B.reset=()=>{rot=0};B.TU=TU;B.dbg=()=>{model.rotation.y=0;model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(hammer),i=new THREE.Box3().setFromObject(iron),r=v=>v.toArray().map(q=>+q.toFixed(3));const h=r(bn.hand_r.localToWorld(HAM.clone())),t=r(bn.hand_l.localToWorld(V(-.012,.01,.50)));return{PT:+(PT%BEAT).toFixed(3),u:+lift(PT).toFixed(3),wW:+wW.toFixed(3),ham:[r(b.min),r(b.max)],iron:[r(i.min),r(i.max)],h,t,hr:r(wp(bn.hand_r))}};B.BT=x=>{PT=x;wW=0};
window.B3D=B;let aan=0;B.haal=()=>{if(!aan){aan=1;boot().catch(e=>console.error('Bram',e))}};
