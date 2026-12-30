/* Animals: birds, ducks, fish, frogs, butterflies and dragonflies. Everything is drawn here by code.
   The game hands over its state in step(). */
window.LIFE=(()=>{
let mood='day',fed=0,S,T=0,started=false,snd=true,cx,SX,hs;/* handed over by the game every frame */
const R=Math.random,r=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],sin=Math.sin,PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* sp: which small birds; g: places on the ground [x0,x1,y]; p: perches [x,y,size]; fish: water [x0,x1,y0,y1,length]; jump: where fish leap; frog: [x,y,size,facing] and the water next to it */
const CF={
 village:{sp:['sparrow','sparrow','robin','sparrow'],g:[[380,620,730],[900,1240,740],[350,1200,880]],p:[[152,292,26],[838,352,20]],drops:1},
 lighthouse:{sp:['sparrow','robin'],g:[[560,900,760],[380,620,880]],p:[[336,590,24],[1440,570,22]],gulls:4},
 meadow:{sp:['sparrow','sparrow','tit'],g:[[420,860,610],[300,800,860]],p:[[305,408,24],[1352,430,24]],swallow:4,fly:4,flock:1},
 orchard:{sp:['robin','tit','sparrow','robin'],g:[[250,760,680],[560,900,820],[1180,1400,620]],p:[[198,418,20],[655,415,20],[1168,470,24]],fly:2,flock:1},
 beekeeper:{sp:['tit','robin'],g:[[380,760,790],[520,900,900]],p:[[1040,440,18]],fly:4},
 overlook:{sp:['sparrow'],g:[[430,820,700]],gulls:7,p:[]},
 lake:{duck:[[640,1310,418,450],34],jump:[[700,1300,400,480]],rise:[690,1300,370,455],frog:[[742,668,36,1],[655,662,34,1]],pool:[[800,640],[735,615]],dfly:3,gulls:2,swallow:2,sp:['sparrow'],g:[[420,760,850]],p:[[800,588,24]]},
 island:{fish:[[90,1440,845,985,70],7],duck:[[220,1300,880,930],84],jump:[[200,1350,860,960]],frog:[[632,813,34,-1],[1292,718,30,1],[494,748,34,1]],pool:[[660,860],[1210,770],[440,850]],dfly:4,gulls:2,flock:1},
 baai:{gulls:4},
 werf:{sp:['sparrow','robin'],g:[[320,620,690],[380,700,860]],p:[[600,96,16]],gulls:7,flock:1},
 haven:{sp:['sparrow','sparrow'],g:[[420,980,760],[500,900,840]],p:[[860,410,16],[1072,416,14]],gulls:4,flock:1},
 plein:{sp:['sparrow','sparrow','robin'],g:[[640,900,600],[700,1000,770],[250,900,820]],p:[[470,357,18],[1250,372,18]],gulls:3,flock:1},
 smithy:{sp:['sparrow','robin'],g:[[260,560,760],[380,700,900]],p:[[78,430,22]]},
 crossroads:{sp:['sparrow','sparrow'],g:[[420,760,760],[900,1200,800]],p:[],crow:[768,100,58],flock:1,fly:2},
 mill:{sp:['sparrow','sparrow','robin'],g:[[420,760,800],[640,1000,880],[960,1140,770]],p:[[690,598,22],[362,592,22]],flock:1,fly:2},
 wood:{crow:[0,0,0],sp:['robin'],g:[[620,980,840]],p:[[395,476,22]]},
 marsh:{fish:[[430,680,480,640,44],3,[960,1290,560,640,44]],jump:[[450,660,520,620],[960,1280,560,630]],frog:[[976,692,40,1],[560,712,42,1],[1262,712,42,-1],[232,742,42,1]],pool:[[1010,640],[560,650],[1200,650],[430,680]],dfly:5,bub:1},
 cave:{drops:1}
};
delete CF.wood.crow;
let k='',c={},A=[],F=[],RG=[],SPL=[],calls=0,nextJump=0,nextRise=0;
const near=(x,y,d)=>started&&Math.hypot(S.x-x,(S.y-y)*1.5)<d;
const sx=(x,y)=>x+SX(x,Math.min(1010,Math.max(4,y)));
function ring(x,y,str=1,max=90,sp=60){if(RG.length>5)RG.shift();RG.push({x,y,a:0,str,max,sp})}
function splash(x,y,n,v){for(let i=0;i<n;i++)SPL.push({x:x+r(-5,5),y,b:y,vx:r(-.45,.45)*v,vy:-r(.5,1)*v,s:r(1,2.6)});ring(x,y,1,110,70)}
function plop(x,v=.5,rate=1){if(snd)SOUND.play('drop',x,v,rate,.25)}

/* ---------- drawing ---------- */
const ell=(g,x,y,a,b,t=0)=>{g.beginPath();g.ellipse(x,y,a,b,t,0,6.3)};
const lin=(g,x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach((v,i)=>q.addColorStop(i/(s.length-1),v));return q};
const path=(g,p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)g.bezierCurveTo(p[i],p[i+1],p[i+2],p[i+3],p[i+4],p[i+5]);g.closePath()};
const SPC={sparrow:{b:['#8d6a48','#6c4c30'],u:'#cfc3ae',h:'#7b7c78',w:'#5a3c24',k:'#3a3026',bar:'#e9ddc4'},robin:{b:['#7d6c55','#5d4e3c'],u:'#e6dfd0',h:'#75644e',w:'#54452f',k:'#3a3026',br:'#d9682a'},tit:{b:['#7f955a','#5d7444'],u:'#e8cf55',h:'#3f6fa3',w:'#4b7296',k:'#2b2f36',bar:'#eef2f4',ch:'#f2f4ee'},crow:{b:['#30353d','#14171c'],u:'#23272e',h:'#262b33',w:'#1b1f26',k:'#15171a',sh:'#5d6f8c'}};
/* a bird that stands: 1 unit = its body length, feet at 0,0, looks to the right */
function bird(g,s,q,o){if(window.VOGEL5&&VOGEL5(g,s,q===SPC.robin?0:q===SPC.sparrow?1:q===SPC.tit?2:-1,(o.peck||0)>.45?1:0,0))return;const pk=o.peck||0;g.save();g.scale(s,s);g.lineCap='round';g.lineJoin='round';
 g.strokeStyle='#6a4a34';g.lineWidth=.045;g.beginPath();g.moveTo(-.02,-.26);g.lineTo(-.04,0);g.lineTo(.07,0);g.moveTo(.09,-.26);g.lineTo(.08,.01);g.lineTo(.19,.01);g.stroke();
 g.translate(0,-.42);g.rotate(pk*.75-.12);
 /* tail */g.fillStyle=q.w;g.save();g.translate(-.36,.02);g.rotate((o.tail||0)-.1);g.beginPath();g.moveTo(.08,-.09);g.lineTo(-.40,-.05);g.lineTo(-.42,.05);g.lineTo(.08,.09);g.fill();g.restore();
 /* body and breast */path(g,[-.42,-.02,-.3,-.26,.1,-.34,.33,-.22,.47,-.1,.40,.2,.12,.24,-.12,.26,-.36,.14,-.42,-.02]);g.fillStyle=lin(g,0,-.3,0,.26,q.b[0],q.b[1],q.u,q.u);g.fill();g.strokeStyle='rgba(22,14,8,.55)';g.lineWidth=.022;g.stroke();
 if(q.br){path(g,[.16,-.24,.34,-.26,.46,-.1,.40,.06,.34,.2,.16,.2,.10,.06,.08,-.06,.10,-.18,.16,-.24]);g.fillStyle=q.br;g.fill()}
 /* folded wing with feathers */path(g,[-.40,.0,-.22,-.26,.12,-.24,.18,-.08,.14,.10,-.14,.14,-.40,.0]);g.fillStyle=lin(g,-.3,-.2,.1,.1,q.w,q.b[0]);g.fill();g.strokeStyle='rgba(15,9,4,.5)';g.lineWidth=.018;g.stroke();for(let i=0;i<3;i++){g.beginPath();g.moveTo(.08-i*.06,-.02+i*.035);g.quadraticCurveTo(-.1,.04+i*.02,-.34+i*.03,.0+i*.012);g.stroke()}
 if(q.bar){g.strokeStyle=q.bar;g.lineWidth=.03;g.beginPath();g.moveTo(.02,-.13);g.lineTo(-.04,.05);g.stroke()}
 if(q.sh){g.strokeStyle=q.sh;g.globalAlpha*=.6;g.lineWidth=.03;g.beginPath();g.moveTo(-.25,-.17);g.quadraticCurveTo(0,-.29,.22,-.25);g.stroke();g.globalAlpha/=.6}
 /* head */g.translate(.32,-.27);g.rotate((o.head||0)-pk*.1);if(o.back)g.scale(-1,1);const big=q===SPC.crow;
 g.fillStyle=q.k;g.beginPath();g.moveTo(.13,-.045);g.lineTo(big?.42:.29,.02);g.lineTo(.13,.055);g.fill();
 ell(g,0,0,.185,.175);g.fillStyle=lin(g,0,-.18,0,.18,q.h,q.h,q.br||q.ch||q.u);g.fill();g.strokeStyle='rgba(22,14,8,.5)';g.lineWidth=.02;g.stroke();
 if(q.ch){g.strokeStyle='#28303a';g.lineWidth=.035;g.beginPath();g.moveTo(-.16,-.01);g.lineTo(.17,-.02);g.stroke()}
 if(o.blink){g.strokeStyle='#1a1208';g.lineWidth=.025;g.beginPath();g.moveTo(.04,-.03);g.lineTo(.11,-.03);g.stroke()}else{ell(g,.075,-.035,.036,.036);g.fillStyle='#0d0a08';g.fill();ell(g,.087,-.048,.012,.012);g.fillStyle='#fff';g.fill()}
 g.restore()}
