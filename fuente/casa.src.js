/* La casa de 13: un cubo de cristal 3D diminuto, sobre el fondo de la app, donde el cachorro vive por su cuenta.
   Compilar (genera ../casa.js):
     npm i three@0.180 esbuild && npx esbuild fuente/casa.src.js --bundle --minify --format=iife --legal-comments=none --outfile=casa.js
   No hay bucles grabados: el esqueleto se mueve con cinemática inversa y un «cerebro» elige qué hacer.
   API: CASA.monta(canvas) · CASA.estado('bien'|'malo'|'dormido') · CASA.come() · CASA.toca() */
import {Scene,PerspectiveCamera,WebGLRenderer,Group,Mesh,MeshLambertMaterial,MeshBasicMaterial,BufferGeometry,Float32BufferAttribute,
  SphereGeometry,LatheGeometry,BoxGeometry,PlaneGeometry,CylinderGeometry,TorusGeometry,Vector2,Color,HemisphereLight,DirectionalLight,PointLight,
  CanvasTexture,Sprite,SpriteMaterial,PCFSoftShadowMap,SRGBColorSpace} from 'three';

const {sin,cos,PI,min,max,abs,hypot,atan2,acos,sqrt,random,exp}=Math;
const lim=(v,a,b)=>min(b,max(a,v)),az=(a,b)=>a+random()*(b-a),elige=l=>l[random()*l.length|0];
const mat=(c,o={})=>new MeshLambertMaterial({color:c,...o});
const malla=(g,m,x=0,y=0,z=0,p)=>{const o=new Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o};
const bola=(r,m,x,y,z,p,sx=1,sy=1,sz=1)=>{const o=malla(new SphereGeometry(r,16,12),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
// cápsula que se estrecha: de radio a (arriba, en el origen) a radio b (abajo, a distancia L)
function hueso(a,b,L,m,p){const q=[];for(let i=0;i<=6;i++){const t=PI/2*i/6;q.push(new Vector2(b*sin(t),-L-b*cos(t)))}
  for(let i=0;i<=6;i++){const t=PI/2*i/6;q.push(new Vector2(a*cos(t),a*sin(t)))}return malla(new LatheGeometry(q,12),m,0,0,0,p)}

/* ---------- el perro ---------- */
const CANELA=0xc98d4e,CLARO=0xdcae74,NEGRO=0x2a2322,LOMO=0x9c6535;
const L1=.215,L2=.215;
class Perro{
  constructor(){
    const T=mat(CANELA),N=mat(NEGRO),C=mat(CLARO);
    this.g=new Group();this.cuerpo=new Group();this.g.add(this.cuerpo);
    // tronco: secciones a lo largo del eje x (delante = +x)
    const S=[[-.36,.03,.02,.02],[-.34,.02,.085,.075],[-.27,.005,.125,.108],[-.14,.01,.122,.105],[0,0,.128,.11],[.14,-.012,.147,.122],[.25,0,.142,.118],[.33,.03,.1,.085],[.365,.04,.02,.02]],n=16,v=[],k=[],ix=[];
    const a=new Color(CANELA),l=new Color(LOMO),cl=new Color(CLARO),c=new Color();
    S.forEach(([x,y,ry,rz],i)=>{for(let j=0;j<=n;j++){const t=j/n*2*PI,s=sin(t);v.push(x,y+ry*s,rz*cos(t));c.copy(a).lerp(s>0?l:cl,s>0?s*s*.75:s*s*.7);k.push(c.r,c.g,c.b);
      if(i&&j<n){const q=i*(n+1)+j,r=q-n-1;ix.push(r,q,r+1,q,q+1,r+1)}}});
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(v,3));g.setAttribute('color',new Float32BufferAttribute(k,3));g.setIndex(ix);g.computeVertexNormals();
    this.tronco=malla(g,new MeshLambertMaterial({vertexColors:true}),0,0,0,this.cuerpo);
    // cuello y cabeza (la cabeza se orienta aparte)
    this.cuello=new Group();this.cuello.position.set(.27,.05,0);this.cuerpo.add(this.cuello);
    const h=hueso(.1,.078,.2,T,this.cuello);h.rotation.z=PI/2;
    this.cab=new Group();this.cab.position.set(.23,0,0);this.cab.scale.setScalar(1.2);this.cuello.add(this.cab);
    bola(.125,T,0,.02,0,this.cab,1.02,.95,.98);
    bola(.105,N,.052,-.015,0,this.cab,1,.86,.98);                       // máscara
    const m=hueso(.068,.046,.115,N,this.cab);m.rotation.z=PI/2-.12;m.position.set(.075,-.025,0);
    bola(.021,mat(0x0c0a0a),.232,-.02,0,this.cab,1,.85,1.2);
    this.lengua=bola(.026,mat(0xe58a8f),.165,-.082,0,this.cab,1.5,.4,.9);
    this.ojos=[-1,1].map(s=>{const o=new Group();o.position.set(.108,.04,.062*s);this.cab.add(o);
      const e=bola(.026,mat(0x120c08,{emissive:0x0a0503}),0,0,0,o);bola(.0095,new MeshBasicMaterial({color:0xffffff}),.017,.01,.004*s,o);return o});
    this.orejas=[-1,1].map(s=>{const o=new Group();o.position.set(-.025,.1,.075*s);this.cab.add(o);
      const q=[[.001,.19],[.018,.165],[.038,.11],[.052,.05],[.05,0],[.03,-.03]].map(a=>new Vector2(...a)).reverse();
      const e=malla(new LatheGeometry(q,12),mat(0x4a3327),0,0,0,o);e.scale.set(.42,1,1);
      const i=malla(new LatheGeometry(q,12),mat(0xb5786a),.012,.006,0,o);i.scale.set(.3,.82,.68);return o});
    // patas: 0 y 1 delanteras, 2 y 3 traseras
    this.patas=[[.235,-1],[.235,1],[-.25,-1],[-.25,1]].map(([x,s],i)=>{const d=i<2,A=new Group(),B=new Group(),P=new Group();A.position.set(x,d?-.05:-.02,s*.075);this.cuerpo.add(A);
      hueso(d?.058:.082,d?.04:.046,L1,T,A);B.position.y=-L1;A.add(B);hueso(d?.04:.045,.03,L2-.03,T,B);P.position.y=-L2;B.add(P);bola(.043,mat(0x4b3a30),.018,.012,0,P,1.35,.72,1);
      return {A,B,P,x,y:d?-.05:-.02,d,s}});
    // cola en cadena
    this.cola=[];let p=this.cuerpo;for(let i=0;i<5;i++){const q=new Group();q.position.set(i?-.075:-.33,i?0:.05,0);p.add(q);const t=hueso([.04,.038,.036,.032,.026][i],[.038,.036,.032,.026,.014][i],.075,i<3?T:N,q);t.rotation.z=-PI/2;this.cola.push(q);p=q}
    this.p={...POSE.pie};this.t={...POSE.pie};this.x=0;this.z=0;this.h=0;this.v=0;this.f=0;this.alza=0;this.meneo=0;this.fc=0;this.res=0;this.tiembla=0;this.gal=0;this.hx=0;
  }
  // aplica pose + marcha + respiración
  dibuja(dt,T){
    const p=this.p,k=1-exp(-dt*(this.rapidez||9));for(const c in p)p[c]+=(this.t[c]-p[c])*k;
    const v=this.v,corre=lim((v-.8)/.7,0,1);this.gal+=(corre-this.gal)*k;const s=(.075+.1*lim(v,0,1)+.075*this.gal),and=lim(v/.12,0,1);
    this.f+=dt*2*PI*v/(4*s);const f=this.f,des=[0,PI,PI,0],dg=[.5,0,PI+.3,PI-.2];
    const resp=sin(T*this.ritmo)*this.hondo,bob=and*(abs(sin(f))*.012*(1-this.gal)+(sin(f+.6)*.035+.02)*this.gal);
    const by=p.by+bob+resp*.004,inc=p.p+and*this.gal*sin(f+1.9)*.13,g=this.g;
    g.position.set(this.x,this.alza,this.z);g.rotation.y=this.h;
    this.cuerpo.position.set(p.bx,by,0);this.cuerpo.rotation.set(p.rl+(this.tiembla?sin(T*42)*.28*this.tiembla:0),0,inc);
    this.tronco.scale.set(1,1+resp*.05,1+resp*.07);
    this.patas.forEach((q,i)=>{
      const fi=f+des[i]*(1-this.gal)+dg[i]*this.gal,lev=max(0,-sin(fi));
      const fx=p['x'+(q.d?'d':'t')]+(q.s>0?p.dx:-p.dx)*(q.d?1:0)+and*s*cos(fi),fy=.012+and*lev*(.05+.07*this.gal)+(i===1?p.pata:0);
      const c=cos(inc),n=sin(inc),X=p.bx+q.x*c-q.y*n,Y=by+q.x*n+q.y*c;let dx=fx-X,dy=fy-Y,d=lim(hypot(dx,dy),.09,L1+L2-.002);
      const a=atan2(dx,-dy),b=acos(lim((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),t1=q.d?a-b:a+b;
      const kx=L1*sin(t1),ky=-L1*cos(t1),e=d/max(hypot(dx,dy),1e-4),t2=atan2(dx*e-kx,-(dy*e-ky));
      q.A.rotation.z=t1-inc;q.A.rotation.x=-q.s*p.ab;q.B.rotation.z=t2-t1;q.P.rotation.z=lim(-t2,-1.5,1.5)});
    const cab=and*sin(f*2)*.05;
    this.cuello.rotation.set(0,p.hy*.45,p.nk-inc+cab*.6);this.cab.rotation.set(p.hr,p.hy*.6,p.hp-p.nk-cab*.4);
    // orejas, ojos y cola con vida propia
    this.gesto=(this.gesto||0)-dt;if(this.gesto<0){this.gesto=az(1.5,5);this.oq=random()<.5?0:1;this.ot=.35}this.ot=max(0,(this.ot||0)-dt);
    this.orejas.forEach((o,i)=>{const w=i===this.oq?sin(this.ot*28)*.25*(this.ot>0):0,s=i?1:-1;o.rotation.set(s*(.16+p.or*1.15)+w,0,.05+p.or*.5+this.gal*.7*and+w*.4);});
    this.parp=(this.parp??2)-dt;if(this.parp<-.13)this.parp=az(1.5,4.5);const ab=this.parp<0?.12:p.oj;this.ojos.forEach(o=>{o.scale.set(1,max(.12,ab),1);o.children[1].visible=ab>.35});
    this.lengua.visible=p.ln>.5;this.lengua.position.y=-.082-.008*sin(T*14);
    this.meneo+=((this.t.mn||0)-this.meneo)*min(1,dt*5);this.fc+=dt*(9+this.meneo*9);
    this.cola.forEach((q,i)=>{q.rotation.z=i?-p.cu*.55:-(p.cl)+(-0);q.rotation.y=sin(this.fc-i*.55)*this.meneo*(i?.22:.5)+(i?p.cy:0)});
  }
}
// by altura · p inclinación · xd/xt pie delantero/trasero · nk cuello · hp/hy/hr cabeza · cl/cu cola · or orejas caídas · oj ojos · ab patas abiertas · mn meneo
const pie={by:.435,bx:0,p:0,xd:.25,xt:-.27,dx:0,nk:.95,hp:0,hy:0,hr:0,cl:.25,cu:-.35,cy:0,or:0,oj:1,ab:.02,rl:0,pata:0,ln:0,mn:.15};
const POSE={pie,
  olfatea:{...pie,by:.41,p:-.16,nk:-.62,hp:-.85,cl:-.2,mn:.3},
  come:{...pie,by:.39,p:-.27,xd:.3,nk:-.7,hp:-1.0,cl:-.1,cu:-.3,mn:.7},
  sienta:{...pie,by:.31,bx:-.05,p:.66,xd:.2,xt:-.08,nk:1.15,hp:.02,cl:.55,cu:-.25,ab:.16,mn:.5},
  tumba:{...pie,by:.15,p:.07,xd:.52,xt:-.06,nk:.85,hp:0,cl:.5,cu:-.1,ab:.3,mn:.15},
  descansa:{...pie,by:.145,p:.02,xd:.54,xt:-.06,dx:.03,nk:-.25,hp:-.08,cl:.5,cu:0,cy:.2,or:.25,oj:.55,ab:.3,mn:0},
  duerme:{...pie,by:.15,p:0,xd:.36,xt:.02,dx:.04,nk:-.12,hp:-.1,hy:-.95,hr:-.22,cl:.55,cu:0,cy:-.42,or:.35,oj:0,ab:.32,rl:.12,mn:0},
  juega:{...pie,by:.32,p:-.52,xd:.5,xt:-.2,nk:.75,hp:.12,cl:-.5,cu:-.5,ln:1,mn:1},
  estira:{...pie,by:.33,bx:-.08,p:-.55,xd:.5,xt:-.3,nk:.5,hp:.35,cl:-.3,cu:-.5,oj:0,mn:.1},
  triste:{...pie,by:.41,p:-.05,nk:.2,hp:-.4,cl:1.0,cu:.1,or:.8,oj:.5,mn:0}};

/* ---------- la habitación ---------- */
const CAMA={x:-1.3,z:-1.0,r:.58},RUMBO=-.55,CUENCO={x:1.4,z:-.55},Z0=-2.1,Z1=1.05,AN=2.3,AL=1.72;
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t};
function cubo(sc){
  const F=Z1+.62,L=F-Z0,ZM=(Z0+F)/2,plano=(w,h,m,x,y,z,ry=0,rx=0)=>{const o=malla(new PlaneGeometry(w,h),m,x,y,z,sc);o.rotation.set(rx,ry,0);o.castShadow=o.receiveShadow=false;return o};
  // suelo de cristal esmerilado: recibe sombras y deja pasar el fondo
  const esm=lienzo(256,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(188,208,232,.72)');q.addColorStop(1,'rgba(216,229,245,.9)');g.fillStyle=q;g.fillRect(0,0,w,h)});
  const s=plano(AN*2,L,new MeshLambertMaterial({map:esm,transparent:true}),0,0,ZM,0,-PI/2);s.receiveShadow=true;
  // paredes: casi nada, con un reflejo en diagonal
  const brillo=(a,b)=>lienzo(256,128,(g,w,h)=>{g.fillStyle='rgba(170,205,240,.13)';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.2)';for(const [x,n] of[[a,34],[b,12]]){g.beginPath();g.moveTo(x,h);g.lineTo(x+n,h);g.lineTo(x+n+70,0);g.lineTo(x+70,0);g.fill()}});
  const vid=t=>new MeshBasicMaterial({map:t,transparent:true,depthWrite:false});
  plano(AN*2,AL,vid(brillo(120,166)),0,AL/2,Z0);
  plano(L,AL,vid(brillo(60,104)),-AN,AL/2,ZM,PI/2);plano(L,AL,vid(brillo(90,134)),AN,AL/2,ZM,-PI/2);
  // cantos del cristal
  const canto=new MeshBasicMaterial({color:0x9cc3e6,transparent:true,opacity:.85}),luzc=new MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9}),G=.04;
  const barra=(w,h,l,x,y,z,m=canto)=>{const o=malla(new BoxGeometry(w,h,l),m,x,y,z,sc);o.castShadow=o.receiveShadow=false};
  barra(AN*2,G,G,0,0,Z0);barra(AN*2,G,G,0,AL,Z0);for(const d of[-1,1]){barra(G,AL,G,AN*d,AL/2,Z0);barra(G,G,L,AN*d,0,ZM);barra(G,G,L,AN*d,AL,ZM);barra(G*.4,AL,G*.4,(AN-.03)*d,AL/2,Z0+.03,luzc)}
  // alfombra
  const al=malla(new CylinderGeometry(.95,.95,.014,48),mat(0xffffff),.12,.007,-.1,sc);al.scale.z=.62;al.castShadow=false;
  const al2=malla(new CylinderGeometry(.82,.82,.016,48),mat(0xf08a6a),.12,.008,-.1,sc);al2.scale.z=.6;al2.castShadow=false;
  // cama
  const B=new Group();B.position.set(CAMA.x,0,CAMA.z);sc.add(B);const az1=mat(0x4766a8);
  const bo=malla(new TorusGeometry(CAMA.r,.1,12,36),az1,0,.075,0,B);bo.rotation.x=PI/2;malla(new CylinderGeometry(CAMA.r,CAMA.r,.11,32),mat(0xf4ead8),0,.06,0,B);
  // cuenco
  const C=new Group();C.position.set(CUENCO.x,0,CUENCO.z);sc.add(C);malla(new CylinderGeometry(.15,.2,.12,24,1),mat(0xd5483f),0,.06,0,C);
  malla(new CylinderGeometry(.125,.125,.01,24),mat(0x7a2520),0,.121,0,C);const pienso=bola(.12,mat(0x7b4a25),0,.115,0,C,1,.38,1);
  // planta
  const Q=new Group();Q.position.set(1.86,0,-1.66);sc.add(Q);malla(new CylinderGeometry(.19,.14,.34,18),mat(0xf0eee8),0,.17,0,Q);const ho=mat(0x3f8a56),hojas=[];
  for(let i=0;i<9;i++){const o=new Group();o.position.y=.32;o.rotation.set(0,i*2.4,.25+.09*(i%4));const h=bola(.1,i%2?ho:mat(0x57a56b),0,.42,0,o,.35,3.4+(i%3)*.5,1);Q.add(o);hojas.push(o)}
  // lámpara luna y hueso
  const lam=bola(.17,new MeshBasicMaterial({color:0xfff0c8}),.98,.2,-1.74,sc);lam.castShadow=false;malla(new CylinderGeometry(.09,.12,.05,20),mat(0xc9a27a),.98,.025,-1.74,sc);
  const U=new Group(),mh=mat(0xe9d9b8);U.position.set(.42,.04,-1.28);U.rotation.y=.5;sc.add(U);const hu=malla(new CylinderGeometry(.024,.024,.2,10),mh,0,0,0,U);hu.rotation.z=PI/2;for(const a of[-1,1])for(const b of[-1,1])bola(.036,mh,.1*a,0,.026*b,U);
  // pelota
  const pe=bola(.085,mat(0xd7e24a),.7,.085,.3,sc);
  return {pienso,hojas,lam,pelota:{m:pe,x:.7,z:.3,vx:0,vz:0}};
}

/* ---------- vida ---------- */
let R,sc,cam,perro,H,luz,cie,lampara,zetas=[],T=0,estado='bien',plan=null,energia=1,cola=[],listo=false,ultimas=[],hora=null;
const HORA=()=>hora??(new Date().getHours()+new Date().getMinutes()/60);
const borde=z=>min(AN-.45,.385*(5.35-z)-.42);
const punto=(z0=-1.35,z1=.75)=>{for(let i=0;i<20;i++){const z=az(z0,z1),b=borde(z),x=az(-b,b);if(hypot(x-CAMA.x,z-CAMA.z)>.85&&hypot(x-CUENCO.x,z-CUENCO.z)>.55&&!(x>1.45&&z<-1.1))return [x,z]}return [0,0]};
const ang=a=>atan2(sin(a),cos(a));
/* Cada acción es un generador: cede en cada fotograma y recibe dt. Así se encadenan sin bucles fijos. */
function* espera(s,cada){while(s>0){const d=yield;s-=d;if(cada)cada(d)}}
function* ve(x,z,vel=.6,{cerca=.06,pose='pie',mira}={}){
  const p=perro;pon(pose,{mn:vel>1?.5:.3,ln:vel>1?1:0});let lim_t=9;
  while(lim_t>0){const dt=yield;lim_t-=dt;let dx=x-p.x,dz=z-p.z;const d=hypot(dx,dz);if(d<cerca)break;
    // rodea el cuenco y la cama si no van con él
    for(const [ox,oz,r] of[[CUENCO.x,CUENCO.z,.42],[CAMA.x,CAMA.z,.8]]){const ex=p.x-ox,ez=p.z-oz,e=hypot(ex,ez);if(hypot(x-ox,z-oz)>r&&e<r+.25&&e>.01){const f=(r+.25-e)*3.2*d;dx+=(ex/e-ez/e*.6)*f*.5;dz+=(ez/e+ex/e*.6)*f*.5}}
    const q=atan2(-dz,dx),e=ang(q-p.h),g=vel>1?7:4.2;p.h+=lim(e,-g*dt,g*dt);
    const o=vel*max(.12,cos(lim(abs(e),0,1.5)))*lim(d/.3,.3,1);p.v+=(o-p.v)*min(1,dt*6);p.x+=cos(p.h)*p.v*dt;p.z-=sin(p.h)*p.v*dt;
    p.t.hy=lim(e*.6,-.6,.6)}
  p.t.hy=0;yield* frena()}
function* frena(){while(perro.v>.02){const dt=yield;perro.v*=exp(-dt*12);perro.x+=cos(perro.h)*perro.v*dt;perro.z-=sin(perro.h)*perro.v*dt}perro.v=0}
function* gira(h,g=4){let t=2;while(t>0){const dt=yield;t-=dt;const e=ang(h-perro.h);if(abs(e)<.04)break;perro.h+=lim(e,-g*dt,g*dt);perro.v=.09}perro.v=0}
const pon=(n,x={})=>{perro.t={...POSE[n],...x}};
const camara=()=>atan2(-(4.6-perro.z),(0-perro.x)*.6);                 // rumbo para mirarte a ti
function* mira(s){yield* espera(s,(()=>{let t=0;return d=>{t-=d;if(t<0){t=az(.7,1.8);perro.t.hy=az(-.8,.8);perro.t.hr=random()<.3?az(-.35,.35):0}}})())}
function* salta(n=1){for(let i=0;i<n;i++){let t=0;while(t<.34){t+=yield;perro.alza=max(0,sin(t/.34*PI))*.16}perro.alza=0;yield* espera(.07)}}
function* sacude(){pon('pie',{oj:0});let t=.9;while(t>0){t-=yield;perro.tiembla=sin(max(0,t)/.9*PI)}perro.tiembla=0}
function* despierta(){perro.rapidez=3.5;pon('tumba',{oj:.4});yield* espera(1.1);perro.t.oj=1;perro.t.hy=-.5;yield* espera(.8);perro.rapidez=5;pon('estira');yield* espera(1.5);perro.rapidez=9;yield* sacude();yield* espera(.2)}
const estaDormido=()=>perro.t.nk===POSE.duerme.nk&&perro.t.hy<-.7;
const enCama=()=>hypot(perro.x-CAMA.x,perro.z-CAMA.z)<.3;
function* aCama(vel=.55,pose='pie'){if(enCama())return;yield* ve(CAMA.x+.75,CAMA.z+.45,vel,{cerca:.18,pose});yield* ve(CAMA.x,CAMA.z,vel*.8,{pose});
  let h=perro.h,t=0;while(t<1){const dt=yield;t+=dt*.42;perro.h=h+t*2*PI;perro.v=.16}perro.v=0;yield* gira(RUMBO)}   // la vuelta de rigor antes de tumbarse
const ACC={
  *paseo(){for(let i=0,n=1+random()*3|0;i<n;i++){yield* ve(...punto(),az(.45,.7));pon('pie');yield* mira(az(.6,2))}},
  *olfatea(){for(let i=0;i<3;i++){yield* ve(...punto(),.3,{pose:'olfatea'});pon('olfatea');yield* espera(az(.5,1.3),()=>{perro.t.hy=sin(T*5)*.25})}pon('pie');yield* espera(.6)},
  *carreras(){pon('juega');yield* espera(.7);for(let i=0,n=3+random()*4|0;i<n;i++){const l=i%2?1:-1,z=az(-.9,.6);yield* ve(l*min(1.25,borde(z)),z,az(1.7,2.2),{cerca:.25})}pon('pie',{ln:1,mn:.8});yield* espera(1.4);energia-=.2},
  *pelota(){const b=H.pelota;for(let i=0,n=3+random()*3|0;i<n;i++){let t=5;pon('pie',{mn:.8,ln:1});
      while(t>0){const dt=yield;t-=dt;const dx=b.x-perro.x,dz=b.z-perro.z,d=hypot(dx,dz);const e=ang(atan2(-dz,dx)-perro.h);perro.h+=lim(e,-7*dt,7*dt);const o=(d>.9?1.8:.9)*max(.15,cos(lim(abs(e),0,1.5)));perro.v+=(o-perro.v)*min(1,dt*7);perro.x+=cos(perro.h)*perro.v*dt;perro.z-=sin(perro.h)*perro.v*dt;perro.t.nk=d<.8?.1:.7;perro.t.hp=d<.8?-.5:-.1;
        if(d<.5&&abs(e)<.5){const f=az(1.5,2.4),a=perro.h+az(-.5,.5);b.vx=cos(a)*f;b.vz=-sin(a)*f;break}}
      yield* frena();pon('juega');yield* espera(az(.5,1))}pon('pie',{ln:1,mn:.8});yield* espera(1);energia-=.15},
  *ven(){yield* ve(az(-.5,.6),.72,random()<.5?1.6:.7,{cerca:.12});yield* gira(camara());pon('sienta',{mn:1,ln:random()<.6?1:0});yield* espera(.8);for(let i=0;i<3;i++){perro.t.hr=az(-.45,.45);perro.t.hy=az(-.2,.2);yield* espera(az(.8,1.7))}
    if(random()<.5){perro.t.pata=.2;perro.t.hr=0;yield* espera(1.1);perro.t.pata=0;yield* espera(.5)}},
  *ventana(){yield* ve(.12,-1.5,.6);yield* gira(PI/2);pon('sienta',{hp:.35,nk:1.3,mn:.25});yield* mira(az(4,8))},
  *tumbado(){yield* ve(...punto(-.6,.5),.5);yield* gira(random()<.5?az(-1,-.2):az(-2.9,-2.1));perro.rapidez=4;pon('tumba');yield* mira(az(4,8));pon('descansa');yield* espera(az(3,7));perro.rapidez=6;pon('pie');yield* espera(.6);perro.rapidez=9;energia+=.15},
  *sacudida(){yield* sacude();pon('pie');yield* mira(1.2)},
  *siesta(){yield* aCama();perro.rapidez=3;pon('tumba');yield* espera(2);pon('descansa');yield* espera(2.5);pon('duerme');yield* espera(az(18,40));energia=1;yield* despierta()},
  // con orden
  *comer(){const p=perro;H.pienso.visible=true;H.pienso.scale.set(1,.38,1);if(enCama()&&p.t.oj<.6)yield* despierta();const malo=estado==='malo';
    yield* ve(CUENCO.x-.62,CUENCO.z+.06,malo?.4:1.8,{cerca:.07,pose:malo?'triste':'pie'});yield* gira(0,6);pon('come',malo?{mn:.1,or:.7}:{});yield* espera(.35);
    let t=0;while(t<5){t+=yield;p.t.nk=-.7-.09*sin(T*13);p.t.hp=-1-.1*sin(T*13+1);H.pienso.scale.set(1,.38*(1-t/5)+.02,1)}H.pienso.visible=false;
    pon('pie',{ln:1,mn:.9});yield* espera(1);if(!malo)yield* ACC.ven()},
  *toca(){if(enCama()&&perro.t.oj<.6){pon('tumba',{hy:-.6});yield* espera(1);perro.rapidez=9}pon('pie',{mn:1});yield* ve(az(-.2,.3),.78,2,{cerca:.12});yield* gira(camara(),7);pon('pie',{ln:1,mn:1,nk:1.2,hp:.2});yield* salta(3);pon('sienta',{ln:1,mn:1});yield* espera(2.2)},
  *malo(){yield* aCama(.35,'triste');perro.rapidez=3;pon('descansa',{or:.9,oj:.45,hy:-.35});yield* espera(az(8,16),()=>{perro.t.oj=sin(T*.6)>0?.45:.15});
    if(random()<.3){pon('tumba',{or:.9,oj:.5,nk:.5});yield* espera(3)}
    if(random()<.25){perro.rapidez=5;pon('triste');yield* espera(.8);yield* ve(...punto(-.8,.2),.28,{pose:'triste'});pon('triste');yield* espera(2.5)}},
  *noche(){yield* ve(CAMA.x+.95,CAMA.z+.55,.45);yield* gira(camara());pon('sienta',{mn:.1,oj:.55,or:.15});yield* espera(az(2,4));perro.t.hp=.5;perro.t.oj=0;perro.t.ln=1;yield* espera(1.4);perro.t.hp=-.15;perro.t.ln=0;perro.t.oj=.5;yield* espera(az(2,5))},
  *dormir(){if(perro.t.oj>0||!enCama()){yield* aCama(.5);perro.rapidez=2.5;pon('descansa');yield* espera(1.8)}pon('duerme');while(true){yield* espera(az(9,16));perro.t.hy=az(-1.1,-.8);if(random()<.4){perro.t.pata=.05;yield* espera(.25);perro.t.pata=0}}}};
const cat=[['paseo',3],['olfatea',2.2],['carreras',1.6],['pelota',2.4],['ven',2.6],['ventana',1.3],['tumbado',1.5],['sacudida',.7]];
function siguiente(){
  if(cola.length)return cola.shift();
  if(estado==='dormido')return 'dormir';if(estado==='malo')return 'malo';
  const h=HORA();if((h>=21||h<6)&&random()<.55)return 'noche';
  if(energia<.35||random()<.03)return 'siesta';
  const l=cat.filter(c=>!ultimas.includes(c[0]));let s=l.reduce((a,c)=>a+c[1],0)*random();const r=(l.find(c=>(s-=c[1])<0)||l[0])[0];ultimas=[r,...ultimas].slice(0,2);return r}
function vida(dt){
  if(!plan){perro.rapidez=9;perro.tiembla=0;perro.alza=0;const n=siguiente();CASA.haciendo=n;plan=ACC[n]();plan.next()}
  if(plan.next(dt).done)plan=null;
  energia-=dt*.0025;
  const b=H.pelota;b.x+=b.vx*dt;b.z+=b.vz*dt;const r=exp(-dt*.9);b.vx*=r;b.vz*=r;const lx=min(1.75,borde(b.z)+.25);
  if(abs(b.x)>lx){b.x=lim(b.x,-lx,lx);b.vx*=-.7}if(b.z<Z0+.15||b.z>.95){b.z=lim(b.z,Z0+.15,.95);b.vz*=-.7}
  for(const [ox,oz,q] of[[CAMA.x,CAMA.z,.76],[CUENCO.x,CUENCO.z,.29],[1.86,-1.66,.3],[.98,-1.74,.26]]){const ex=b.x-ox,ez=b.z-oz,e=hypot(ex,ez);if(e<q&&e>.001){b.x=ox+ex/e*q;b.z=oz+ez/e*q;const n=(b.vx*ex+b.vz*ez)/e;if(n<0){b.vx-=1.6*n*ex/e;b.vz-=1.6*n*ez/e}}}
  b.m.position.set(b.x,.085,b.z);b.m.rotation.z-=b.vx*dt/.085;b.m.rotation.x+=b.vz*dt/.085;
  // al pisar la cama sube un poco
  const e=hypot(perro.x-CAMA.x,perro.z-CAMA.z);perro.g.userData.y=lim((.74-e)/.15,0,1)*.115;
  perro.ritmo=perro.p.oj<.3?1.7:perro.gal>.4||perro.p.ln>.5?9:2.6;perro.hondo=perro.p.oj<.3?1.15:.55}
function ambiente(){
  const h=HORA(),d=lim(min(h-6.5,20-h)/1.5,0,1),o=estado==='dormido',n=1-d;
  cie.intensity=(o?1.5:2.3)*(1-n*.3);cie.color.set(0xffffff).lerp(new Color(0x9db4ff),n*(o?.75:.35));luz.intensity=(o?1.2:2)*(1-n*.65);luz.color.set(0xfff4e4).lerp(new Color(0xa9b8ff),n*.7);
  lampara.intensity=n>.25?(o?1.6:3):0;H.lam.material.color.set(n>.25?(o?0xe0b066:0xfff0c8):0xf6dfa8)}
function paso(dt){T+=dt;vida(dt);perro.dibuja(dt,T);perro.g.position.y+=perro.g.userData.y;
  H.hojas.forEach((o,i)=>o.rotation.x=sin(T*.8+i)*.025);
  const z=perro.p.oj<.1&&perro.t===perro.t&&estaDormido();zetas.forEach((s,i)=>{const t=(T*.28+i/3)%1;s.visible=z;s.position.set(perro.x+.3+t*.28+sin(t*6+i)*.05,.55+t*.75,perro.z+.2);const e=.13+t*.14;s.scale.set(e,e,1);s.material.opacity=sin(t*PI)*.95});
  if((paso.n=(paso.n||0)+1)%60===1)ambiente();if(!CASA._.mudo)R.render(sc,cam)}
let ult=0,visible=true,raf=0;
function bucle(t){raf=requestAnimationFrame(bucle);if(t-ult<31)return;const dt=min(.05,(t-ult)/1000);ult=t;paso(dt)}
function mueve(){const s=listo&&visible&&!document.hidden&&!CASA.manual;if(s&&!raf){ult=performance.now()-33;raf=requestAnimationFrame(bucle)}else if(!s&&raf){cancelAnimationFrame(raf);raf=0}}
const interrumpe=n=>{cola=[n];plan=null;if(perro)perro.v=0};
const CASA=window.CASA={
  monta(cv,op={}){
    R=new WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'});const w=cv.clientWidth||156,h=cv.clientHeight||84;
    R.setPixelRatio(op.px||min(3,devicePixelRatio||1));R.setSize(w,h,false);R.shadowMap.enabled=true;R.shadowMap.type=PCFSoftShadowMap;
    sc=new Scene();cam=new PerspectiveCamera(23.5,w/h,.1,30);cam.position.set(0,1.85,5.35);cam.lookAt(0,.68,-.6);
    cie=new HemisphereLight(0xffffff,0xd5dbe6,2.3);sc.add(cie);luz=new DirectionalLight(0xfff0da,2);luz.position.set(1.6,4.2,3.2);luz.castShadow=true;luz.shadow.mapSize.set(1024,1024);Object.assign(luz.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:10});luz.shadow.bias=-.002;luz.shadow.normalBias=.02;luz.shadow.radius=3;sc.add(luz);
    lampara=new PointLight(0xffc070,0,6,1.6);lampara.position.set(.98,.5,-1.45);sc.add(lampara);
    H=cubo(sc);H.pienso.visible=false;perro=new Perro();sc.add(perro.g);
    const tz=lienzo(64,64,g=>{g.font='bold 58px sans-serif';g.textAlign='center';g.lineWidth=8;g.strokeStyle='#23305e';g.strokeText('z',32,46);g.fillStyle='#fff';g.fillText('z',32,46)});
    zetas=[0,1,2].map(()=>{const s=new Sprite(new SpriteMaterial({map:tz,transparent:true,depthWrite:false}));s.visible=false;sc.add(s);return s});
    // al abrir te lo encuentras ya en lo suyo
    const p=perro;if(estado!=='bien'||random()<.35){p.x=CAMA.x;p.z=CAMA.z;p.h=RUMBO;p.p={...POSE.duerme};p.t={...POSE.duerme};if(estado==='bien')plan=(function*(){yield* espera(az(1.5,4));yield* despierta()})(),plan.next()}else{[p.x,p.z]=punto();p.h=az(-PI,PI)}
    listo=true;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();listo=false;mueve()});cv.addEventListener('webglcontextrestored',()=>{listo=true;mueve()});
    document.addEventListener('visibilitychange',mueve);if(window.IntersectionObserver)new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;mueve()}).observe(cv);
    ambiente();paso(.001);mueve()},
  estado(e){if(e===estado)return;const a=estado;estado=e;if(!listo)return;if(CASA.haciendo!=='comer'||e==='dormido'){interrumpe(e==='dormido'?'dormir':e==='malo'?'malo':'paseo');cola=e==='dormido'?['dormir']:[]}
    if(a==='dormido')plan=(function*(){yield* despierta()})(),plan.next();ambiente()},
  come(){if(listo)interrumpe('comer')},toca(){if(listo&&estado==='bien'&&CASA.haciendo!=='comer'&&CASA.haciendo!=='toca')interrumpe('toca')},
  // solo para pruebas y vídeos
  _:{paso,haz:n=>interrumpe(n),hora:h=>{hora=h;if(listo)ambiente()},get perro(){return perro},cam:()=>cam}};
