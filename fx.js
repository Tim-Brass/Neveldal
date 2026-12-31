/* Graphics layer: a WebGL shader draws the background (depth fog, moving water, wind, light, bloom)
   and lays the 2D canvas with characters on top. Without WebGL the game keeps its plain 2D drawing. */
window.FX=(()=>{
const W=1536,H=1024,MAXL=8,ZOOM=1.022,PAR=20;
/* per scene: static lights [x,y,radius,kind(1 fire,.5 lantern,.15 window),r,g,b], tint of characters, fog colour + amount, rays, smoke, particles */
const F='1,.55,.2',LA='1,.72,.36';
const li=(x,y,r,k,c)=>[x,y,r,k,...c.split(',').map(Number)];
/* time of day and weather, for every place under the open sky */
const MOOD={day:{},night:{nite:1,mul:[.36,.44,.62],tint:[.64,.72,.92],fog:[.12,.17,.26],amt:.30,wind:.7,sea:.8,ray:0},storm:{nite:.72,rain:1,mul:[.42,.50,.60],tint:[.70,.77,.86],fog:[.25,.30,.36],amt:.42,wind:2.0,sea:1.9,ray:0}};
const MOON={village:[.40,.10],lighthouse:[.42,.13],meadow:[.62,.12],orchard:[.10,.10],beekeeper:[.62,.12],overlook:[.62,.12],lake:[.40,.13],island:[.30,.11],smithy:[.21,.07],crossroads:[.80,.10],mill:[.30,.13],marsh:[.30,.11],wood:[0,0],yard:[.62,.10],plein:[.20,.06],haven:[.3,.06],werf:[.72,.10],baai:[.72,.10]};
let flash=0,nextFlash=4;
const CK=k=>k==='plein'&&window.__markt?{...CFG.plein,fog:[.98,.84,.68],tint:[1,1,1],amt:.10}:CFG[k];const DEF={tint:[.93,.96,.97],fog:[.70,.76,.80],amt:.62};
const CFG={
 village:{part:'leaf',ls:[60,430,40,130],sea:.6,L:[li(1410,445,330,1,F),li(530,330,260,.5,LA),li(1364,235,280,.5,LA),li(592,393,130,.15,LA),li(1255,293,140,.15,LA)],smoke:[[556,86],[572,86]]},
 beekeeper:{L:[li(424,370,300,.5,LA),li(128,410,140,.15,LA),li(502,420,140,.15,LA)],smoke:[[548,96]]},
 smithy:{sea:.6,L:[li(1300,450,560,1,F),li(727,300,270,.5,LA),li(1147,320,150,.5,LA)],smoke:[[1310,4],[1300,4]],part:'ember',src:[1300,440],tint:[.98,.94,.90],amt:.5},
 mill:{L:[li(1010,573,190,.15,LA),li(1106,348,110,.15,LA)]},
 orchard:{part:'leaf',ls:[450,1500,90,330]},meadow:{part:'mote'},
 wood:{tint:[.60,.74,.76],fog:[.24,.42,.46],amt:.55,ray:1,part:'leaf',wind:.7},
 marsh:{wind:.8,fog:[.62,.70,.68],amt:.55},
 lamproom:{tint:[.95,.90,.86],fog:[.7,.76,.8],amt:0,part:'mote'},
 cave:{wind:0,tint:[.72,.84,.92],fog:[.05,.12,.16],amt:0,part:'drip'},
 lair:{tint:[.80,.76,.98],fog:[.50,.40,.72],amt:.7,part:'mote',L:[li(1180,330,420,.15,'.45,.3,.8')]},
 overlook:{sea:1,wind:1.25},lighthouse:{sea:1,wind:1.1,part:'leaf',ls:[60,600,60,240]},lake:{amt:.72},baai:{sea:1,part:'leaf',ls:[0,340,60,260]},grot:{wind:.4,tint:[1.04,.94,.84],fog:[.42,.27,.18],amt:.10,part:'mote',L:[li(1430,250,330,.5,LA),li(900,390,300,.35,LA),li(1230,395,320,.35,LA)]},onder:{wind:.75,tint:[.86,1.0,1.0],fog:[.13,.38,.40],amt:.26,part:'mote',L:[li(345,235,240,.4,LA),li(825,330,220,.4,LA),li(90,690,260,.4,LA)]},werf:{sea:1,wind:1.15,part:'leaf',ls:[0,340,60,260],L:[li(443,235,300,.5,LA),li(95,315,150,.25,LA)]},haven:{sea:1,amt:.10,tint:[1.0,1.0,1.0],fog:[.96,.80,.66],part:'leaf',ls:[60,360,40,240],L:[li(270,310,300,.5,LA),li(135,360,240,.2,LA)]},plein:{sea:1,part:'leaf',ls:[60,420,60,260],L:[li(635,330,260,.5,LA),li(1068,235,200,.12,LA),li(1503,232,170,.2,LA)]},yard:{sea:1,part:'leaf',ls:[300,850,90,240],L:[li(1435,300,240,.5,LA),li(92,200,240,.15,LA)]},
 church:{tint:[1.02,.94,.84],fog:[.7,.6,.45],amt:0,part:'mote',L:[li(1355,385,300,.5,LA),li(702,330,170,.5,LA),li(857,330,170,.5,LA),li(230,260,300,.15,LA)]},
 crypt:{wind:0,tint:[.86,.80,.74],fog:[.16,.30,.34],amt:.22,part:'drip',L:[li(118,600,360,.5,LA),li(1482,565,300,.5,LA),li(535,365,320,.5,LA),li(770,505,200,.5,LA),li(930,420,150,.5,LA),li(270,180,420,.15,LA)]},
 tomb:{wind:0,tint:[.90,.84,.78],fog:[.18,.28,.34],amt:.14,part:'mote',L:[li(425,650,330,.5,LA),li(597,275,260,.5,LA),li(1325,365,300,.5,LA),li(1255,690,330,.5,LA)]},
 store:{wind:0,tint:[.94,.90,.88],fog:[.24,.22,.34],amt:.16,part:'mote',L:[li(290,500,360,.5,LA),li(1045,95,300,.5,LA),li(1119,235,220,.4,LA),li(1141,330,150,.4,LA),li(1500,560,260,.3,LA)]},
 deck:{amt:.5,L:[li(735,300,360,.5,LA),li(1290,430,260,.4,LA)]},
 hut:{wind:0,tint:[1.0,.92,.82],fog:[.45,.32,.16],amt:.06,part:'mote',smoke:[[600,462]],L:[li(605,650,420,.6,LA),li(325,275,300,.5,LA),li(1405,475,220,.5,LA)]},
 inmill:{wind:0,tint:[1.02,.95,.84],fog:[.8,.66,.44],amt:.10,part:'mote',L:[li(120,270,420,.3,LA),li(720,540,230,.5,LA)]},
 lens:{wind:0,tint:[.98,.97,.95],fog:[.55,.6,.5],amt:.12,part:'mote',shaft:[[940,60,820,760,300,.3]],L:[li(160,260,260,.35,LA)]},
 ice:{amt:.35,L:[li(1170,290,300,.45,LA)]},
 toll:{part:'leaf',ls:[40,380,60,200],L:[li(868,315,330,.5,LA),li(405,450,230,.35,LA)]},
 shaft:{wind:0,tint:[.88,.86,.80],fog:[.24,.36,.38],amt:.16,part:'mote',L:[li(950,530,360,.5,LA),li(1300,455,260,.5,LA),li(1380,600,220,.5,LA)]},
 island:{amt:.68},crossroads:{}
};
const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const HEAD=`precision highp float;varying vec2 v;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.52+n(p*2.1+7.)*.28+n(p*4.3+3.)*.14+n(p*8.7)*.06;}`;
const FS=HEAD+`
#define W_ ${W}.
#define H_ ${H}.

uniform sampler2D bg,mp,em,ac,dp,nr,un,oc,mv;uniform vec4 A_[4],R_[6];uniform float wind,sea,nite,rain,flash;uniform vec3 mul,moon;uniform float t,cam,fogA,won,ray,dark,flick,out_,dof,foc;uniform vec3 tint,fogC;uniform vec3 torch;uniform vec4 gz;uniform vec4 vw;
uniform vec4 L[${MAXL}];uniform vec3 C[${MAXL}];uniform vec2 Z[${MAXL}];uniform vec4 mist;
float n2(vec2 p){return n(p)*.62+n(p*2.3+4.)*.27+n(p*5.1+8.)*.11;}
/* one bank: how thick it is here. sp speed, yc height in the picture, th thickness */
float bank(vec2 q,float sc,float sp,float yc,float th){vec2 p=vec2(q.x*sc-t*sp+sc*17.,q.y*sc*2.6+sc*5.);p+=vec2(n(p*.8+t*.045)-.5,n(p*.7-t*.055+9.)-.5)*1.5;float e=(q.y-yc+(n(vec2(q.x*2.2-t*sp*.8,yc*9.))-.5)*.16)/th;return smoothstep(.27,.66,n2(p))*exp(-e*e);}
/* does something between this spot and the lamp stand in the light? */
float shade(vec2 q,float d,vec2 l,float lz){float o=0.;float j=h(gl_FragCoord.xy*.7)*.08;for(int i=1;i<10;i++){float k=float(i)/10.5+j*.6;vec2 p=mix(q,l,k);float hd=texture2D(dp,p).r-mix(d,lz,k);o+=smoothstep(.020,.075,hd)*smoothstep(.30,.12,hd)*(1.-k*.7);}return 1.-clamp(o*.42,0.,.82);}
void main(){
 vec2 uv=vw.xy+v*vw.zw,q=uv;
 for(int i=0;i<5;i++)q.x=uv.x-cam*(texture2D(dp,q).r-.5);
 vec3 m=texture2D(mp,q).rgb;float d=texture2D(dp,q).r,wa=m.g,fo=m.b;vec3 N3=texture2D(nr,q).rgb;float wet=N3.b;vec3 nn=vec3(N3.rg*2.-1.,0.);nn.z=sqrt(max(.08,1.-dot(nn.xy,nn.xy)));vec2 s=q;
 float gust=.6+.4*sin(t*.35+q.x*3.);
 s.x+=fo*gust*(sin(t*1.7+q.x*46.+q.y*21.)*.0011+sin(t*3.1+q.x*90.)*.0005)*(.35+d);
 s.y+=fo*gust*sin(t*2.3+q.x*70.+q.y*50.)*.0004;
 float ps=.35+q.y*1.2;
 vec2 wn=vec2(n(vec2(q.x*38./ps,q.y*150./ps-t*.7))-.5,n(vec2(q.x*30./ps+t*.5,q.y*120./ps+9.))-.5);
 s+=wa*wn*vec2(.007,.0045);
 /* wind in branches, reeds and flowers: a slow sway, gusts that travel through the picture, leaves that rustle */
 vec3 V=texture2D(mv,q).rgb;float gu=n(vec2(q.x*2.2-t*.30,t*.13));
 float sw=V.r*wind*(sin(t*.95+q.x*5.+q.y*2.)*.5+sin(t*1.73+q.x*11.)*.25+(gu-.35)*1.35);
 s.x+=sw*.0088;s.y+=V.r*wind*sin(t*1.3+q.x*9.)*.0018+abs(sw)*V.r*.0016;
 vec2 lf=q*vec2(96.,64.);s+=fo*wind*min(V.r,.6)*(vec2(n(lf+vec2(t*2.1,0.)),n(lf+vec2(5.,t*2.4)))-.5)*.0060*(.35+gu);
 float gs=fo*smoothstep(.08,.35,d)*out_*wind,gw=n(vec2(q.x*5.5-t*.55,q.y*9.+t*.08));s.x+=gs*(gw-.4)*.0020;
 s+=V.g*vec2(sin(t*.6)*.0008,sin(t*.9+q.x*4.)*.0017);
 float se=wa*sea*sin(q.y*190./ps-t*.95+n(vec2(q.x*9.,q.y*20.))*5.);s.y+=se*.0019;
 float rg=0.;for(int i=0;i<6;i++){if(R_[i].w<=.003)continue;vec2 e=(q*vec2(W_,H_)-R_[i].xy)*vec2(1.,2.9);float r=length(e),k=r-R_[i].z;if(abs(k)>30.)continue;float z=cos(k*.42)*exp(-k*k*.012)*R_[i].w;s+=e/max(r,1.)*vec2(1.,.4)*z*.0024;rg+=z;}
 vec3 c=texture2D(bg,s).rgb;
 c*=1.+gs*(smoothstep(.46,.86,gw)*.20-.05);
 c+=max(rg,0.)*vec3(.16,.19,.20)-max(-rg,0.)*.07;
 if(V.b>.01){float st=n(vec2(q.x*640.,q.y*32.-t*6.5))*.6+n(vec2(q.x*980.,q.y*85.-t*11.))*.4;c+=V.b*(st-.40)*vec3(.95,1.05,1.1);}
 c+=max(se,0.)*smoothstep(.40,.72,dot(c,vec3(.3,.59,.11)))*.17;
 float gl=n(vec2(q.x*34./ps+t*.35,q.y*520./ps-t*1.1))*(.45+.55*n(vec2(q.x*9.-t*.2,q.y*60./ps+t*.3)));
 c+=wa*smoothstep(.50,.92,gl)*mix(vec3(.13,.16,.18),vec3(.75,.55,.30),won)*(.5+q.y);
 /* clouds drifting over the land */
 c*=1.-out_*.16*smoothstep(.42,.72,fbm(vec2(q.x*1.5+t*.018,q.y*2.4-t*.006)+3.))*(1.-won*.7);
 vec3 day=c;c*=mix(vec3(1.),mul,nite);float lum=dot(c,vec3(.3,.59,.11));vec3 base=mix(c,day,nite*.55);
 wet*=1.+rain*1.4;
 /* light on scenery: every stone and plank has its own slope */
 vec3 add=vec3(0.),spc=vec3(0.);vec2 P=q*vec2(${W}.,${H}.);
 for(int i=0;i<${MAXL};i++){if(L[i].z<1.)continue;float fl=1.+L[i].w*flick*(.55*(n(vec2(t*7.+float(i)*9.,1.))-.5)+.35*sin(t*11.+float(i)*4.));
  vec2 dl=L[i].xy-P;float r=length(dl*vec2(1.,1.18))/L[i].z;float f=max(0.,1.-r);if(f<=0.)continue;f*=f;
  float wob=flick*L[i].w*sin(t*9.+float(i)*2.)*.05;vec3 dir=normalize(vec3(dl/L[i].z+vec2(wob,-wob*.6),(Z[i].x-d)*1.5+.10));
  float nl=max(0.,dot(nn,dir)),dy=Z[i].y,sd=1.;if(dy>.5)sd=shade(q,d,L[i].xy/vec2(${W}.,${H}.),Z[i].x);
  add+=C[i]*f*fl*(.3+.9*L[i].w)*mix(.62+.62*nl,.12+1.55*nl,dy)*sd;
  float sp=pow(max(0.,dot(nn,normalize(dir+vec3(0.,-.25,.9)))),20.);spc+=C[i]*sp*f*fl*(wet*.9+.05)*sd*(.3+L[i].w);}
 add/=1.+max(add.r,max(add.g,add.b))*.42;c+=base*add*1.42+add*.03+spc*(.25+lum)*.75;
 float ef=1.+flick*(.22*(n(vec2(t*8.,floor(P.x/110.)))-.5)+.08*sin(t*13.+P.x*.01));
 c+=texture2D(em,s).rgb*ef*(.50+nite*.55*(1.-rain*.4));
 /* moon and stars, behind everything that stands in front of the sky */
 if(nite>0.&&out_>0.){float sk=smoothstep(.030,.004,d)*smoothstep(.62,.30,q.y);if(sk>0.&&moon.z>0.){vec2 g=q*vec2(210.,140.),gi=floor(g);float hs=h(gi*.37+3.);if(hs>.962){vec2 o=fract(g)-.5-(vec2(h(gi),h(gi+9.))-.5)*.6;float tw=.65+.35*sin(t*(1.+hs*3.)+hs*90.);c+=vec3(.75,.84,1.)*smoothstep(.16,.0,length(o))*tw*sk*(.75+(hs-.972)*42.);}
   vec2 mv_=(q-moon.xy)*vec2(1.5,1.);float r=length(mv_);c+=vec3(.42,.52,.72)*exp(-r*7.)*.55*sk;float dk=smoothstep(.0445,.0420,r)*sk;c=mix(c,vec3(.93,.94,.88)*(.80+.24*fbm(mv_*38.+4.)),dk);}
  c+=wa*vec3(.30,.38,.52)*smoothstep(.55,.95,gl)*exp(-abs(q.x-moon.x)*5.)*step(.001,moon.z)*1.4;}
 /* wet ground mirrors whoever stands on it */
 vec2 rv=v+nn.xy*vec2(.010,.016)+vec2((n(P*vec2(.05,.012)+t*.05)-.5)*.004,0.);vec4 rf=texture2D(un,rv);float bx=max(base.r,max(base.g,base.b)),sat=(bx-min(base.r,min(base.g,base.b)))/max(bx,.05);wet*=mix(1.,.07,smoothstep(.34,.58,sat));
 if(rf.a>.01)c=mix(c,rf.rgb/max(rf.a,.01)*(.55+.5*lum),rf.a*clamp(wet*1.15+wa*.8,0.,.8)*(.40+.6*smoothstep(.1,.5,nn.z)));
 if(ray>0.){float b=n(vec2((q.x+q.y*.55)*16.-t*.12,t*.09));float b2=n(vec2((q.x+q.y*.55)*44.+t*.1,3.));
  float bm=smoothstep(.45,.95,b*.7+b2*.3)*smoothstep(.85,.0,q.y);c+=vec3(.20,.42,.44)*bm*(.22+lum)*(.55+.9*(1.-d));}
 /* distance fog, in layers that slide past each other */
 float dr=fbm(vec2(q.x*2.6-t*.035,q.y*4.2+t*.012)+fbm(vec2(q.x*2.+t*.02,q.y*3.))*.9);
 float dr2=fbm(vec2(q.x*1.4+t*.022+5.,q.y*6.5));
 float fd=sqrt(d),far=pow(1.-fd,1.5),low=smoothstep(.95,.35,q.y);
 float fg=fogA*(far*(.16+.70*smoothstep(.28,.72,dr))+.26*smoothstep(.50,.80,dr)*low*(1.-fd*.85)*.7+.16*smoothstep(.46,.76,dr2)*smoothstep(.12,.34,d)*smoothstep(.62,.40,d));
 vec3 fc=fogC+add*.30;c=mix(c,fc,clamp(fg,0.,.86));
 c=mix(c,c*vec3(1.30,1.16,.98)+vec3(.16,.09,.02)*smoothstep(.62,.0,q.y),won*pow(1.-fd,1.6)*.85);
 float mz=0.;vec3 mw=vec3(.8);if(mist.x>.004){vec2 mq=(q-mist.yz)*vec2(1.5,2.3);float open=smoothstep(mist.w*.35,mist.w,length(mq)+(n(q*7.+t*.12)-.5)*.10);
  float b1=d<.17&&q.y<.85?bank(q,2.1,.050,.42,.20)*smoothstep(.17,.05,d):0.,b2=d<.46&&q.y>.2?bank(q,2.7,-.062,.60,.17)*smoothstep(.46,.28,d):0.,b3=q.y>.44?bank(q,1.9,.085,.88,.20):0.;
  float k=1.-(1.-b1)*(1.-b2*.95*mix(.40,1.,open));k=max(k,.46*smoothstep(.10,.0,d)*smoothstep(.72,.45,q.y));
  vec3 mc=mix(fogC,vec3(.80,.86,.90)*dot(tint,vec3(.36)),.55)*(.92+.16*n(q*5.+t*.05))+add*.34;c=mix(c,mc,clamp(k*mist.x,0.,.93));mw=mc;/* this part comes in front of everybody: a bank over the ground, a veil that passes at chest height, wisps round the feet */  float b4=q.y>.18&&q.y<.98?bank(q,1.25,-.105,.62,.24):0.;mz=1.-(1.-b3*.94*mix(.42,1.,open))*(1.-b4*.46*mix(.55,1.,open));if(abs(q.y-mist.z-.02)<.17)mz=1.-(1.-mz)*(1.-bank(q,3.1,.11,mist.z+.02,.055)*.5);mz*=mist.x*mix(1.,.40,min(1.,dof*7.));}
 float coc=dof*smoothstep(.05,.34,abs(d-foc));
 /* characters */
 vec4 a=texture2D(ac,v);
 if(a.a>.002){vec2 U0=uv*vec2(W_,H_);float fy=0.,hs_=0.;for(int i=0;i<4;i++)if(A_[i].z>0.&&abs(U0.x-A_[i].x)<A_[i].y&&A_[i].z>fy&&U0.y<A_[i].z+30.&&U0.y>A_[i].z-A_[i].w*1.3){fy=A_[i].z;hs_=A_[i].w;}
  if(fy>0.){float by=texture2D(oc,q).r*1160.;float hid=smoothstep(12.,24.,by-fy)*step(U0.y,fy+5.);
   /* grass and flowers reach over the boots */
   float up=(fy-U0.y)/max(hs_,1.);float gr=fo*smoothstep(.02,.10,texture2D(bg,q).g-texture2D(bg,q).b);float bl=n(vec2(P.x*.42,P.y*.05+3.))*.75+n(vec2(P.x*.9,2.))*.35;hid=max(hid,gr*.85*smoothstep(.62,.85,a.a)*smoothstep(-.050,.010,up)*smoothstep(.042*bl+.010,.018*bl,up));a*=1.-hid;}}
 if(a.a>.002){vec3 A=a.rgb/max(a.a,.004);A*=mix(tint,vec3(1.08,1.,.88),won*.7);
  vec3 la=vec3(0.),rim=vec3(0.);vec2 U=uv*vec2(${W}.,${H}.),pv=1./(vw.zw*vec2(${W}.,${H}.));
  for(int i=0;i<${MAXL};i++){if(L[i].z<1.)continue;vec2 dl=L[i].xy-U;float r=length(dl)/(L[i].z*1.25);float f=max(0.,1.-r);f*=f;if(f<=0.)continue;
   float fl=1.+L[i].w*flick*.45*(n(vec2(t*7.+float(i)*9.,1.))-.5);vec2 dn=normalize(dl+.01);
   float ed=clamp(a.a-texture2D(ac,v+dn*4.*pv).a,0.,1.);
   la+=C[i]*f*fl*(.25+.8*L[i].w)*(1.-.75*Z[i].y);rim+=C[i]*ed*sqrt(f)*fl*(.2+L[i].w);}
  float te=clamp(a.a-texture2D(ac,v+vec2(0.,-2.5)*pv).a,0.,1.);
  A+=A*la*.30+rim*.55+te*fogC*.14*(1.-min(dark,1.));
  A=mix(A,fc,fogA*.10*smoothstep(.3,.7,dr));
  c=mix(c,A,a.a);coc*=1.-a.a;}
 if(mz>.004)c=mix(c,mw,min(mz,mix(.88,.56,a.a)));
 if(dark>0.){vec2 tp=torch.xy;float r=length((q-tp)*vec2(1.5,1.));vec3 dir=normalize(vec3((tp-q)*vec2(1.5,1.)*2.2,(torch.z-d)*1.5+.16));float nl=max(0.,dot(nn,dir));
  float sd=shade(q,d,tp,torch.z);float lit=mix(mix(.22,1.45,nl)*sd,.66,a.a);
  float g=dark>1.5?0.:exp(-r*r*5.2)*(1.+.05*sin(t*2.))*lit;
  c*=dark>1.5?vec3(.02,.03,.04)+.20*smoothstep(.82,1.05,uv.y):vec3(.03,.05,.07)+g*vec3(.86,1.28,1.36)+(gz.w>0.?gz.w*exp(-pow(length((q-gz.xy)*vec2(1.5,1.))/gz.z,3.))*mix(.20,1.,a.a)*vec3(.92,1.02,1.10):vec3(0.));
  if(dark<1.5)c+=vec3(.10,.30,.34)*pow(max(0.,dot(nn,normalize(dir+vec3(0.,0.,1.)))),26.)*wet*exp(-r*r*6.)*sd*(1.-a.a);}
 c+=(day*(1.-a.a)+a.rgb*.8)*flash*vec3(.55,.66,.85);
 if(rain>0.){for(int i=0;i<3;i++){float k=1.+float(i)*.7;vec2 r=vec2(v.x*W_/H_*1.05+v.y*.16,v.y)*vec2(62.*k,3.2*k);r.y-=t*(5.2+float(i)*1.1);float col=h(vec2(floor(r.x),float(i)+2.));r.y+=col*17.;float a_=h(vec2(floor(r.x)+7.,floor(r.y)));float f=fract(r.y);float x_=abs(fract(r.x)-.5);c+=vec3(.55,.64,.72)*step(.62,a_)*smoothstep(.09,.0,x_)*smoothstep(.0,.18,f)*smoothstep(.62,.18,f)*rain*(.20-.045*float(i));}c=mix(c,fogC,rain*.07);}
 gl_FragColor=vec4(c*.80,coc);}`;
/* soft copies for depth of field and glow */
const FB=HEAD+`uniform sampler2D tx;uniform vec2 px;uniform float th;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)*.11);s+=texture2D(tx,vec2(v.x,1.-v.y)+px*float(i))*k;w+=k;}s/=w;if(th>0.){float l=max(s.r,max(s.g,s.b));s.rgb*=smoothstep(th,th+.28,l);}gl_FragColor=s;}`;
const FC=HEAD+`uniform sampler2D sc,s1,s2;uniform vec2 px;uniform float t,fade,won,cine;
void main(){vec2 p=vec2(v.x,1.-v.y);vec4 S=texture2D(sc,p);vec3 c=S.rgb;
 vec3 bl=(texture2D(sc,p+vec2(px.x,0.)).rgb+texture2D(sc,p-vec2(px.x,0.)).rgb+texture2D(sc,p+vec2(0.,px.y)).rgb+texture2D(sc,p-vec2(0.,px.y)).rgb)*.25;c+=clamp(c-bl,-.08,.08)*.35;
 vec4 q=texture2D(s1,p);c=mix(c,q.rgb,smoothstep(.08,.75,max(S.a,min(q.a,S.a*2.)))*.88);c/=.80;
 vec3 g=texture2D(s2,p).rgb/.80;c+=g*vec3(.42,.38,.34);float mx=max(c.r,max(c.g,c.b));c=mix(c,vec3(mx),smoothstep(.95,1.9,mx)*.38);
 /* film curve: deep shadows, highlights that roll off instead of clipping */
 c=max(c,0.);c=c/(1.+max(max(c.r,max(c.g,c.b))-.70,0.)*.72);vec3 k=clamp(c,0.,1.);k=k*k*(3.-2.*k);c=mix(c,k,.50);c*=1.05;
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.17);c+=mix(vec3(-.006,.004,.012),vec3(.014,.004,-.012),smoothstep(.15,.7,l));
 c=mix(c,c*vec3(1.10,1.02,.88)+vec3(.035,.018,0.),won*.75);
 vec2 e=v-.5;c*=1.-dot(e,e)*(.55+cine*.5);c+=(h(v*917.+fract(t))-.5)*.016;gl_FragColor=vec4(c*fade,1.);}`;
const BM={};let g=null,cv,G2=false,pr,pB,pC,u={},uB={},uC={},tex={},RT={},hdFor='',HD={},view=[0,0,1,1],ready=false,cur='',camX=0,cam=0,DM={},maps={},q=1,slow=0,frames=0,avg=.03,again=0,lostT=0;
function sh(ty,s){const o=g.createShader(ty);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o}
function mk(unit){const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));return t}
function prog(fs,names){const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,fs));g.bindAttribLocation(p,0,'p');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p));const o={};for(const k of names)o[k]=g.getUniformLocation(p,k);return[p,o]}
const TX=['bg','mp','em','ac','dp','nr','un','oc','mv'];
function setup(){[pr,u]=prog(FS,[...TX,'A_','R_','mist','wind','sea','nite','rain','flash','mul','moon','t','cam','fogA','won','ray','dark','flick','out_','dof','foc','tint','fogC','torch','gz','vw','L','C','Z']);[pB,uB]=prog(FB,['tx','px','th']);[pC,uC]=prog(FC,['sc','s1','s2','px','t','fade','won','cine']);
 const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 g.useProgram(pr);TX.forEach((k,i)=>{tex[k]=mk(i);g.uniform1i(u[k],i)});cur='';RT={};ready=true}