/* a small bird on the wing; f = wing beat -1..1 */
function flyer(g,s,q,f,tilt){if(window.VOGEL5&&VOGEL5(g,s,q===SPC.robin?0:q===SPC.sparrow?1:q===SPC.tit?2:-1,f>0?2:3,tilt||0,f))return;g.save();g.scale(s,s);g.rotate(tilt||0);g.lineJoin='round';const wing=(a,col)=>{g.beginPath();g.moveTo(.16,-.04);g.quadraticCurveTo(.10,-.55*a,-.18,-.78*a);g.quadraticCurveTo(-.30,-.45*a,-.24,.0);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle='rgba(15,9,4,.4)';g.lineWidth=.02;g.stroke()};
 wing(f*.9+.05,q.w);g.fillStyle=q.w;g.beginPath();g.moveTo(-.3,-.05);g.lineTo(-.66,-.08);g.lineTo(-.64,.08);g.lineTo(-.3,.07);g.fill();
 path(g,[-.40,.0,-.24,-.18,.18,-.20,.38,-.06,.44,.02,.36,.12,.2,.15,-.1,.2,-.3,.12,-.40,.0]);g.fillStyle=lin(g,0,-.18,0,.18,q.b[0],q.b[1],q.br||q.u);g.fill();ell(g,.36,-.05,.14,.13);g.fillStyle=q.h;g.fill();g.fillStyle=q.k;g.beginPath();g.moveTo(.47,-.07);g.lineTo(.62,-.02);g.lineTo(.47,.02);g.fill();wing(f,q.b[1]);g.restore()}
/* gull: long bent wings, seen from the side and a little from below */
function gull(g,s,f,bank){if(window.MEEUW6&&MEEUW6(g,s,f,bank))return;g.save();g.scale(s,s);g.rotate(bank);const w=(d,far)=>{const u=f*.55,e=f*.9-.10;g.beginPath();g.moveTo(.16,-.03);g.quadraticCurveTo(d*.30+.08,-.18-u*.4,d*.55,-.20-u*.55);g.quadraticCurveTo(d*.95,-.14-e*.8,d*1.35-.12,-.02-e*.95);g.quadraticCurveTo(d*.95-.12,-.02-e*.55,d*.52-.12,-.06-u*.42);g.quadraticCurveTo(d*.2-.08,.02,-.14,.05);g.closePath();g.fillStyle=far?'#aab6bd':lin(g,0,-.3,0,.1,'#e9eef0','#b4c0c7');g.fill();g.beginPath();g.moveTo(d*1.35-.12,-.02-e*.95);g.lineTo(d*1.10-.05,-.10-e*.86);g.lineTo(d*1.08-.12,-.02-e*.70);g.closePath();g.fillStyle='#2d3439';g.fill()};
 w(.9,1);path(g,[-.52,.0,-.3,-.10,.2,-.12,.42,-.03,.5,.0,.42,.07,.3,.09,0,.14,-.3,.08,-.52,.0]);g.fillStyle=lin(g,0,-.1,0,.12,'#f6f8f8','#c3ccd1');g.fill();ell(g,.42,-.02,.105,.09);g.fillStyle='#f7f8f7';g.fill();g.fillStyle='#e0a631';g.beginPath();g.moveTo(.50,-.04);g.lineTo(.64,.0);g.lineTo(.50,.03);g.fill();ell(g,.45,-.04,.015,.015);g.fillStyle='#111';g.fill();w(-.9,0);g.restore()}
