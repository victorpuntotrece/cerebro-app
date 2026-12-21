/* Cálculo mental: sumas y restas de una cifra.
   Mide el tiempo de CADA cuenta (S.calc.hechos) y repite más las que fallas o te cuestan más que tu ritmo normal.
   Sumas: a + b con a,b de 2 a 9. Restas: (a+b) − a, es decir, la suma al revés. */
(()=>{
const A=window.A,$=A.$,esc=A.esc;
const NIV=[{id:'s1',n:'Sumas de una cifra',ej:'7 + 8'},{id:'r1',n:'Restas de una cifra',ej:'15 − 7'}];
const LARGO=20,N=[2,3,4,5,6,7,8,9];
const C=()=>{const S=A.S;S.calc=S.calc||{};S.calc.rondas=S.calc.rondas||[];S.calc.hechos=S.calc.hechos||{};return S.calc};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
// clave de cada cuenta: las sumas son la misma en los dos órdenes (7+8 = 8+7); las restas, por sustraendo y resultado
const clave=q=>q.op==='+'?'s:'+Math.min(q.a,q.b)+'+'+Math.max(q.a,q.b):'r:'+q.a+'-'+q.b;
const txtQ=q=>q.a+' '+q.op+' '+q.b;
const txtK=k=>{const [t,x]=k.split(':');return t==='s'?x.replace('+',' + '):x.replace('-',' − ')};
let R=null;

function todas(id){const L=[];for(const a of N)for(const b of N){if(id==='s1'){if(a<=b)L.push({a,op:'+',b,res:a+b})}else L.push({a:a+b,op:'−',b:a,res:b})}return L}
const mediana=xs=>{if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b);return s[Math.floor(s.length/2)]};
function ritmo(id){const H=C().hechos,p=id==='s1'?'s:':'r:';return mediana(Object.entries(H).filter(([k,h])=>k.startsWith(p)&&h.n).map(([,h])=>h.ms))}
// peso de cada cuenta: las que nunca has hecho, las lentas respecto a tu ritmo y las falladas salen más
function peso(id,q,med){
  const h=C().hechos[clave(q)];if(!h||!h.n)return 3;
  let w=1;if(med)w+=Math.max(0,h.ms/med-1)*3;w+=(h.fallos||0)*1.5;if(h.n<3)w+=1;return w;
}
function elegir(id,prev){
  const L=todas(id).filter(q=>!prev||clave(q)!==clave(prev)),med=ritmo(id),ws=L.map(q=>peso(id,q,med));
  let r=Math.random()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<L.length;i++){r-=ws[i];if(r<=0)return orden(L[i])}return orden(L[0]);
}
const orden=q=>q.op==='+'&&Math.random()<.5?{...q,a:q.b,b:q.a}:q;