function rt(k,w,h){let r=RT[k];if(r&&r.w===w&&r.h===h)return r;if(r){g.deleteTexture(r.t);g.deleteFramebuffer(r.f)}g.activeTexture(g.TEXTURE10);const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);
 const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return RT[k]={t,f,w,h}}
function blur(src,dst,dx,dy,th){g.bindFramebuffer(g.FRAMEBUFFER,dst.f);g.viewport(0,0,dst.w,dst.h);g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,src.t);g.uniform1i(uB.tx,10);g.uniform2f(uB.px,dx,dy);g.uniform1f(uB.th,th||0);g.drawArrays(g.TRIANGLES,0,3)}
const im=s=>new Promise((r,j)=>{const i=new Image();i.decoding='async';i.onload=()=>r(i);i.onerror=j;ASSET(s).then(u=>{i.src=u},j)});
/* the sharp, large version of a scene is fetched when you get there (or are about to) */
function hd(k){const K=k+alt(k);return HD[K]||(HD[K]=Promise.all([im('hd_'+K+'.webp'),im('dep_'+k+'.webp'),im('nrm_'+k+'.webp'),im('occ_'+k+'.webp')]).then(r=>{const c=document.createElement('canvas');c.width=384;c.height=256;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(r[3],0,0,384,256);const d=x.getImageData(0,0,384,256).data,o=new Float32Array(384*256);for(let j=0;j<o.length;j++)o[j]=d[j*4]/255*1160;BM[k]=o;const ks=Object.keys(HD);if(ks.length>5)for(const q of ks.slice(0,ks.length-5))if(q!==K&&q!==cur)delete HD[q];return r}).catch(()=>{delete HD[K];return null}))}
const alt=k=>X.alt?X.alt(k):'';
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const X={ZOOM,CFG,get on(){return ready},
 init(canvas){cv=canvas;try{const o={alpha:false,antialias:false,powerPreference:'high-performance'};g=cv.getContext('webgl2',o);G2=!!g;if(!g)g=cv.getContext('webgl',o);if(!g)return false;setup();
   cv.addEventListener('webglcontextlost',e=>{if(e.target!==cv)return;e.preventDefault();ready=false;clearTimeout(lostT);lostT=setTimeout(()=>X.renew(),1200)});
   cv.addEventListener('webglcontextrestored',e=>{if(e.target!==cv)return;clearTimeout(lostT);try{setup()}catch(e){X.renew()}});return true}catch(e){console.error('FX',e);ready=false;cv.style.display='none';return false}},
 /* the phone took the graphics memory back and does not return it: start again on a clean canvas */
 renew(n=0){if(ready)return;const o=cv,c=o.cloneNode(false);o.replaceWith(c);c.style.display='';if(!X.init(c)&&n<6)lostT=setTimeout(()=>X.renew(n+1),1500*(n+1))},
 load(names){return Promise.all(names.flatMap(k=>{const r=[['map_',k],['mov_',k]];if(['village','beekeeper','smithy','mill','toll','store','deck','hut','inmill','lens','ice','plein','haven','werf','grot','onder','yard','church','crypt','tomb','shaft'].includes(k))r.push(['em_',k]);if(k==='lighthouse')r.push(['em_','lighthouse_lit']);return r.map(([p,k])=>new Promise(ok=>{const i=new Image();i.onload=()=>{maps[p+k]=i;if(p==='map_'){const c=document.createElement('canvas');c.width=160;c.height=107;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,160,107);const d=x.getImageData(0,0,160,107).data,o=new Float32Array(160*107);for(let j=0;j<o.length;j++)o[j]=d[j*4]/255;DM[k]=o}ok()};i.onerror=ok;ASSET(p+k+'.webp').then(u=>{i.src=u},ok)}))}))},
 resize(w,h){if(!cv)return;const s=Math.min(1,3840/w)*q;cv.width=Math.max(1,Math.round(w*s));cv.height=Math.max(1,Math.round(h*s))},
 depth(k,x,y){const d=DM[k];if(!d)return.5;const c=Math.max(0,Math.min(159,x/W*160|0)),r=Math.max(0,Math.min(106,y/H*107|0));return d[r*160+c]},
 /* sideways shift, in scene pixels, of whatever stands at x,y */
 shift(k,x,y){return ready&&X.has(k)?cam*(X.depth(k,x,y)-.5)*W:0},
 has(k){return!!maps['map_'+k]},
 follow(x,t,dt){const want=still?0:-(x/W-.5)*2*PAR/W+Math.sin(t*.22)*3/W;camX+=(want-camX)*Math.min(1,dt*1.6);cam=camX},
 view(x,y,w,h){view=[x/W,y/H,w/W,h/H]},
 /* the floor line that belongs to a spot (slopes and stairs lie higher than the picture suggests) */
 floor(k,x,y){const d=BM[k];if(!d)return y;const c=Math.max(0,Math.min(383,x/4|0)),r=Math.max(0,Math.min(255,y/4|0));let v=0;for(let i=-3;i<4;i++)v=Math.max(v,d[r*384+Math.max(0,Math.min(383,c+i))]);return Math.max(y,v)},
 prefetch(k){if(ready)hd(k)},
 /* the lamps that reach a figure at x,y: direction (right, up, towards you) and colour */
 lightsAt(k,x,y,dyn){const c=CK(k)||{},d=X.depth(k,x,Math.min(H-2,y+60)),o=[];for(const l of[...(c.L||[]),...(dyn||[])]){const dx=l[0]-x,dy=y-l[1],r=Math.hypot(dx,dy)/(l[2]*1.35);if(r>=1)continue;const f=(1-r)*(1-r)*(.35+1.1*l[3])*(1+(l[3]>.3&&!still?Math.sin(performance.now()*.011+l[0])*.10*l[3]:0)),z=l[7]!==undefined?l[7]:(X.depth(k,l[0],l[1])-d)*1.4+.15,n=Math.hypot(dx/l[2],dy/l[2],z)||1;o.push([dx/l[2]/n,dy/l[2]/n,z/n,l[4]*f,l[5]*f,l[6]*f,f,l[8]!==undefined])}return o.sort((a,b)=>b[6]-a[6]).slice(0,4)},
 amb(k,m){const c={...DEF,...CK(k),...(m&&m!=='day'?MOOD[m]:{})};return{fog:c.fog,tint:c.tint}},
 snap(x){camX=still?0:-(x/W-.5)*2*PAR/W},
 render(k,bg,actor,under,o){if(!ready||!X.has(k))return false;const M=o.mood&&o.mood!=='day'?(o.inside?{nite:o.mood==='night'?.30:.35,mul:[.45,.52,.72],wind:o.mood==='storm'&&!o.fixed?.6:0}:MOOD[o.mood]):{},c0=CK(k)||{},c={...DEF,...c0,...M};if(M.sea)c.sea=(c0.sea||0)*M.sea;if(k==='wood'&&o.mood!=='day')c.mul=c.mul.map(v=>Math.min(1,v*1.7));
  if(o.mood==='storm'){if(o.t>nextFlash||nextFlash>o.t+40){nextFlash=o.t+5+Math.random()*9;flash=1;X.onflash&&X.onflash()}flash*=.90;if(flash<.02)flash=0}else flash=0;
  const up=(n,i,m,mip)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex[n]);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(m)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,m);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(n==='nr'?[128,128,30,255]:[0,0,0,255]));
   if(G2){if(mip)g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR)}};
  g.useProgram(pr);
  const K=k+alt(k);if(cur!==K){cur=K;hdFor='';up('bg',0,bg);up('mp',1,maps['map_'+k]);up('em',2,maps['em_'+K]||maps['em_'+k]);up('dp',4,maps['map_'+k]);up('nr',5,null);up('oc',7,null);up('mv',8,maps['mov_'+k]);
   for(const x of Object.keys(HD))if(x!==K&&!(o.near||[]).some(n=>n+alt(n)===x))delete HD[x];
   hd(k).then(r=>{if(r&&cur===K&&ready){g.useProgram(pr);up('bg',0,r[0],true);up('dp',4,r[1]);up('nr',5,r[2]);up('oc',7,r[3]);hdFor=K}})}
  for(const[n,i,m]of[['ac',3,actor],['un',6,under]]){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex[n]);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,m)}
  const st=c.L||[],dy=o.lights||[],LL=[...st.slice(0,MAXL-dy.length),...dy].slice(0,MAXL),a=new Float32Array(MAXL*4),b=new Float32Array(MAXL*3),z=new Float32Array(MAXL*2);
  LL.forEach((l,i)=>{const dyn=dy.includes(l);a.set(l.slice(0,4),i*4);b.set(l.slice(4,7),i*3);z.set([X.depth(k,l[0],dyn&&l[8]||l[1])+(dyn?.10:.03),dyn?1:0],i*2)});
  const Wd=cv.width,Hd=cv.height,A=rt('a',Wd,Hd),w1=Math.max(2,Wd>>2),h1=Math.max(2,Hd>>2),B=rt('b',w1,h1),B2=rt('b2',w1,h1),w2=Math.max(2,Wd>>4),h2=Math.max(2,Hd>>4),D=rt('d',w2,h2),D2=rt('d2',w2,h2);
  g.bindFramebuffer(g.FRAMEBUFFER,A.f);g.viewport(0,0,Wd,Hd);
  g.uniform1f(u.t,o.t%3600);g.uniform1f(u.cam,cam);g.uniform1f(u.fogA,c.amt*(o.won?.12:1));const WV=k==='haven'&&!alt(k)||k==='plein'&&window.__markt?.12:k==='lighthouse'&&alt(k)?.38:1;g.uniform1f(u.won,o.won&&o.out?WV:0);g.uniform1f(u.ray,c.ray?1:0);g.uniform1f(u.dark,o.dark||0);g.uniform1f(u.flick,still?0:1);g.uniform1f(u.out_,o.out?1:0);g.uniform1f(u.dof,o.dof||0);g.uniform1f(u.foc,X.depth(k,o.torch[0],Math.min(H-2,o.torch[1]+120)));
  g.uniform3fv(u.tint,c.tint);g.uniform3fv(u.fogC,o.won&&o.out?(WV<1?[.84,.80,.74]:[.95,.80,.62]):c.fog);{const z=window.__gz4&&k==='cave'?window.__gz4():null;z?g.uniform4f(u.gz,z[0]/W,z[1]/H,z[2]/H,z[3]):g.uniform4f(u.gz,0,0,1,0)}g.uniform3f(u.torch,o.torch[0]/W,o.torch[1]/H,X.depth(k,o.torch[0],Math.min(H-2,o.torch[1]+120))+.10);g.uniform4fv(u.vw,view);{const q=new Float32Array(16);(o.acts||[]).slice(0,4).forEach((m,i)=>q.set(m,i*4));g.uniform4fv(u.A_,q)}{const q=new Float32Array(24);(o.rings||[]).slice(0,6).forEach((m,i)=>q.set(m,i*4));g.uniform4fv(u.R_,q)}g.uniform4f(u.mist,o.mist||0,o.torch[0]/W,(o.torch[1]+112)/H,o.clear||.3);g.uniform1f(u.wind,still?.15:(c.wind??1));g.uniform1f(u.sea,c.sea||0);g.uniform1f(u.nite,c.nite||0);g.uniform1f(u.rain,o.inside?0:(c.rain||0));g.uniform1f(u.flash,still?flash*.25:flash*(flash>.55&&flash<.72?.4:1)*(o.inside?.35:.8));g.uniform3fv(u.mul,c.mul||[1,1,1]);{const m=MOON[k];g.uniform3f(u.moon,m?m[0]:0,m?m[1]:0,o.mood==='night'&&m&&m[0]?1:0)}g.uniform4fv(u.L,a);g.uniform3fv(u.C,b);g.uniform2fv(u.Z,z);g.drawArrays(g.TRIANGLES,0,3);
  g.useProgram(pB);{const H=rt('h',Math.max(2,Wd>>1),Math.max(2,Hd>>1));blur(A,H,.45/Wd,.45/Hd);blur(H,B2,.8/w1,0);blur(B2,B,0,1.15/h1);blur(B,B2,1.15/w1,0);blur(B2,B,0,1.0/h1)}blur(B,D2,2/w2,0,.52);blur(D2,D,0,2.4/h2);blur(D,D2,2.2/w2,0);blur(D2,D,0,2.2/h2);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,Wd,Hd);g.useProgram(pC);[[A,9,uC.sc],[B,10,uC.s1],[D,11,uC.s2]].forEach(([r,i,l])=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,r.t);g.uniform1i(l,i)});
  g.uniform2f(uC.px,1/Wd,1/Hd);g.uniform1f(uC.t,o.t%60);g.uniform1f(uC.fade,o.fade);g.uniform1f(uC.won,o.won&&o.out?WV:0);g.uniform1f(uC.cine,o.dof||0);g.drawArrays(g.TRIANGLES,0,3);return true},
 /* only a phone that really can't keep up (under 22 pictures a second for a while) gets a slightly smaller picture, never less than two dots per point */
 pace(dt){if(++frames<150||dt>.5)return;avg+=(Math.min(dt,.12)-avg)*.03;if(avg<.045){slow=0;return}if(++slow<70)return;slow=0;frames=0;avg=.03;const dp=Math.min(3,devicePixelRatio||1),lo=dp>2?2/dp:.85;if(q>lo+.01){q=Math.max(lo,q*.88);dispatchEvent(new Event('fx-resize'))}},
 /* another place, another chance at full size (twice at most) */
 fresh(){if(q<1&&again<2){again++;q=1;frames=0;slow=0;avg=.03;dispatchEvent(new Event('fx-resize'))}},get q(){return q}
};return X})();