/* duck on the water: waterline at 0 */
const DK=[{b:['#a99c8c','#c9c1b4','#8f867a'],w:'#6f5e4c',n:'#1f5a3f',n2:'#123a2b',br:'#6b3b26',bl:'#d3b13c',ring:1},{b:['#9b7a52','#7d5f3d','#5f472d'],w:'#6b4e31',n:'#8b6a45',n2:'#6b4f33',br:'#96744b',bl:'#b7793a'},{b:['#c9b064','#a98f4c','#75602f'],w:'#6f5a34',n:'#cdb468',n2:'#7a6434',br:'#d2bf80',bl:'#a8763f',kid:1}];
function duck(g,s,q,o){if(window.EEND5&&EEND5(g,s,q,o))return;g.save();g.scale(s,s);if(o.dip>.02)g.rotate(o.dip*1.15);g.beginPath();g.rect(-1.2,-1.6,2.4,1.6+(o.dip>.02?.5:.02));g.clip();const z=q.kid?.86:1;
 path(g,[-.52,-.20,-.60,-.32,-.56,-.36,-.44,-.27,-.2,-.36,.18,-.36,.36,-.24,.48,-.12,.44,.06,.2,.08,-.1,.1,-.42,.08,-.52,-.20]);g.fillStyle=lin(g,0,-.36,0,.06,...q.b);g.fill();g.strokeStyle='rgba(20,14,8,.5)';g.lineWidth=.02;g.stroke();
 path(g,[.14,-.33,.36,-.32,.52,-.12,.42,.04,.3,.08,.18,.04,.16,-.06,.1,-.18,.08,-.28,.14,-.33]);g.fillStyle=q.br;g.fill();
 path(g,[-.46,-.24,-.2,-.38,.1,-.32,.18,-.2,.12,-.06,-.18,-.04,-.46,-.24]);g.fillStyle=q.w;g.globalAlpha*=.8;g.fill();g.globalAlpha/=.8;g.strokeStyle='rgba(20,12,6,.45)';g.lineWidth=.016;for(let i=0;i<4;i++){g.beginPath();g.moveTo(.12-i*.05,-.24+i*.04);g.quadraticCurveTo(-.1,-.16+i*.02,-.36+i*.03,-.22+i*.03);g.stroke()}
 if(q.ring){g.fillStyle='#4a68b8';g.fillRect(-.16,-.17,.14,.045);g.fillStyle='#eee';g.fillRect(-.16,-.125,.14,.014)}
 g.translate(.34+(o.bob||0)*.05,-.28);g.rotate((o.look||0));g.beginPath();g.moveTo(-.13,.10);g.quadraticCurveTo(-.08,-.14*z,-.05,-.27*z);g.lineTo(.13,-.27*z);g.quadraticCurveTo(.12,-.1,.13,.06);g.closePath();g.fillStyle=lin(g,-.1,0,.13,0,q.n2,q.n);g.fill();
 if(q.ring){g.strokeStyle='#f0efe8';g.lineWidth=.035;g.beginPath();g.moveTo(-.10,.0);g.quadraticCurveTo(.02,.04,.125,-.01);g.stroke()}
 g.translate(.05,-.32*z);g.fillStyle=q.bl;g.beginPath();g.moveTo(.10,-.05);g.quadraticCurveTo(.2,-.02,.31,.03);g.quadraticCurveTo(.3,.09,.10,.07);g.fill();ell(g,0,0,.15*(q.kid?1.15:1),.13*(q.kid?1.15:1));g.fillStyle=lin(g,0,-.13,0,.13,q.n,q.n2);g.fill();if(q.ring){g.strokeStyle='rgba(140,230,180,.55)';g.lineWidth=.03;g.beginPath();g.arc(0,.02,.10,PI*1.15,PI*1.7);g.stroke()}
 ell(g,.055,-.03,.024,.024);g.fillStyle='#0b0b0b';g.fill();ell(g,.063,-.038,.009,.009);g.fillStyle='#fff';g.fill();g.restore()}