function registrar(q,ms,ok){
  const H=C().hechos,k=clave(q),h=H[k]=H[k]||{n:0,ms:0,fallos:0};
  const t=ok?Math.min(ms,15000):Math.max(ms,6000);
  h.ms=h.n?Math.round(h.ms*.6+t*.4):t;h.n++;h.ult=A.hoy();
  if(ok){if(h.fallos)h.fallos=Math.max(0,h.fallos-1)}else h.fallos=(h.fallos||0)+2;
}
function empezar(id){R={id,i:0,ok:0,t0:Date.now(),tq:Date.now(),res:[],q:elegir(id),entrada:'',estado:''};pinta()}
function tecla(k){
  if(!R||R.estado)return;
  if(k==='⌫'){R.entrada=R.entrada.slice(0,-1);return pinta()}
  R.entrada+=k;const sol=String(R.q.res),ms=Date.now()-R.tq;
  if(R.entrada===sol){R.ok++;R.res.push({q:R.q,ms,ok:true});registrar(R.q,ms,true);R.estado='ok';pinta();setTimeout(siguiente,160);return}
  if(R.entrada.length>=sol.length||!sol.startsWith(R.entrada)){R.res.push({q:R.q,ms,ok:false});registrar(R.q,ms,false);R.estado='mal';pinta();setTimeout(siguiente,1100);return}
  pinta();
}
function siguiente(){
  if(!R||R.fin)return;R.i++;R.entrada='';R.estado='';
  if(R.i>=LARGO)return terminar();
  R.q=elegir(R.id,R.q);R.tq=Date.now();pinta();
}
function terminar(){
  const bien=R.res.filter(x=>x.ok),media=bien.length?Math.round(bien.reduce((a,x)=>a+x.ms,0)/bien.length):0;
  const r={fecha:A.hoy(),nivel:R.id,n:LARGO,ok:R.ok,ms:media,total:Math.round((Date.now()-R.t0)/1000)};
  const prev=mejor(R.id);C().rondas.push(r);A.save();
  const med=mediana(bien.map(x=>x.ms))||1;
  const vistos=new Set(),lentas=R.res.filter(x=>!x.ok||x.ms>med*1.6).sort((a,b)=>(a.ok-b.ok)||(b.ms-a.ms)).filter(x=>{const k=clave(x.q);if(vistos.has(k))return false;vistos.add(k);return true}).slice(0,6);
  R={fin:r,prev,lentas,id:r.nivel};pinta();
}
const mejor=id=>C().rondas.filter(r=>r.nivel===id&&r.ok>=r.n*.9).reduce((m,r)=>!m||r.ms<m.ms?r:m,null);
const seg=ms=>(ms/1000).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' s';

