/* Dinero: deudas y mes (sueldo, fijos, variables).
   Si S.cfg.dinCifrado, los datos viven cifrados en S.cripto (AES-GCM, clave derivada de tu frase con PBKDF2)
   y solo se descifran en memoria. Sin frase no se pueden leer. */
(()=>{
const A=window.A,$=A.$,esc=A.esc;
let M=null,clave=null,sal=null,vista='mes',huSel=null,fHucha=null,mes=A.hoy().slice(0,7),form=null,dirSel='medeben',catSel='Comida',err='';
const CATS=['Comida','Casa','Transporte','Ocio','Salud','Otros'];
const vacio=()=>({deudas:[],sueldos:{},fijos:[],gastos:[],huchas:[],pagados:{},presu:{}});
const norm=()=>{M.huchas=M.huchas||[];M.pagados=M.pagados||{};M.presu=M.presu||{}};
const eur=n=>(Math.round((+n||0)*100)/100).toLocaleString('es-ES',{minimumFractionDigits:0,maximumFractionDigits:2})+' €';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// Cifrado desactivado de momento (decisión de Víctor, 21/12): datos en claro en el repo privado para que Claude pueda rellenarlos.
const cif=()=>false;
const pendienteDescifrar=()=>!!A.S.cripto&&!A.S.din;
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derivar(frase,salt){const k=await crypto.subtle.importKey('raw',enc.encode(frase),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function cifrar(){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},clave,enc.encode(JSON.stringify(M)));A.S.cripto={v:1,salt:b64(sal),iv:b64(iv),data:b64(ct),en:new Date().toISOString()}}
async function guardar(){if(cif()){if(!clave)return;await cifrar()}else A.S.din=M;A.save()}
function cargarPlano(){if(!cif()){M=A.S.din||vacio()}if(M)norm();return !!M}
async function desbloquear(frase){
  const c=A.S.cripto;
  if(!c){sal=crypto.getRandomValues(new Uint8Array(16));clave=await derivar(frase,sal);M=vacio();await cifrar();A.save();return true}
  sal=unb64(c.salt);const k=await derivar(frase,sal);
  try{const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(c.iv)},k,unb64(c.data));M=JSON.parse(dec.decode(pt));clave=k;if(!cif()){A.S.din=M;delete A.S.cripto;A.save()}return true}catch(x){return false}
}
// cuando llegan datos nuevos de GitHub, vuelve a descifrar con la clave que ya tenemos
async function recargar(){if(cif()&&clave&&A.S.cripto){try{const c=A.S.cripto;const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(c.iv)},clave,unb64(c.data));M=JSON.parse(dec.decode(pt))}catch(x){}}}