/* frog, facing right, sits on 0,0; j = 0 sitting .. 1 stretched in a leap */
function frog(g,s,o){if(window.KIKKER5&&KIKKER5(g,s,o))return;const j=o.j||0,p=o.puff||0;g.save();g.scale(s,s);g.rotate(o.rot||0);g.lineJoin='round';g.lineCap='round';const D='#2c3820',M='#55652f',Lt='#7e8a4a';
 /* far legs */g.strokeStyle='#3d5722';g.lineWidth=.11;g.beginPath();if(j>.05){g.moveTo(-.25,-.16);g.lineTo(-.55*j-.2,-.02);g.lineTo(-.95*j-.1,.10)}g.moveTo(.26,-.18);g.lineTo(.34+j*.2,-.03+j*.04);g.stroke();
 /* body */path(g,[-.44,-.10,-.42,-.36,-.10,-.56,.14,-.56,.40,-.56,.56,-.40,.52,-.28,.48,-.14,.3,-.05,.1,-.03,-.1,-.01,-.42,.02,-.44,-.10]);g.fillStyle=lin(g,0,-.56,.04,0,Lt,M,'#66763c','#cfcb9c');g.fill();g.strokeStyle=D;g.lineWidth=.032;g.stroke();
 /* throat */ell(g,.36,-.17,.13+p*.09,.10+p*.09);g.fillStyle=lin(g,0,-.3,0,-.05,'#cdd08d','#efe9bd');g.fill();g.strokeStyle='rgba(60,75,30,.5)';g.lineWidth=.02;g.stroke();
 g.fillStyle='rgba(46,66,24,.75)';for(const[x,y,a]of[[-.2,-.34,.05],[-.05,-.46,.045],[-.06,-.28,.035],[.12,-.40,.04],[-.32,-.22,.035]]){ell(g,x,y,a*1.3,a);g.fill()}
 g.strokeStyle='rgba(222,232,150,.7)';g.lineWidth=.025;g.beginPath();g.moveTo(.2,-.5);g.quadraticCurveTo(-.15,-.5,-.36,-.26);g.stroke();
 /* mouth, eye */g.strokeStyle='#2c3d18';g.lineWidth=.026;g.beginPath();g.moveTo(.53,-.32);g.quadraticCurveTo(.40,-.24,.24,-.28);g.stroke();ell(g,.27,-.57,.125,.115);g.fillStyle=lin(g,0,-.7,0,-.46,Lt,M);g.fill();g.strokeStyle=D;g.lineWidth=.026;g.stroke();
 if(o.blink){g.beginPath();g.moveTo(.18,-.56);g.lineTo(.37,-.56);g.stroke()}else{ell(g,.295,-.575,.078,.074);g.fillStyle='#d9a93a';g.fill();ell(g,.30,-.575,.058,.032);g.fillStyle='#0c0a05';g.fill();ell(g,.32,-.60,.016,.016);g.fillStyle='#fff';g.fill()}
 /* near hind leg: folded thigh, or stretched */if(j>.05){g.strokeStyle=M;g.lineWidth=.15;g.beginPath();g.moveTo(-.28,-.18);g.lineTo(-.62*j-.2,-.12);g.stroke();g.lineWidth=.09;g.beginPath();g.moveTo(-.62*j-.2,-.12);g.lineTo(-1.05*j-.1,.02);g.lineTo(-1.25*j-.1,-.02);g.stroke()}
 else{path(g,[-.46,-.06,-.52,-.32,-.18,-.42,-.06,-.22,-.0,-.08,-.14,.01,-.24,.01,-.34,.02,-.44,.02,-.46,-.06]);g.fillStyle=lin(g,0,-.4,0,0,'#76853f','#485a29');g.fill();g.strokeStyle=D;g.lineWidth=.028;g.stroke();g.strokeStyle='#4f6d28';g.lineWidth=.06;g.beginPath();g.moveTo(-.36,0);g.lineTo(-.02,.01);g.stroke()}
 /* front leg */g.strokeStyle='#5d7d30';g.lineWidth=.085;g.beginPath();g.moveTo(.18,-.2);g.lineTo(.2+j*.25,-.03+j*.05);g.lineTo(.3+j*.25,0+j*.06);g.stroke();g.restore()}
/* fish under water: a soft, dark shape that bends */
function fishTop(g,L,ph,a,col){g.save();g.globalAlpha*=a;g.beginPath();const n=9,up=[],dn=[];for(let i=0;i<=n;i++){const u=i/n,x=L*(.5-u),b=sin(ph-u*4)*L*.075*u*u*1.6,w=L*.115*Math.pow(sin(PI*Math.min(1,(1-u)*.92+.08)),.8)*(1-u*.35);up.push([x,b-w]);dn.unshift([x,b+w])}const e=sin(ph-4.6)*L*.13;up.push([-L*.68,e-L*.085],[-L*.60,e*.8],[-L*.68,e+L*.085]);[...up,...dn].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=col[0];g.fill();g.globalAlpha*=.55;g.strokeStyle=col[1];g.lineWidth=L*.035;g.beginPath();for(let i=1;i<8;i++){const u=i/n;g[i>1?'lineTo':'moveTo'](L*(.5-u),sin(ph-u*4)*L*.075*u*u*1.6)}g.stroke();g.restore()}
/* fish from the side, for a leap */
function fishSide(g,s,b){if(window.VIS5&&VIS5(g,s,b))return;g.save();g.scale(s,s);path(g,[.5,.02,.38,-.17,.05,-.24,-.34,-.05+b*.05,-.42,-.03+b*.08,-.52,-.18+b*.2,-.62,-.22+b*.25,-.56,-.05+b*.2,-.56,.05+b*.2,-.64,.2+b*.25,-.52,.14+b*.2,-.42,.06+b*.1,-.34,.06+b*.05,.05,.24,.38,.17,.5,.02]);g.fillStyle=lin(g,0,-.2,0,.22,'#5d7360','#9db09a','#e8ecdf','#f4efe0');g.fill();g.strokeStyle='rgba(20,30,26,.55)';g.lineWidth=.02;g.stroke();g.fillStyle='#6c7f68';g.beginPath();g.moveTo(.1,-.2);g.lineTo(-.06,-.34);g.lineTo(-.14,-.16);g.fill();g.fillStyle='rgba(190,90,60,.45)';g.fillRect(-.3,-.02,.6,.035);g.fillStyle='rgba(40,50,40,.55)';for(let i=0;i<8;i++){ell(g,.25-i*.07,-.09+(i%3)*.03,.012,.012);g.fill()}ell(g,.36,-.03,.032,.032);g.fillStyle='#f0e6b0';g.fill();ell(g,.365,-.03,.018,.018);g.fillStyle='#111';g.fill();g.restore()}
function bfly(g,s,f,col){g.save();g.scale(s,s);for(const d of[-1,1]){g.save();g.scale(d*Math.max(.12,Math.abs(f)),1);g.fillStyle=col[0];g.strokeStyle=col[1];g.lineWidth=.12;g.beginPath();g.moveTo(0,-.1);g.bezierCurveTo(.4,-1.1,1.3,-1,1.05,-.25);g.bezierCurveTo(.9,.05,.3,.05,0,0);g.bezierCurveTo(.5,.05,1,.3,.7,.75);g.bezierCurveTo(.4,.95,.1,.5,0,.2);g.fill();g.stroke();ell(g,.72,-.52,.12,.12);g.fillStyle=col[2];g.fill();g.restore()}g.strokeStyle='#2a2018';g.lineWidth=.16;g.beginPath();g.moveTo(0,-.35);g.lineTo(0,.45);g.stroke();g.restore()}
function dfly(g,s,col,t){if(window.LIBEL5&&LIBEL5(g,s,t))return;g.save();g.scale(s,s);g.strokeStyle=col;g.lineCap='round';g.lineWidth=.13;g.beginPath();g.moveTo(.3,0);g.lineTo(-1.15,.08);g.stroke();g.lineWidth=.26;g.beginPath();g.moveTo(.34,0);g.lineTo(.05,0);g.stroke();ell(g,.5,-.01,.15,.14);g.fillStyle='#24312f';g.fill();g.globalAlpha*=.45;g.fillStyle='#dff0f4';for(const[a,x]of[[-1.15,.22],[-1.75,.1],[-1.35,.2],[-1.95,.08]]){g.save();g.translate(x,-.05);g.rotate(a+sin(t*70+a*3)*.35);ell(g,.55,0,.55,.10);g.fill();g.restore()}g.restore()}

