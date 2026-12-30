/* Recordatorios de eventos. Mismo archivo en cerebro-app (pantalla) y cerebro-datos/scripts (notificaciones): si cambias uno, copia el otro.
   e.av: pasos elegidos. Sin e.av, un evento de un solo día lleva los automáticos; uno semanal, ninguno.
   e.rec['paso:fecha'] = {ok: ISO} leído | {luego: 'AAAA-MM-DD'} pospuesto.   e.gest = ISO: ya gestionado, solo quedan los avisos de última hora. */
(()=>{
const PASOS={'30d':[30,'09:00'],'7d':[7,'09:00'],'3d':[3,'09:00'],'1d':[1,'20:00'],'0d8':[0,'08:00'],'1h':[0,null]};
const addD=(f,n)=>{const d=new Date(f+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dif=(a,b)=>Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/864e5);
const madrid=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(ms));
const mins=h=>+h.slice(0,2)*60+ +h.slice(3),hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const avisos=e=>e.av?e.av:e.f?['30d','7d','1d',e.ini?'1h':'0d8']:[];
// Cuándo se creó: e.cr o, en los antiguos, los 8 primeros caracteres del id (Date.now en base 36)
const creado=e=>{let t=e.cr?Date.parse(e.cr):/^[0-9a-z]{12,14}$/.test(e.id||'')?parseInt(e.id.slice(0,8),36):NaN;return t>1.6e12&&t<4e12?madrid(t):''};
// Pasos de un evento para el día fe, en orden: [{a, at:'AAAA-MM-DD HH:MM', k}]. Fuera los que ya habían pasado al crearlo y los que caen con el evento empezado.
function pasos(e,fe){
  const cr=creado(e),ini=e.ini||null;
  return avisos(e).filter(a=>PASOS[a]&&!(a==='1h'&&!ini)&&!(e.gest&&PASOS[a][0]>1)).map(a=>({a,k:a+':'+fe,at:addD(fe,-PASOS[a][0])+' '+(PASOS[a][1]||hm(Math.max(0,mins(ini)-120)))}))
    .filter(p=>(p.a==='1h'||p.at>cr)&&!(ini&&p.at>=fe+' '+ini)).sort((x,y)=>x.at<y.at?-1:x.at>y.at?1:0);
}
const cae=(e,f)=>(e.f?e.f===f:(e.dias||[]).includes(new Date(f+'T12:00:00Z').getUTCDay())&&(!e.desde||f>=e.desde))&&!(e.excl||[]).includes(f);
// Recordatorios vivos ahora: por evento, solo el último paso alcanzado. avisar = además toca notificación (el mismo día y, sin leer, los dos siguientes)
function pendientes(S,hoy,ahora){
  const R=[];
  for(const e0 of (S.ev||[])){if(!avisos(e0).length)continue;
    for(let n=0;n<=30;n++){const fe=addD(hoy,n);if(!cae(e0,fe))continue;
      const e=e0.mod&&e0.mod[fe]?{...e0,...e0.mod[fe]}:e0;
      if(n===0&&e.ini&&ahora>=e.ini)continue;
      if((((S.d||{})[fe]||{}).evOk||{})[e.id])continue;
      const p=pasos(e,fe).filter(x=>x.at<=hoy+' '+ahora).pop();if(!p)continue;
      const r=(e.rec||{})[p.k]||{};if(r.ok||(r.luego&&hoy<r.luego))continue;
      const desde=r.luego||p.at.slice(0,10),h=PASOS[p.a][1]||'00:00',d=dif(hoy,desde);
      R.push({e,fe,n,a:p.a,k:p.k,avisar:ahora>=h&&d<(PASOS[p.a][0]>1?3:1)});
    }}
  return R.sort((x,y)=>x.n-y.n||(x.e.ini||'')<(y.e.ini||'')?-1:1);
}
// Todos los avisos que quedan por llegar, para dejarlos programados en el propio iPhone (widget)
function futuros(S,hoy,ahora){
  const R=[],add=(e,fe)=>{if((((S.d||{})[fe]||{}).evOk||{})[e.id])return;for(const p of pasos(e,fe))if(p.at>hoy+' '+ahora&&!((e.rec||{})[p.k]||{}).ok)R.push({e,fe,n:dif(fe,p.at.slice(0,10)),k:p.k,at:p.at})};
  for(const e of (S.ev||[])){if(!avisos(e).length)continue;
    if(e.f){if(e.f>=hoy&&cae(e,e.f))add(e,e.f)}
    else for(let n=0;n<=37;n++){const fe=addD(hoy,n);if(cae(e,fe))add(e.mod&&e.mod[fe]?{...e,...e.mod[fe]}:e,fe)}}
  return R.sort((a,b)=>a.at<b.at?-1:1);
}
// Próximo aviso de un evento de un solo día
const proximo=(e,hoy,ahora)=>e.f?pasos(e,e.f).find(p=>p.at>hoy+' '+ahora)||null:null;
function falta(p,ahora){
  if(p.n>1)return p.n===7?'Falta una semana':p.n===30?'Falta un mes':`Faltan ${p.n} días`;
  if(p.n===1)return 'Es mañana';
  if(!p.e.ini)return 'Es hoy';
  const m=mins(p.e.ini)-mins(ahora),H=Math.floor(m/60);
  return m<60?(m===1?'Falta 1 min':`Faltan ${m} min`):(H===1?'Falta 1 h':`Faltan ${H} h`)+(m%60?` ${m%60} min`:'');
}
globalThis.RECUERDA={pasos,avisos,pendientes,futuros,proximo,falta,addD};
})();
