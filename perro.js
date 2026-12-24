/* 13, el cachorro de la portada (tamagotchi). Sus avisos: bloque «13» de scripts/avisos.mjs en cerebro-datos.
   Para quitarlo: este archivo, la carpeta perro/, el bloque #heroT de index.html, la lista de sw.js y ese bloque de avisos.
   S.perro = {nac, com, dia, n, noche, hora, tarde, ok}
   - Entrar en la app es darle de comer (una comida por hora como mucho).
   - De 21:00 a 5:00 hay que acostarlo. Si no, o si es pasada la medianoche, al día siguiente está malo.
   - Malo se cura con 3 comidas ese día. Dormido no come: de noche no premia que cojas el móvil. */
{
const {$,save,hoy,addD}=A,HORA=36e5;
const P=()=>A.S.perro||(A.S.perro={nac:hoy()});
const h=()=>new Date().getHours();
const nocheDe=()=>h()<7?addD(hoy(),-1):hoy();          // la noche a la que pertenece este momento
const esNoche=()=>h()>=21||h()<5;
const dormido=()=>(h()>=21||h()<7)&&P().noche===nocheDe();
const malo=()=>{const p=P(),ayer=addD(nocheDe(),-1);if(p.nac>ayer)return false;
  const bien=(p.noche===ayer||p.noche===nocheDe())&&!(p.tarde===ayer);return !bien&&(p.ok!==nocheDe())};
const comidas=()=>P().dia===hoy()?P().n||0:0;
let pose='',extra=null,tm=0,tt=0;
// Con «reducir movimiento» activado en el iPhone se queda en foto fija
const quieto=matchMedia('(prefers-reduced-motion:reduce)'),foto=x=>`perro/${x}${quieto.matches?'':'-a'}.webp`;
['bien','contento','comiendo','malo','dormido'].forEach(x=>{new Image().src=foto(x)});

function pon(x){if(x===pose)return;pose=x;const i=$('perroI');$('perro').dataset.pose=x;i.src=foto(x);i.classList.remove('sale');void i.offsetWidth;i.classList.add('sale')}
function dice(t,ms=6000){extra=t;clearTimeout(tt);tt=setTimeout(()=>{extra=null;pinta()},ms);pinta()}
function estado(){
  if(dormido())return 'Dormido. Tú también deberías.';
  if(malo()){const f=3-comidas();return `Malo. Se cura con ${f} comida${f>1?'s':''}.`}
  if(esNoche())return '';
  return comidas()?'':'Tiene hambre.';
}
function pinta(){
  if(!$('perro'))return;
  if(!tm)pon(dormido()?'dormido':malo()?'malo':'bien');
  const cama=esNoche()&&!dormido(),t=extra||estado();
  $('perroM').textContent=t;$('perroM').hidden=cama&&!t;
  $('perroZ').hidden=!cama;
}
function come(){
  if(dormido()||h()<5)return pinta();
  const p=P(),ult=p.com?Date.now()-new Date(p.com):1e12;if(ult<HORA)return pinta();
  const estaba=malo();
  p.n=comidas()+1;p.dia=hoy();p.com=new Date().toISOString();
  const curado=estaba&&p.n>=3;if(curado)p.ok=nocheDe();
  save();
  clearTimeout(tm);pon('comiendo');tm=setTimeout(()=>{pon(estaba&&!curado?'malo':'contento');tm=setTimeout(()=>{tm=0;pinta()},6000)},5000);
  dice(curado?'¡Curado! Hoy acuéstame, cabrón.':ult>6*HORA&&ult<48*HORA&&h()>=12?`${Math.floor(ult/HORA)} horas sin comer. Ya te vale.`:'Ñam. Gracias por venir.',9000);
}
function acuesta(){
  const p=P();p.noche=nocheDe();p.hora=A.nowHM();if(h()<5)p.tarde=p.noche;
  save();clearTimeout(tm);tm=0;
  dice(h()<5?'Por fin, joder. Mañana, malo.':'Buenas noches. Suelta el móvil.',8000);
}
const TOCA={dormido:['Chsss. Está dormido.','Que lo despiertas. Fuera de aquí.'],malo:['Me duele todo. ¿Tú qué tal?','Anoche no me acostaste bien, cabrón.'],bien:['¿Jugamos o vas a currar algo?','Guau. O sea: tacha una tarea.','Rasca ahí. Vale, ahora a currar.']};
let nt=0;
$('perro').addEventListener('click',()=>{
  const k=dormido()?'dormido':malo()?'malo':'bien';
  if(k==='bien'&&!tm){pon('contento');tm=setTimeout(()=>{tm=0;pinta()},3500)}
  dice(TOCA[k][nt++%TOCA[k].length],4500);
});
$('perroZ').addEventListener('click',acuesta);
const alEntrar=()=>{if(document.visibilityState==='visible')setTimeout(come,700)};
document.addEventListener('visibilitychange',alEntrar);
window.PERRO={pinta};
pinta();alEntrar();
}