/* ---------- setting a scene ---------- */
function perch(b,first){const P=c.p||[],use=P.length&&R()<(b.crow?1:.38);let t;if(b.crow)t=b.home;else if(use){const q=pick(P);if(!A.some(o=>o!==b&&o.on===q))t={x:q[0],y:q[1],s:q[2],on:q}}
 if(!t){const q=pick(c.g);t={x:r(q[0],q[1]),y:q[2]+r(-14,14)};t.s=hs(t.y)*.115}
 if((near(t.x,t.y,210)||!t.on&&window.__bezet&&window.__bezet(t.x,t.y))&&!b.crow){b.w=r(2,4);b.st='away';return}
 b.on=t.on||null;b.to=t;b.s=t.s;if(first){b.x=t.x;b.y=t.y;b.st='sit'}else{b.x=t.x+(R()<.5?-1:1)*r(500,800);b.y=t.y-r(320,480);b.x0=b.x;b.y0=b.y;b.u=0;b.st='land'}b.dir=R()<.5?-1:1;b.t=r(.5,2);b.peck=0}
function build(m){k=S.scene;mood=m;c={...CF[k]};if(m!=='day'){for(const q of['sp','gulls','swallow','flock','fly','dfly','rise'])delete c[q];if(m==='storm'){delete c.duck;delete c.fish;delete c.jump}else delete c.crow}A=[];F=[];RG=[];SPL=[];nextJump=T+r(3,7);nextRise=T+1;
 (c.sp||[]).forEach(n=>{const b={t:0,k:'bird',q:SPC[n],hop:0,sd:r(0,9)};A.push(b);perch(b,R()<.75);if(b.st!=='sit'){b.st='away';b.w=r(1,6)}});
 if(c.crow){const b={t:0,k:'bird',crow:1,q:SPC.crow,hop:0,sd:3,home:{x:c.crow[0],y:c.crow[1],s:c.crow[2],on:c.crow}};A.push(b);perch(b,true)}
 for(let i=0;i<(c.gulls||0);i++)F.push({k:'gull',a:r(0,6.3),v:r(.10,.17)*(i%2?1:-1),cx:r(250,1300),cy:r(90,210),rx:r(260,620),ry:r(20,70),s:r(20,40),p:r(0,9)});
 for(let i=0;i<(c.swallow||0);i++)F.push({k:'swallow',p:r(0,99),v:r(.8,1.1),s:r(15,22)});
 if(c.flock)F.push({k:'flock',x:r(-300,900),y:r(70,170),n:7+(R()*6|0)});
 for(let i=0;i<(c.fly||0);i++)F.push({k:'bfly',x:r(200,1300),y:r(600,850),tx:r(200,1300),ty:r(560,860),p:r(0,9),s:r(6,9),col:pick([['#e8893a','#3a2212','#fbe9c0'],['#f1ead2','#5b5648','#403a30'],['#6f9ed8','#27385a','#e6eefa'],['#eacb4a','#6a5016','#c9702a']])});
 for(let i=0;i<(c.dfly||0);i++){const p=c.pool[i%c.pool.length];F.push({k:'dfly',x:p[0],y:p[1]-60,hx:p[0],hy:p[1]-70,tx:p[0],ty:p[1]-60,w:0,s:r(12,16),col:pick(['#2f8fc4','#3aa58a','#c4483a'])})}
 if(c.fish)for(let i=0;i<c.fish[1];i++){const z=c.fish[2]&&i%2?c.fish[2]:c.fish[0];F.push({k:'fish',z,x:r(z[0]+40,z[1]-40),y:r(z[2],z[3]),a:r(0,6.3),v:r(18,34),ph:r(0,6),L:z[4]*r(.7,1.15),turn:0,col:pick([['#101d1c','#5f7f74'],['#101d1c','#5f7f74'],['#6e3414','#e0964a']])})}
 if(c.duck){const z=c.duck[0],d=R()<.5?-1:1,x=r(z[0]+200,z[1]-200),y=r(z[2],z[3]);[0,1,2,2,2].forEach((q,i)=>A.push({k:'duck',q:DK[q],lead:i?A[A.length-1]:null,z,x:x-d*i*c.duck[1]*.9,y:y+(i%2?6:-2),d,dir:d,ty:y,s:c.duck[1]*(q===2?.42:q?.92:1),v:r(16,20),dip:0,dt:r(4,12),p:r(0,9),i}))}
 (c.frog||[]).slice(0,k==='marsh'?3:2).forEach((h,i)=>A.push({k:'frog',i,x:h[0],y:h[1],s:h[2],d:h[3],st:'sit',t:r(3,9),puff:0,p:r(0,9)}))}