// mapa 8×8: cada casilla es una cuenta, más oscura cuanto más tardas (gris = aún no la has hecho)
function mapa(id){
  const H=C().hechos,med=ritmo(id);
  const cel=(a,b)=>{const k=id==='s1'?'s:'+Math.min(a,b)+'+'+Math.max(a,b):'r:'+(a+b)+'-'+a;const h=H[k];
    if(!h||!h.n)return `<i class="cm0" title="${txtK(k)}"></i>`;
    const x=med?h.ms/med:1,c=h.fallos>=2||x>=2?'cm3':x>=1.4?'cm2':'cm1';return `<i class="${c}" data-cmk="${k}"></i>`};
  const cab=id==='s1'?'+':'−';
  return `<div class="cmap"><b>${cab}</b>${N.map(n=>`<b>${n}</b>`).join('')}${N.map(a=>`<b>${id==='s1'?a:'−'+a}</b>`+N.map(b=>cel(a,b)).join('')).join('')}</div>
  <div class="cmleg"><span><i class="cm1"></i>la sabes</span><span><i class="cm2"></i>piensas</span><span><i class="cm3"></i>te cuesta</span><span><i class="cm0"></i>sin datos</span></div>
  ${id==='r1'?'<p class="hint" style="margin-top:4px">Fila: lo que restas. Columna: el resultado. 15 − 7 está en la fila −7, columna 8.</p>':''}`;
}
let mapaSel='s1',detalle='';
function vInicio(){
  const rs=C().rondas,lun=A.addD(A.hoy(),-((A.parse(A.hoy()).getDay()+6)%7)),sem=rs.filter(r=>r.fecha>=lun).length;
  const H=C().hechos,pref=mapaSel==='s1'?'s:':'r:',med=ritmo(mapaSel);
  const cuestan=Object.entries(H).filter(([k,h])=>k.startsWith(pref)&&h.n&&(h.fallos>=2||(med&&h.ms>med*1.4))).sort((a,b)=>b[1].ms-a[1].ms).slice(0,6);
  return `<div class="card hero" style="text-align:center"><div class="k">Esta semana</div><p style="font-size:40px;font-weight:700;margin:2px 0">${sem}</p><div class="hint">${sem===1?'ronda':'rondas'} de ${LARGO} cuentas</div></div>
  <div class="list">${NIV.map(n=>{const m=mejor(n.id),r=ritmo(n.id);return `<div class="li" data-calc="${n.id}" style="cursor:pointer"><div class="tx">${n.n}<small>${esc(n.ej)}${r?' · tu ritmo '+seg(r):''}${m?' · récord '+seg(m.ms):''}</small></div><span class="hint">Jugar ›</span></div>`}).join('')}</div>
  <div class="card"><div class="k">Cuánto tardas en cada una</div><div class="chips" style="margin-top:8px">${NIV.map(n=>`<button class="chip${mapaSel===n.id?' on':''}" data-cmsel="${n.id}">${n.id==='s1'?'Sumas':'Restas'}</button>`).join('')}</div>
  ${mapa(mapaSel)}<p class="hint" id="cmDet" style="min-height:18px;margin-top:6px">${detalle||'Toca una casilla para ver tu tiempo.'}</p>
  ${cuestan.length?`<div class="k" style="margin-top:10px">Las que más te cuestan</div><p style="font-size:17px;margin:4px 0 0">${cuestan.map(([k,h])=>`${esc(txtK(k))} <span class="hint">${seg(h.ms)}</span>`).join(' · ')}</p><p class="hint">Te salen más a menudo hasta que bajen a tu ritmo.</p>`:''}</div>`;
}
function vJuego(){
  const q=R.q,col=R.estado==='ok'?'#30d158':R.estado==='mal'?'#ff3b30':'var(--ink)';
  return `<div class="row" style="justify-content:space-between;align-items:center"><span class="hint">${R.i+1} de ${LARGO}</span><button class="hint" data-calcx="1" style="min-height:32px">Salir</button></div>
  <div class="calcBar"><i style="width:${R.i/LARGO*100}%"></i></div>
  <div style="text-align:center;margin:26px 0 8px"><div style="font-size:56px;font-weight:600;letter-spacing:-.02em">${txtQ(q)}</div>
  <div style="font-size:56px;font-weight:700;min-height:68px;color:${col}">${R.estado==='mal'?q.res:(R.entrada||'&nbsp;')}</div></div>
  <div class="calcPad">${['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?`<button data-calck="${k}">${k}</button>`:'<span></span>').join('')}</div>`;
}
function vFin(){
  const f=R.fin,p=R.prev,mejora=p&&f.ok>=f.n*.9&&f.ms<p.ms;
  return `<div class="card hero" style="text-align:center"><div class="k">${NIV.find(n=>n.id===f.nivel).n}</div>
  <p style="font-size:44px;font-weight:700;margin:4px 0">${seg(f.ms)}</p><div class="hint">de media por cuenta · ${f.ok} de ${f.n} bien · ${f.total} s en total</div>
  ${mejora?`<p style="margin-top:8px;color:#1e7b34;font-weight:600">Récord: ${seg(p.ms-f.ms)} más rápido que tu mejor ronda</p>`:p?`<p class="hint" style="margin-top:8px">Tu récord: ${seg(p.ms)}</p>`:''}</div>
  ${R.lentas.length?`<div class="card"><div class="k">Las que te han hecho pensar</div><div class="list" style="margin-top:6px">${R.lentas.map(x=>`<div class="li"><div class="tx">${esc(txtQ(x.q))} = ${x.q.res}</div><b style="color:${x.ok?'inherit':'#ff3b30'}">${x.ok?seg(x.ms):'fallo'}</b></div>`).join('')}</div><p class="hint">Te saldrán más en las próximas rondas.</p></div>`:''}
  <div class="act"><button class="p" data-calc="${f.nivel}">Otra ronda</button><button data-calcx="1">Volver</button></div>`;
}
function pinta(){const el=$('pCalc');if(!el)return;el.innerHTML=!R?vInicio():R.fin?vFin():vJuego()}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-calc],[data-calck],[data-calcx],[data-cmsel],[data-cmk]');if(!b||!b.closest('#pCalc'))return;const d=b.dataset;
  if(d.calc)return empezar(d.calc);
  if(d.calck)return tecla(d.calck);
  if(d.cmsel){mapaSel=d.cmsel;detalle='';return pinta()}
  if(d.cmk){const h=C().hechos[d.cmk];detalle=`${txtK(d.cmk)}: ${seg(h.ms)} de media · ${h.n} ${h.n===1?'vez':'veces'}${h.fallos?' · la has fallado hace poco':''}`;return pinta()}
  if(d.calcx){R=null;pinta()}
});
window.CALC={pinta};
})();
