/* Cálculo mental: rondas cortas de sumas y restas con teclado propio.
   Guarda cada ronda en S.calc.rondas y las cuentas que fallas en S.calc.duras para repetirlas más. */
(()=>{
const A=window.A,$=A.$,esc=A.esc;
const NIV=[
  {id:'s1',n:'Sumas de 1 cifra',ej:'7 + 8'},
  {id:'r1',n:'Restas hasta 18',ej:'15 − 7'},
  {id:'mx',n:'Mezcla',ej:'sumas y restas'},
  {id:'s21',n:'2 cifras + 1',ej:'47 + 8'},
  {id:'s22',n:'2 cifras + 2',ej:'36 + 27'},
];
const LARGO=20;
const C=()=>{const S=A.S;S.calc=S.calc||{rondas:[],duras:{}};S.calc.duras=S.calc.duras||{};return S.calc};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let nivel=null,R=null,tmr=null;

function pregunta(id){
  // 30 % de las veces, repite una cuenta que te cuesta (si es del mismo tipo)
  const duras=Object.entries(C().duras).filter(([k,v])=>v>0&&k.startsWith(id+':'));
  if(duras.length&&Math.random()<.3){const [k]=duras[rnd(0,duras.length-1)];const [a,op,b]=k.split(':')[1].split(' ');return mk(id,+a,op,+b)}
  if(id==='mx')return pregunta(Math.random()<.5?'s1':'r1');
  if(id==='s1')return mk(id,rnd(2,9),'+',rnd(2,9));
  if(id==='r1'){const b=rnd(2,9),r=rnd(2,9);return mk(id,b+r,'−',b)}
  if(id==='s21')return mk(id,rnd(12,89),'+',rnd(3,9));
  return mk(id,rnd(12,69),'+',rnd(12,39));
}
function mk(id,a,op,b){return {id,a,op,b,res:op==='+'?a+b:a-b,clave:id+':'+a+' '+op+' '+b}}

function empezar(id){
  nivel=id;R={id,i:0,ok:0,mal:0,t0:Date.now(),tq:Date.now(),tiempos:[],fallos:[],q:pregunta(id),entrada:'',estado:''};pinta();
}
function tecla(k){
  if(!R||R.estado)return;
  if(k==='⌫'){R.entrada=R.entrada.slice(0,-1);return pinta()}
  R.entrada+=k;const sol=String(R.q.res);
  if(R.entrada===sol){acierto();return}
  if(R.entrada.length>=sol.length||!sol.startsWith(R.entrada)){fallo();return}
  pinta();
}
function acierto(){
  const C0=C(),t=Date.now()-R.tq;R.ok++;R.tiempos.push(t);
  if(C0.duras[R.q.clave]){C0.duras[R.q.clave]--;if(!C0.duras[R.q.clave])delete C0.duras[R.q.clave]}
  R.estado='ok';pinta();setTimeout(siguiente,180);
}
function fallo(){
  const C0=C();R.mal++;R.fallos.push(R.q.a+' '+R.q.op+' '+R.q.b+' = '+R.q.res);C0.duras[R.q.clave]=(C0.duras[R.q.clave]||0)+2;
  R.estado='mal';pinta();setTimeout(siguiente,1100);
}
function siguiente(){
  if(!R)return;R.i++;R.entrada='';R.estado='';
  if(R.i>=LARGO)return terminar();
  R.q=pregunta(R.id);R.tq=Date.now();pinta();
}
function terminar(){
  const t=R.tiempos,media=t.length?t.reduce((a,b)=>a+b,0)/t.length:0;
  const r={fecha:A.hoy(),nivel:R.id,n:LARGO,ok:R.ok,ms:Math.round(media),total:Math.round((Date.now()-R.t0)/1000)};
  const prev=mejor(R.id);C().rondas.push(r);A.save();
  R={fin:r,prev,fallos:R.fallos};pinta();
}
const mejor=id=>C().rondas.filter(r=>r.nivel===id&&r.ok>=r.n*.9).reduce((m,r)=>!m||r.ms<m.ms?r:m,null);
const seg=ms=>(ms/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' s';

function vInicio(){
  const rs=C().rondas,lun=A.addD(A.hoy(),-((A.parse(A.hoy()).getDay()+6)%7)),sem=rs.filter(r=>r.fecha>=lun).length;
  const duras=Object.entries(C().duras).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k])=>k.split(':')[1]);
  return `<div class="card hero" style="text-align:center"><div class="k">Esta semana</div><p style="font-size:40px;font-weight:700;margin:2px 0">${sem}</p><div class="hint">${sem===1?'ronda':'rondas'} de ${LARGO} cuentas</div></div>
  <div class="list">${NIV.map(n=>{const m=mejor(n.id);return `<div class="li" data-calc="${n.id}" style="cursor:pointer"><div class="tx">${n.n}<small>${esc(n.ej)}${m?' · récord '+seg(m.ms)+' por cuenta':''}</small></div><span class="hint">›</span></div>`}).join('')}</div>
  ${duras.length?`<div class="card"><div class="k">Las que más te cuestan</div><p style="font-size:17px;margin:6px 0 0">${duras.map(esc).join(' · ')}</p><div class="hint">Te salen más a menudo hasta que las claves.</div></div>`:''}
  <p class="hint">Rondas de ${LARGO} cuentas. Escribes y pasa solo al acertar. Cuenta la velocidad, no solo acertar.</p>`;
}
function vJuego(){
  const q=R.q,col=R.estado==='ok'?'#30d158':R.estado==='mal'?'#ff3b30':'var(--ink)';
  return `<div class="row" style="justify-content:space-between;align-items:center"><span class="hint">${R.i+1} de ${LARGO}</span><button class="hint" data-calcx="1" style="min-height:32px">Salir</button></div>
  <div class="calcBar"><i style="width:${R.i/LARGO*100}%"></i></div>
  <div style="text-align:center;margin:26px 0 8px"><div style="font-size:52px;font-weight:600;letter-spacing:-.02em">${q.a} ${q.op} ${q.b}</div>
  <div style="font-size:52px;font-weight:700;min-height:64px;color:${col}">${R.estado==='mal'?q.res:(R.entrada||'&nbsp;')}</div></div>
  <div class="calcPad">${['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?`<button data-calck="${k}">${k}</button>`:'<span></span>').join('')}</div>`;
}
function vFin(){
  const f=R.fin,p=R.prev,pct=Math.round(f.ok/f.n*100),mejora=p&&f.ok>=f.n*.9&&f.ms<p.ms;
  return `<div class="card hero" style="text-align:center"><div class="k">${NIV.find(n=>n.id===f.nivel).n}</div>
  <p style="font-size:44px;font-weight:700;margin:4px 0">${seg(f.ms)}</p><div class="hint">por cuenta · ${f.ok} de ${f.n} bien (${pct} %) · ${f.total} s en total</div>
  ${mejora?`<p style="margin-top:8px;color:#1e7b34;font-weight:600">Récord: ${seg(p.ms-f.ms)} más rápido que tu mejor ronda</p>`:p?`<p class="hint" style="margin-top:8px">Tu récord: ${seg(p.ms)}</p>`:''}</div>
  ${R.fallos.length?`<div class="card"><div class="k">Para repasar</div><p style="font-size:17px;margin:6px 0 0">${R.fallos.map(esc).join(' · ')}</p></div>`:''}
  <div class="act"><button class="p" data-calc="${f.nivel}">Otra ronda</button><button data-calcx="1">Volver</button></div>`;
}
function pinta(){
  const el=$('pCalc');if(!el)return;
  el.innerHTML=!R?vInicio():R.fin?vFin():vJuego();
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-calc],[data-calck],[data-calcx]');if(!b||!b.closest('#pCalc'))return;const d=b.dataset;
  if(d.calc)return empezar(d.calc);
  if(d.calck)return tecla(d.calck);
  if(d.calcx){R=null;pinta()}
});
window.CALC={pinta};
})();