/* ---------- moving ---------- */
function flee(b){b.st='fly';b.on=null;b.vx=(b.x>S.x?1:-1)*r(190,290);b.vy=-r(150,220);b.dir=Math.sign(b.vx)}
function croak(f){f.cr=1.6;if(snd)SOUND.play('frog',f.x,.3,r(.85,1.2),.15)}
function step(dt,G){({S,T,started,snd,cx,SX,hs}=G);fed=G.crowFed;if(S.scene!==k||G.mood!==mood)build(G.mood);if(!dt)return;
 for(const q of RG)q.a+=dt;RG=RG.filter(q=>q.a*q.sp<q.max);
 for(const p of SPL){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=620*dt}SPL=SPL.filter(p=>p.y<=p.b+1||p.vy<0);
 for(const b of A){if(b.k==='bird'){b.t-=dt;
   if(b.st==='sit'){if(near(b.x,b.y,b.crow?0:165)){flee(b);for(const o of A)if(o!==b&&o.k==='bird'&&o.st==='sit'&&Math.hypot(o.x-b.x,o.y-b.y)<260&&!o.crow)flee(o);continue}
    b.hop=Math.max(0,b.hop-dt*4.5);if(b.hop>0&&!b.on)b.x+=b.dir*b.s*2.2*dt;const wp=b.pk>0?Math.pow(Math.abs(sin((b.pk-=dt)*9)),.6):0;b.peck+=(wp-b.peck)*Math.min(1,dt*18);
    if(b.t<=0){const q=R();b.back=R()<.25;b.head=r(-.25,.2);if(b.on){b.t=r(.6,2.4);if(q<.12)b.dir*=-1;if(q>.93&&!b.crow)flee(b)}else if(q<.42){b.pk=PI/9*(1+(R()*3|0));b.t=b.pk+r(.2,.8);b.back=false}else if(q<.86){if(R()<.25)b.dir*=-1;b.hop=1;b.t=r(.26,.6);b.back=false}else if(q<.97)b.t=r(.5,1.4);else flee(b)}}
   else if(b.st==='fly'){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy-=40*dt;if(b.y<-60||b.x<-60||b.x>1600){b.st='away';b.w=r(4,11)}}
   else if(b.st==='land'){b.u+=dt/2.0;const u=Math.min(1,b.u),e=1-(1-u)*(1-u);b.x=b.x0+(b.to.x-b.x0)*e;b.y=b.y0+(b.to.y-b.y0)*(u*u*.35+e*.65)-sin(u*PI)*18;b.dir=b.to.x>b.x0?1:-1;if(near(b.to.x,b.to.y,150)&&u>.3&&!b.crow)flee(b);else if(u>=1){b.st='sit';b.t=r(.4,1);b.x=b.to.x;b.y=b.to.y}}
   else if((b.w-=dt)<0)perch(b)}
  else if(b.k==='duck'){const L=b.lead;b.dt-=dt;if(b.dt<0&&b.i<2){b.dq=2.6;b.dt=r(9,22);ring(b.x+b.dir*b.s*.3,b.y,.6,70)}if(b.dq>0)b.dq-=dt;b.dip+=((b.dq>.3?1:0)-b.dip)*Math.min(1,dt*5);
   if(L){const wx=L.x-L.d*(L.s+b.s)*.62,dx=wx-b.x,v=cl(dx*1.4,-60,60);b.x+=v*dt;if(Math.abs(dx)>6)b.d=Math.sign(dx);else b.d=L.d;b.y+=((L.y+(b.i%2?5:-3))-b.y)*dt*.6}
   else{if(b.dip<.3)b.x+=b.d*b.v*dt;if(b.x>b.z[1])b.d=-1;if(b.x<b.z[0])b.d=1;if(R()<dt*.05)b.ty=r(b.z[2],b.z[3]);b.y+=cl(b.ty-b.y,-6,6)*dt}
   b.dir+=(b.d-b.dir)*Math.min(1,dt*3)}
  else if(b.k==='frog'){b.t-=dt;b.puff+=(((b.cr=(b.cr||0)-dt)>0?Math.abs(sin(b.cr*7)):.12+.1*sin(T*5+b.p))-b.puff)*Math.min(1,dt*14);
   if(b.st==='sit'&&(b.t<0||near(b.x,b.y,120))){if(R()<.55&&!near(b.x,b.y,120)){croak(b);b.t=r(4,10)}else{const w=c.pool.reduce((m,p)=>Math.hypot(p[0]-b.x,p[1]-b.y)<Math.hypot(m[0]-b.x,m[1]-b.y)?p:m);b.st='leap';b.u=0;b.x0=b.x;b.y0=b.y;b.x1=w[0]+r(-14,14);b.y1=w[1];b.d=b.x1>b.x?1:-1}}
   else if(b.st==='leap'){b.u+=dt/.62;const u=Math.min(1,b.u);b.x=b.x0+(b.x1-b.x0)*u;b.y=b.y0+(b.y1-b.y0)*u-sin(u*PI)*b.s*1.5;if(u>=1){b.st='gone';b.t=r(4,10);splash(b.x1,b.y1,14,b.s*5.5);plop(b.x1,.55,.8)}}
   else if(b.st==='gone'&&b.t<0){const free=c.frog.filter(h=>!near(h[0],h[1],230)&&!A.some(o=>o!==b&&o.k==='frog'&&o.st==='sit'&&o.x===h[0]));if(!free.length){b.t=2;return}const h=pick(free),w=c.pool.reduce((m,p)=>Math.hypot(p[0]-h[0],p[1]-h[1])<Math.hypot(m[0]-h[0],m[1]-h[1])?p:m);b.st='out';b.u=0;b.s=h[2];b.x0=w[0];b.y0=w[1];b.x1=h[0];b.y1=h[1];b.d1=h[3];b.d=h[0]>w[0]?1:-1;ring(w[0],w[1],1,90);splash(w[0],w[1],5,b.s*3)}
   else if(b.st==='out'){b.u+=dt/.7;const u=Math.min(1,b.u);b.x=b.x0+(b.x1-b.x0)*u;b.y=b.y0+(b.y1-b.y0)*u-sin(u*PI)*b.s*1.3;if(u>=1){b.st='sit';b.d=b.d1;b.t=r(4,9)}}}}
 for(const f of F){if(f.k==='fish'){const z=f.z;f.ph+=dt*f.v*.24;if(R()<dt*.35)f.turn=r(-.6,.6);let w=f.turn;const nx=f.x+Math.cos(f.a)*60,ny=f.y+sin(f.a)*30;if(nx<z[0]||nx>z[1]||ny<z[2]||ny>z[3]){const t=Math.atan2((z[2]+z[3])/2-f.y,(z[0]+z[1])/2-f.x);let d=((t-f.a+PI*3)%(PI*2))-PI;w=Math.sign(d)*1.5}f.a+=w*dt;if(near(f.x,f.y,150))f.b=1;f.b=Math.max(0,(f.b||0)-dt*.8);const v=f.v*(1+f.b*3);f.ph+=dt*f.b*14;f.x+=Math.cos(f.a)*v*dt;f.y+=sin(f.a)*v*.42*dt}
  else if(f.k==='bfly'&&f.rs>0){f.rs-=dt;if(near(f.x,f.y,110))f.rs=0}
  else if(f.k==='bfly'){f.w=(f.w||0)-dt;const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy);if(d<24||near(f.x,f.y,60)){if(d<24&&!near(f.x,f.y,130)&&window.GROND5&&GROND5(f.x,f.y)&&R()<.7)f.rs=r(3,8);f.tx=r(120,1420);f.ty=r(500,880)}f.x+=(dx/d*46+sin(T*2.1+f.p)*38)*dt;f.y+=(dy/d*30+sin(T*3.3+f.p)*46)*dt}
  else if(f.k==='dfly'){f.w-=dt;if(f.w<0){f.w=r(.9,2.8);f.tx=f.hx+r(-170,170);f.ty=f.hy+r(-55,35);f.d=f.tx>f.x?1:-1}const e=Math.min(1,dt*4.5);f.x+=(f.tx-f.x)*e;f.y+=(f.ty+sin(T*3+f.s)*4-f.y)*e}
  else if(f.k==='flock'){f.x+=26*dt;if(f.x>1750){f.x=-r(200,900);f.y=r(60,180)}}
  else if(f.k==='gull')f.a+=f.v*dt}
 if(c.jump&&T>nextJump){nextJump=T+r(6,15);const z=pick(c.jump),x=r(z[0],z[1]),y=r(z[2],z[3]),s=k==='island'?r(56,76):k==='marsh'?r(36,46):16+(y-z[2])*.16;F.push({k:'leap',x,y,s,d:R()<.5?-1:1,u:0});splash(x,y,8,s*3.4);plop(x,.28,1.3)}
 for(const f of F)if(f.k==='leap'){f.u+=dt/.85;if(f.u>=1){f.dead=1;splash(f.x+f.d*f.s*1.9,f.y,14,f.s*4);plop(f.x,.5,.9)}}F=F.filter(f=>!f.dead);
 if(T>nextRise){nextRise=T+r(.9,2.4);if(c.rise)ring(r(c.rise[0],c.rise[1]),r(c.rise[2],c.rise[3]),.45,46,34);else if(k==='island')ring(r(120,1420),r(850,980),.55,80,46);else if(k==='marsh'){const p=pick([[548,583],[632,487],[1185,523],[1085,628],[915,552],[1032,468],[322,505]]);ring(p[0],p[1],.9,80,48);SPL.push({x:p[0],y:p[1]-4,b:p[1],vx:r(-14,14),vy:-60,s:2})}}
 /* fountain and cave: drops that hit the water */
 if(k==='village'){if(R()<dt*46){const l=R()<.5;const x=l?r(752,766):r(888,902);SPL.push({x,y:512+r(-3,3),b:516,vx:r(-34,34),vy:-r(30,95),s:r(.8,1.9)})}if(R()<dt*2.6)ring(R()<.5?758:894,514,.42,58,44)}
 if(k==='cave'&&R()<dt*1.6)ring(R()<.55?375:509,R()<.5?632:646,.7,70,46);
}