/* ---------- cálculos ---------- */
const sueldoDe=m=>{if(M.sueldos[m]!=null)return M.sueldos[m];const ks=Object.keys(M.sueldos).filter(k=>k<m).sort();return ks.length?M.sueldos[ks[ks.length-1]]:null};
const fijosDe=m=>M.fijos.filter(f=>(!f.desde||f.desde<=m)&&(!f.hasta||f.hasta>=m));
const gastosDe=m=>M.gastos.filter(g=>g.fecha.slice(0,7)===m).sort((a,b)=>b.fecha.localeCompare(a.fecha));
const pagado=(m,id)=>!!(M.pagados[m]&&M.pagados[m][id]);
const saldoH=h=>{let t=+h.saldo0||0;(h.movs||[]).forEach(x=>t+= +x.cant);M.fijos.filter(f=>f.hucha===h.id).forEach(f=>Object.keys(M.pagados).forEach(m=>{if(M.pagados[m][f.id])t+= +f.cant}));return t};
const mesTxt=m=>{const [y,mm]=m.split('-');return ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][+mm-1]+' '+y};
const mover=(m,n)=>{const [y,mm]=m.split('-').map(Number);const d=new Date(y,mm-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};

/* ---------- vistas ---------- */
function vBloqueo(){
  const nuevo=!A.S.cripto;if(!cif())return `<div class="card"><div class="k">🔓 Quitar el cifrado</div><p style="font-size:16px">Escribe tu frase una última vez. Lo descifro y a partir de ahora Dinero se guarda sin cifrar, en tu repo privado.</p><input type="password" id="dF" autocomplete="off" placeholder="Frase secreta" style="width:100%;border-radius:14px;background:var(--soft);margin-top:8px">${err?`<p class="hint" style="color:#ff3b30">${esc(err)}</p>`:''}<button class="save" data-din="abrir" style="margin-top:10px">Descifrar</button></div>`;
  return `<div class="card"><div class="k">🔒 Cifrado</div><p style="font-size:16px">${nuevo?'Elige una frase secreta. Con ella se cifra todo lo de Dinero en este iPhone antes de subirlo. <b>Si la pierdes, nadie puede recuperar estos datos</b>, ni yo. Apúntala en papel o en un gestor de contraseñas.':'Escribe tu frase para abrir Dinero. Se queda abierto hasta que cierres la app.'}</p>
  <input type="password" id="dF" autocomplete="off" placeholder="Frase secreta" style="width:100%;border-radius:14px;background:var(--soft);margin-top:8px">${nuevo?'<input type="password" id="dF2" autocomplete="off" placeholder="Repítela" style="width:100%;border-radius:14px;background:var(--soft);margin-top:8px">':''}
  ${err?`<p class="hint" style="color:#ff3b30">${esc(err)}</p>`:''}<button class="save" data-din="abrir" style="margin-top:10px">${nuevo?'Crear y abrir':'Abrir'}</button></div>`}
function vMes(){
  const s=sueldoDe(mes),fs=fijosDe(mes),gs=gastosDe(mes),tf=fs.reduce((a,f)=>a+ +f.cant,0),tv=gs.reduce((a,g)=>a+ +g.cant,0),queda=(s||0)-tf-tv;
  const fRow=f=>{const h=f.hucha&&M.huchas.find(x=>x.id===f.hucha);return `<div class="li"><button class="ck${pagado(mes,f.id)?' done':''}" data-dinpg="${f.id}" aria-label="${pagado(mes,f.id)?'Hecho':'Pendiente'}"></button><div class="tx">${esc(f.nombre)}<small>${h?'🐷 a '+esc(h.nombre):'cada mes'}</small></div><b>${eur(f.cant)}</b><button class="rep" data-dinfx="${f.id}" aria-label="Quitar">✕</button></div>`},pend=fs.filter(f=>!pagado(mes,f.id)),pag=fs.filter(f=>pagado(mes,f.id)),tPend=pend.reduce((a,f)=>a+ +f.cant,0),cuenta=(s||0)-(tf-tPend)-tv;
  const pct=x=>s?Math.max(0,Math.min(100,x/s*100)):0;
  let h=`<div class="daynav"><button data-din="mesP" aria-label="Mes anterior">‹</button><h2 style="margin:0">${mesTxt(mes)}</h2><button data-din="mesN" aria-label="Mes siguiente">›</button></div>
  <div class="card hero" style="text-align:center"><div class="k">Te queda este mes</div><p style="font-size:40px;font-weight:700;letter-spacing:-.02em;color:${queda<0?'#ff3b30':'inherit'}">${s==null?'—':eur(queda)}</p>
   ${s?`<div class="dinBar"><i style="width:${pct(tf)}%;background:var(--ink);opacity:.75"></i><i style="width:${pct(tv)}%;background:var(--blue)"></i></div><div class="dax"><span>Fijos ${eur(tf)}</span><span>Variables ${eur(tv)}</span></div><div class="hint" style="margin-top:10px;font-size:14px">En la cuenta ahora: <b>${eur(cuenta)}</b>${tPend?' · faltan '+eur(tPend)+' de fijos':''}</div>`:'<p class="hint">Apunta tu sueldo para empezar.</p>'}</div>
  <h2>Sueldo</h2><div class="list"><div class="cfg"><span>${mesTxt(mes)}</span><input type="number" inputmode="decimal" id="dS" value="${s??''}" placeholder="0" style="max-width:130px;padding:8px 12px;text-align:right"></div></div>
  <h2>Fijos del mes <span class="hint">${pend.length?'faltan '+eur(tPend):'todo pagado ✓'}</span></h2><div class="list">${pend.map(fRow).join('')}${pag.length?`<details class="li" style="display:block"><summary class="hint" style="padding:4px 0">Pagados este mes (${pag.length}) · ${eur(tf-tPend)}</summary><div style="opacity:.6">${pag.map(fRow).join('')}</div></details>`:''}
   <div class="add"><input type="text" id="dFn" placeholder="Alquiler, gasolina…"><input type="number" inputmode="decimal" id="dFc" placeholder="€" style="max-width:80px"><button data-din="fijo">+</button></div>
   ${M.huchas.length?`<div class="chips" style="padding:0 14px 10px"><span class="hint" style="align-self:center">Va a hucha:</span><button class="chip${!fHucha?' on':''}" data-dinfh="">No</button>${M.huchas.map(h=>`<button class="chip${fHucha===h.id?' on':''}" data-dinfh="${h.id}">${esc(h.nombre)}</button>`).join('')}</div>`:''}</div>
  <h2>Gastos del mes <span class="hint">${eur(tv)}</span></h2>
  <div class="card"><div class="row"><input type="number" inputmode="decimal" id="dGc" placeholder="Cuánto (€)" style="flex:1;border-radius:14px;background:var(--soft)"><input type="text" id="dGn" placeholder="En qué (opcional)" style="flex:1.4;border-radius:14px;background:var(--soft)"></div>
   <div class="chips" style="margin-top:8px">${CATS.map(c=>`<button class="chip${catSel===c?' on':''}" data-dincat="${c}">${c}</button>`).join('')}</div><button class="save" data-din="gasto" style="margin-top:8px">Apuntar gasto</button></div>`;
  const pc={};gs.forEach(g=>pc[g.cat]=(pc[g.cat]||0)+ +g.cant);
  const cats=CATS.filter(c=>pc[c]||M.presu[c]);
  if(cats.length)h+=`<div class="card dch">${cats.map(c=>{const v=pc[c]||0,p=M.presu[c];const pasa=p&&v>p;return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between;font-size:14px"><span>${esc(c)}</span><b style="color:${pasa?'#ff3b30':'inherit'}">${eur(v)}${p?' de '+eur(p):''}</b></div>${p?`<div class="dinBar" style="margin-top:4px;height:8px"><i style="width:${Math.min(100,v/p*100)}%;background:${pasa?'#ff3b30':'var(--blue)'}"></i></div>`:''}${p&&!pasa?`<small class="hint">Te quedan ${eur(p-v)}</small>`:''}</div>`}).join('')}</div>`;
  h+=`<details><summary class="hint">Presupuesto por categoría</summary><div class="list">${CATS.map(c=>`<div class="cfg"><span>${c}</span><input type="number" inputmode="decimal" data-dinpr="${c}" value="${M.presu[c]??''}" placeholder="sin límite" style="max-width:120px;padding:8px 12px;text-align:right"></div>`).join('')}</div></details>`;
  if(gs.length){
    h+=`<div class="list">${gs.map(g=>`<div class="li"><div class="tx">${esc(g.nota||g.cat)}<small>${esc(A.largo(g.fecha))} · ${esc(g.cat)}</small></div><b>${eur(g.cant)}</b><button class="rep" data-dingx="${g.id}" aria-label="Borrar">✕</button></div>`).join('')}</div>`}
  return h}
function vHuchas(){
  const tot=M.huchas.reduce((a,h)=>a+saldoH(h),0);
  return `<div class="card hero" style="text-align:center"><div class="k">Ahorrado en huchas</div><p style="font-size:40px;font-weight:700;letter-spacing:-.02em">${eur(tot)}</p></div>
  ${M.huchas.map(h=>{const fj=M.fijos.filter(f=>f.hucha===h.id&&!f.hasta).reduce((a,f)=>a+ +f.cant,0),ab=huSel===h.id;return `<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><p style="margin:0">🐷 ${esc(h.nombre)}</p><b style="font-size:22px">${eur(saldoH(h))}</b></div><div class="k">${fj?eur(fj)+' fijos al mes':'Aportas cuando quieres'}</div>
   ${ab?`<div class="row" style="margin-top:8px"><input type="number" inputmode="decimal" id="dHc" placeholder="€" style="flex:1;border-radius:14px;background:var(--soft)"></div><div class="act"><button class="p" data-dinh="mas">+ Meter</button><button data-dinh="menos">− Sacar</button><button data-dinh="cerrar">Cancelar</button></div>${(h.movs||[]).length?`<div class="hint" style="margin-top:6px">${h.movs.slice(-4).reverse().map(x=>`${esc(A.largo(x.fecha))}: ${x.cant>0?'+':''}${eur(x.cant)}`).join(' · ')}</div>`:''}`:`<div class="act"><button data-dinho="${h.id}">Meter o sacar</button></div>`}</div>`}).join('')}
  <div class="card"><div class="k">Nueva hucha</div><div class="row" style="margin-top:6px"><input type="text" id="dHn" placeholder="Nombre" style="flex:1.3;border-radius:14px;background:var(--soft)"><input type="number" inputmode="decimal" id="dHs" placeholder="Saldo hoy €" style="flex:1;border-radius:14px;background:var(--soft)"></div><button class="save" data-din="hucha" style="margin-top:8px">Crear hucha</button></div>
  <p class="hint">Para que una aportación fija (150 € a Vacaciones) se sume sola, créala en Mes › Fijos y elige su hucha. Al marcarla como hecha, entra en la hucha.</p>`}
function vDeudas(){
  const ab=M.deudas.filter(d=>!d.saldada),me=ab.filter(d=>d.dir==='medeben').reduce((a,d)=>a+ +d.cant,0),yo=ab.filter(d=>d.dir==='debo').reduce((a,d)=>a+ +d.cant,0);
  const row=d=>`<div class="li"><button class="ck${d.saldada?' done':''}" data-dinok="${d.id}" aria-label="${d.saldada?'Reabrir':'Saldada'}"></button><div class="tx">${esc(d.quien)}${d.nota?' · '+esc(d.nota):''}<small>${d.dir==='debo'?'Le debes':'Te debe'}${d.fecha?' · desde '+esc(A.largo(d.fecha)):''}${d.saldada&&d.saldadaEn?' · saldada '+esc(A.hace(d.saldadaEn)):''}</small></div><b style="color:${d.dir==='debo'?'#ff3b30':'#34c759'}">${d.dir==='debo'?'−':'+'}${eur(d.cant)}</b></div>`;
  return `<div class="tiles"><div><b style="color:#34c759">${eur(me)}</b><small>te deben</small></div><div><b style="color:#ff3b30">${eur(yo)}</b><small>debes</small></div></div>
  <div class="card" style="margin-top:12px"><div class="seg" style="margin:0 0 8px">${[['medeben','Me debe'],['debo','Le debo']].map(([k,l])=>`<button class="${dirSel===k?'on':''}" data-dindir="${k}">${l}</button>`).join('')}</div>
   <div class="row"><input type="text" id="dDq" placeholder="Quién" style="flex:1.3;border-radius:14px;background:var(--soft)"><input type="number" inputmode="decimal" id="dDc" placeholder="€" style="flex:.7;border-radius:14px;background:var(--soft)"></div>
   <input type="text" id="dDn" placeholder="Por qué (opcional)" style="width:100%;border-radius:14px;background:var(--soft);margin-top:8px"><button class="save" data-din="deuda" style="margin-top:8px">Apuntar</button></div>
  ${ab.length?`<h2>Pendientes</h2><div class="list">${ab.sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')).map(row).join('')}</div>`:'<p class="hint">Nada pendiente. Limpio. 🙌</p>'}
  ${M.deudas.some(d=>d.saldada)?`<details><summary class="hint">Saldadas</summary><div class="list">${M.deudas.filter(d=>d.saldada).sort((a,b)=>(b.saldadaEn||'').localeCompare(a.saldadaEn||'')).slice(0,20).map(row).join('')}</div></details>`:''}`}
async function pinta(el){
  el=el||$('pDinero');if(!el)return;
  if((cif()&&!M)||(!cif()&&pendienteDescifrar())){el.innerHTML=vBloqueo();return}
  cargarPlano();await recargar();
  el.innerHTML=`<div class="seg" style="margin-bottom:10px">${[['mes','📅 Mes'],['huchas','🐷 Huchas'],['deudas','🤝 Deudas']].map(([k,l])=>`<button class="${vista===k?'on':''}" data-dinv="${k}">${l}</button>`).join('')}</div>`+(vista==='mes'?vMes():vista==='huchas'?vHuchas():vDeudas())+`<p class="hint" style="margin-top:14px">${cif()?'🔒 Cifrado con tu frase. Ni GitHub ni Claude pueden leerlo.':'Sin cifrar: protegido por tu cuenta de GitHub.'}</p>`;
}
const num=id=>{const v=parseFloat(String($(id).value).replace(',','.'));return isNaN(v)?null:v};
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-din],[data-dinv],[data-dincat],[data-dindir],[data-dinok],[data-dinfx],[data-dingx],[data-dinpg],[data-dinfh],[data-dinh],[data-dinho]');if(!b||!b.closest('#pDinero'))return;const d=b.dataset;
  if(d.din==='abrir'){const f=$('dF').value;if(f.length<6){err='Mínimo 6 caracteres.';return pinta()}if($('dF2')&&$('dF2').value!==f){err='No coinciden.';return pinta()}err='';b.textContent='Abriendo…';const ok=await desbloquear(f);if(!ok)err='Frase incorrecta.';return pinta()}
  if(d.dinv){vista=d.dinv;return pinta()}
  if(d.dincat){catSel=d.dincat;return pinta()}
  if(d.dindir){dirSel=d.dindir;return pinta()}
  if(d.din==='mesP'){mes=mover(mes,-1);return pinta()}
  if(d.din==='mesN'){mes=mover(mes,1);return pinta()}
  if(d.dinpg){const m=M.pagados[mes]=M.pagados[mes]||{};if(m[d.dinpg])delete m[d.dinpg];else m[d.dinpg]=true;await guardar();return pinta()}
  if(d.dinfh!=null){fHucha=d.dinfh||null;return pinta()}
  if(d.dinho){huSel=d.dinho;return pinta()}
  if(d.dinh){if(d.dinh==='cerrar'){huSel=null;return pinta()}const c=num('dHc');if(c==null)return;const h=M.huchas.find(x=>x.id===huSel);(h.movs=h.movs||[]).push({id:uid(),fecha:A.hoy(),cant:d.dinh==='mas'?c:-c});huSel=null;await guardar();A.flash('🐷 '+h.nombre+': '+eur(saldoH(h)));return pinta()}
  if(d.din==='hucha'){const n=$('dHn').value.trim();if(!n)return;M.huchas.push({id:uid(),nombre:n,saldo0:num('dHs')||0,movs:[]});await guardar();return pinta()}
  if(d.din==='fijo'){const n=$('dFn').value.trim(),c=num('dFc');if(!n||c==null)return;M.fijos.push({id:uid(),nombre:n,cant:c,desde:mes,hucha:fHucha||null});fHucha=null;await guardar();A.flash('Gasto fijo añadido');return pinta()}
  if(d.dinfx){const f=M.fijos.find(x=>x.id===d.dinfx);if(f){if(f.desde&&f.desde>=mes)M.fijos=M.fijos.filter(x=>x!==f);else f.hasta=mover(mes,-1)}await guardar();return pinta()}
  if(d.din==='gasto'){const c=num('dGc');if(c==null){$('dGc').focus();return}const f=mes===A.hoy().slice(0,7)?A.hoy():mes+'-01';M.gastos.push({id:uid(),fecha:f,cant:c,cat:catSel,nota:$('dGn').value.trim()||null});await guardar();A.flash('💸 '+eur(c));return pinta()}
  if(d.dingx){M.gastos=M.gastos.filter(x=>x.id!==d.dingx);await guardar();return pinta()}
  if(d.din==='deuda'){const q=$('dDq').value.trim(),c=num('dDc');if(!q||c==null)return;M.deudas.push({id:uid(),quien:q,cant:c,dir:dirSel,nota:$('dDn').value.trim()||null,fecha:A.hoy(),saldada:false});await guardar();A.flash('Apuntado');return pinta()}
  if(d.dinok){const x=M.deudas.find(y=>y.id===d.dinok);x.saldada=!x.saldada;x.saldadaEn=x.saldada?A.hoy():null;await guardar();if(x.saldada)A.flash('🤝 Saldada');return pinta()}
});
document.addEventListener('change',async ev=>{const pr=ev.target.dataset&&ev.target.dataset.dinpr;if(pr&&M){const v=parseFloat(String(ev.target.value).replace(',','.'));if(isNaN(v))delete M.presu[pr];else M.presu[pr]=v;await guardar();return pinta()}if(ev.target.id==='dS'&&M){const v=num('dS');if(v==null)delete M.sueldos[mes];else M.sueldos[mes]=v;await guardar();pinta()}});
window.DIN={pinta,abierto:()=>!!M,cifrado:cif,resumen:()=>{if(!cargarPlano())return null;const m=A.hoy().slice(0,7),s=sueldoDe(m),tf=fijosDe(m).reduce((a,f)=>a+ +f.cant,0),tv=gastosDe(m).reduce((a,g)=>a+ +g.cant,0);return s==null?null:{queda:eur(s-tf-tv),neg:s-tf-tv<0}}};
})();