/* ---------- on screen ---------- */
function back(){if(!cx)return;for(const f of F){
 if(f.k==='gull'){const x=f.cx+Math.cos(f.a)*f.rx,y=f.cy+sin(f.a)*f.ry+sin(T*.7+f.p)*8,d=-sin(f.a)*f.v>0?1:-1,fl=sin(T*.37+f.p)>.1,b=fl?sin(T*7.5+f.p):.10+.08*sin(T*1.1+f.p),z=f.s*(.8+.35*sin(f.a));cx.save();cx.globalAlpha=.92;cx.translate(sx(x,y),y);cx.scale(d*Math.max(.35,Math.abs(sin(f.a))),1);gull(cx,z,b,sin(T*.5+f.p)*.14);cx.restore()}
 else if(f.k==='flock'){cx.strokeStyle='rgba(52,62,70,.62)';cx.lineWidth=1.7;cx.lineCap='round';for(let i=0;i<f.n;i++){const j=(i+1>>1),x=f.x-j*21+sin(T*.6+i)*4,y=f.y+(i%2?1:-1)*j*8+sin(T*.9+i*2)*3,w=5.5,b=sin(T*6.5+i*1.3)*4;cx.beginPath();cx.moveTo(x-w,y-b);cx.quadraticCurveTo(x-2,y-2,x,y);cx.quadraticCurveTo(x+2,y-2,x+w,y-b);cx.stroke()}}
 else if(f.k==='fish'){cx.save();cx.translate(sx(f.x,f.y),f.y);cx.scale(1,.46);cx.rotate(Math.atan2(sin(f.a),Math.cos(f.a)));fishTop(cx,f.L,f.ph,.46+.10*sin(T*.5+f.L),f.col);cx.restore()}}}
function drops(){if(!SPL.length)return;cx.save();cx.strokeStyle='rgba(226,241,246,.85)';cx.lineCap='round';for(const p of SPL){const x=sx(p.x,p.b);cx.lineWidth=p.s;cx.beginPath();cx.moveTo(x-p.vx*.018,p.y-p.vy*.018);cx.lineTo(x,p.y);cx.stroke()}cx.restore()}
function acts(L){if(!cx)return;for(const b of A){
 if(b.k==='bird'&&b.st!=='away'){const air=b.st!=='sit';L.push({y:air||b.on?1020:b.y,f:()=>{const x=sx(b.x,b.to?b.to.y:b.y);cx.save();if(!air){const hp=sin(b.hop*PI)*b.s*.32;cx.save();cx.globalAlpha=.32*(1-hp/b.s);cx.fillStyle='#070b0c';ell(cx,x,b.y+1,b.s*.42,b.s*.09);cx.fill();cx.restore();cx.translate(x,b.y-hp);cx.scale(b.dir,1);if(!(b.crow&&window.KRAAI5&&KRAAI5(cx,b.s,b.dir,T)))bird(cx,b.s,b.q,{peck:b.peck,back:b.back,head:b.head,tail:.12*sin(T*2+b.sd)*(sin(T*.8+b.sd)>.5?3:1),blink:(T+b.sd)%3.3<.12})}
   else{const v=b.st==='land'&&b.u>.8,f=sin(T*(b.crow?13:27)+b.sd);cx.translate(x,b.y-b.s*.4);cx.scale(b.dir,1);flyer(cx,b.s*1.05,b.q,f,b.st==='land'?(v?-.35:.22):-.4)}cx.restore()}})}
 else if(b.k==='duck')L.push({y:Math.min(b.y,600),f:()=>{const x=sx(b.x,b.y),y=b.y+sin(T*1.4+b.p)*b.s*.018,d=Math.abs(b.dir)<.2?.2*(Math.sign(b.dir)||1):b.dir,o={dip:b.dip,bob:sin(T*3.2+b.p),look:sin(T*.6+b.p)*.12+(b.q.kid?sin(T*5+b.p)*.04:0)},put=g=>{g.scale(d,1);duck(g,b.s,b.q,o)};
   /* reflection and wake */cx.save();cx.translate(x,y);cx.scale(1,-.5);cx.globalAlpha=.20;put(cx);cx.restore();cx.save();cx.strokeStyle='rgba(214,230,236,.30)';cx.lineWidth=1.5;for(let i=0;i<3;i++){const u=(T*.55+i/3+b.p)%1,w=b.s*(.35+u*1.0);cx.globalAlpha=(1-u)*.9;cx.beginPath();cx.moveTo(x-b.d*b.s*(.1+u*1.1),y-w*.13);cx.quadraticCurveTo(x+b.d*b.s*(.55-u*.6),y+2,x-b.d*b.s*(.1+u*1.1),y+w*.17+3);cx.stroke()}cx.restore();
   cx.save();cx.globalAlpha=k==='lake'?.84:.96;cx.translate(x,y);put(cx);cx.restore()}});
 else if(b.k==='frog'&&b.st!=='gone')L.push({y:b.st==='sit'?b.y:1019,f:()=>{const x=sx(b.x,b.y),up=b.st!=='sit',j=up?sin(Math.min(1,b.u*1.25)*PI):0;cx.save();if(!up){cx.globalAlpha=.35;cx.fillStyle='#060a08';ell(cx,x,b.y+1,b.s*.5,b.s*.10);cx.fill();cx.globalAlpha=1}cx.translate(x,b.y);cx.scale(b.d,1);frog(cx,b.s,{j,puff:up?0:b.puff,blink:(T+b.p)%4.1<.14,rot:up?-.75+b.u*1.4:0});cx.restore()}})}
 for(const f of F)if(f.k==='leap')L.push({y:Math.min(f.y,600),f:()=>{const u=f.u,x=f.x+f.d*f.s*1.9*u,y=f.y-sin(u*PI)*f.s*1.35,a=Math.atan2(-Math.cos(u*PI)*f.s*1.35*PI,f.s*1.9);cx.save();cx.beginPath();cx.rect(f.x-400,f.y-500,800,501);cx.clip();cx.translate(sx(x,f.y),y);cx.scale(f.d,1);cx.rotate(a);fishSide(cx,f.s,sin(T*22));cx.restore()}});
 if(SPL.length)L.push({y:k==='village'?600:1018,f:drops})}
function front(){if(!cx)return;for(const f of F){
 if(f.k==='swallow'){const t=T*f.v*.32+f.p,x=768+sin(t)*820+sin(t*2.3)*160,y=k==='lake'?330+sin(t*1.7)*120+sin(t*3.1)*50:360+sin(t*1.7)*190+sin(t*3.1)*70,u=t+.02,x2=768+sin(u)*820+sin(u*2.3)*160,y2=k==='lake'?330+sin(u*1.7)*120+sin(u*3.1)*50:360+sin(u*1.7)*190+sin(u*3.1)*70,d=x2>x?1:-1,z=f.s*(.55+y/700),b=sin(T*1.1+f.p)>-.1?sin(T*19+f.p)*.9:.25;
  cx.save();cx.translate(x,y);cx.scale(d*z,z);cx.rotate(cl(Math.atan2(y2-y,Math.abs(x2-x)),-.8,.8));if(window.ZWALUW5&&ZWALUW5(cx,b)){cx.restore();continue}const w=(e,col)=>{cx.fillStyle=col;cx.beginPath();cx.moveTo(.2,-.03);cx.quadraticCurveTo(.05,-.5*e,-.55,-.95*e);cx.quadraticCurveTo(-.2,-.4*e,-.16,.04);cx.fill()};w(b*.8+.1,'#26344c');cx.fillStyle='#1f2c44';cx.beginPath();cx.moveTo(-.25,-.05);cx.quadraticCurveTo(-.6,-.02,-1.0,-.14);cx.quadraticCurveTo(-.65,.03,-.55,.03);cx.quadraticCurveTo(-.65,.05,-1.0,.16);cx.quadraticCurveTo(-.5,.08,-.2,.08);cx.fill();path(cx,[-.35,0,-.2,-.14,.25,-.16,.45,-.02,.4,.1,.1,.16,-.35,0]);cx.fillStyle=lin(cx,0,-.12,0,.12,'#2b3d60','#2b3d60','#efe6d6');cx.fill();ell(cx,.36,.03,.07,.05);cx.fillStyle='#a5452c';cx.fill();w(b,'#1b2538');cx.restore()}
 else if(f.k==='bfly'){cx.save();cx.translate(sx(f.x,f.y),f.y);if(window.VLINDER5&&VLINDER5(cx,f)){cx.restore();continue}cx.rotate(sin(T*2+f.p)*.35);bfly(cx,f.s*(.55+f.y/1500),Math.cos(T*13+f.p),f.col);cx.restore()}
 else if(f.k==='dfly'){cx.save();cx.translate(sx(f.x,f.y),f.y);cx.scale(f.d||1,1);cx.rotate(-.08);dfly(cx,f.s,f.col,T);cx.restore()}}
 /* without WebGL the rings are plain lines */
 if(!(FX.on&&FX.has(k)))for(const q of RG){const z=q.a*q.sp;cx.strokeStyle='rgba(220,236,242,'+.45*q.str*(1-z/q.max)+')';cx.lineWidth=1.3;ell(cx,q.x,q.y,z,z/2.9);cx.stroke()}}
return{splash:(x,y)=>splash(x,y,18,230),step,back,acts,front,rings:()=>RG.map(q=>[q.x,q.y,q.a*q.sp,q.str*(1-q.a*q.sp/q.max)]),get list(){return[A,F]},set jump(v){nextJump=v},_d:{bird,flyer,gull,duck,frog,fishTop,fishSide,bfly,dfly,SPC,DK}}})();
