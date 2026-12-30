/* Sincronización con el repo privado cerebro-datos (GitHub).
   - Estado completo en datos/estado.json
   - Un resumen legible por día en dias/AAAA-MM-DD.md
   - Buzón: Claude deja archivos en buzon/*.json y la app los incorpora y los borra. */
(()=>{
const A=window.A,$=A.$,esc=A.esc;
const CK='cerebro-sync';
let C={token:'',owner:'victorpuntotrece',repo:'cerebro-datos',rama:'main',sha:null,dirty:false,hash:{},ult:null,err:null};
try{Object.assign(C,JSON.parse(localStorage.getItem(CK)||'{}'))}catch(x){}
const guardaC=()=>{try{localStorage.setItem(CK,JSON.stringify(C))}catch(x){}};
let ocupado=false,timer=null;

async function gh(path,opt={}){
  const r=await fetch('https://api.github.com/repos/'+C.owner+'/'+C.repo+path,{...opt,cache:'no-store',headers:{'Authorization':'Bearer '+C.token,'Accept':opt.raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(r.status===404&&opt.ok404)return null;
  if(!r.ok){const t=await r.text().catch(()=>'');const e=new Error(r.status+' '+t.slice(0,120));e.status=r.status;throw e}
  return opt.raw?r.text():r.json();
}
const b64=s=>{const b=new TextEncoder().encode(s);let x='';b.forEach(c=>x+=String.fromCharCode(c));return btoa(x)};
const hashStr=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h.toString(36)};

function mezcla(loc,rem){
  const porId=(a,b)=>{const m=new Map();(b||[]).forEach(x=>m.set(x.id,x));(a||[]).forEach(x=>m.set(x.id,x));return[...m.values()]};
  const out={...rem,...loc};
  out.e=porId(loc.e,rem.e);
  if(loc.ev||rem.ev)out.ev=porId(loc.ev,rem.ev);
  out.d={...(rem.d||{})};for(const k in (loc.d||{}))out.d[k]={...(rem.d||{})[k],...loc.d[k]};
  for(const k of['visto','rev'])out[k]={...(rem[k]||{}),...(loc[k]||{})};
  if(loc.ent&&rem.ent){out.ent={...rem.ent,...loc.ent,sesiones:porId(loc.ent.sesiones,rem.ent.sesiones),medidas:[...new Map([...(rem.ent.medidas||[]),...(loc.ent.medidas||[])].map(m=>[JSON.stringify(m),m])).values()]}}
  return out;
}
function aplica(obj){const S=A.S;for(const k of Object.keys(S))if(!(k in obj)&&k!=='cfg')delete S[k];Object.assign(S,obj);A.save(true)}

function mdDia(f){
  const S=A.S,d=S.d[f]||{},L=['# '+A.largo(f)+' · '+f,''];
  const hb=(S.hab||[]).filter(h=>(d.hab||{})[h.id]).map(h=>h.t);
  const r=[['Se acostó',d.acostar],['Antes de dormir',d.antes],['Cabeza al acostarse',d.cabeza],['Sueño',d.sueno],['Por qué (intuición)',[].concat(d.porque||[]).join(', ')],['Energía',d.energia],['Mañana',[].concat(d.manana||[]).join(', ')],['Tipo de día',d.tipo],['Ánimo',d.animo],['Agua',d.agua],['Mente',d.mente]].filter(x=>x[1]);
  if(r.length){L.push('## Rutina');r.forEach(([a,b])=>L.push('- '+a+': '+b));for(const k of['levantado','recordar','reflex','gracias','dormir','despertar'])if(d[k])L.push('- '+k+': '+d[k]);L.push('')}
  const w=new Date(f+'T12:00').getDay(),evs=(S.ev||[]).map(e=>e.mod&&e.mod[f]?{...e,...e.mod[f]}:e).filter(e=>(e.f===f||(e.dias&&e.dias.includes(w)&&(!e.desde||f>=e.desde)))&&!(e.excl||[]).includes(f)&&!(f<A.hoy()&&!(d.evOk||{})[e.id]&&!(e.ent&&((S.ent||{}).sesiones||[]).some(x=>x.fecha===f&&(x.estado==='completa'||x.estado==='parcial')))));
  const cr=((S.calc||{}).rondas||[]).filter(r=>r.fecha===f);if(cr.length){L.push('## Cálculo mental');cr.forEach(r=>L.push('- '+r.nivel+': '+r.ok+'/'+r.n+' bien, '+(r.ms/1000).toFixed(1)+' s por cuenta'));L.push('')}
  if(hb.length){L.push('## Hábitos');hb.forEach(t=>L.push('- (hecho) '+t));L.push('')}
  if(evs.length){L.push('## Eventos');evs.forEach(e=>L.push('- '+(e.ini?e.ini+(e.fin?'–'+e.fin:'')+' ':'')+e.t+(e.ent?' (entreno)':'')));L.push('')}
  const es=S.e.filter(e=>e.fecha===f);
  if(es.length){L.push('## Apuntado');es.forEach(e=>L.push('- ['+e.tipo+'] '+(e.tipo==='Tarea'?(e.hecha?'(hecha) ':'(pendiente) '):'')+String(e.texto).replace(/\n/g,' ')+(e.vence?' · para '+e.vence+(e.hora?' '+e.hora:''):'')+(e.prio==='alta'?' · importante':'')+(e.creado?' · '+A.hm(e.creado):'')));L.push('')}
  const ts=S.e.filter(e=>e.tipo==='Tarea'&&e.vence===f&&e.fecha!==f);
  if(ts.length){L.push('## Tareas para este día');ts.forEach(e=>L.push('- '+(e.hecha?'(hecha) ':'(pendiente) ')+e.texto+(e.hora?' · '+e.hora:'')));L.push('')}
  const ss=((S.ent||{}).sesiones||[]).filter(s=>s.fecha===f);
  if(ss.length){L.push('## Entreno');ss.forEach(s=>{L.push('- '+s.diaNombre+' · '+s.estado+(s.dur?' · '+s.dur+' min':''));if(s.nota)L.push('  - nota: '+s.nota);if(s.cierre&&typeof s.cierre==='object')for(const k in s.cierre)if(s.cierre[k]!==''&&s.cierre[k]!=null)L.push('  - '+k+': '+s.cierre[k])})}
  return L.join('\n')+'\n';
}
function diasConDatos(){const S=A.S,f=new Set(Object.keys(S.d||{}));S.e.forEach(e=>{f.add(e.fecha);if(e.vence)f.add(e.vence)});((S.ent||{}).sesiones||[]).forEach(s=>f.add(s.fecha));return[...f].filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort()}

async function bajar(){
  const ref=await gh('/git/ref/heads/'+C.rama);const head=ref.object.sha;
  const borrar=[],diag=[];
  if(head!==C.sha){
    const txt=await gh('/contents/datos/estado.json?ref='+head,{raw:true,ok404:true});
    if(txt){const rem=JSON.parse(txt);aplica(C.dirty?mezcla(JSON.parse(JSON.stringify(A.S)),rem):rem)}
    const bz=await gh('/contents/buzon?ref='+head,{ok404:true});
    if(Array.isArray(bz))for(const f of bz){if(!/\.json$/.test(f.name))continue;try{const j=JSON.parse(await gh('/contents/'+f.path+'?ref='+head,{raw:true}));for(const n of (j.entradas||[])){if(!n.texto)continue;const tags=[...new Set([...(n.tags||[]),...[...String(n.texto).matchAll(/#([\p{L}\p{N}_-]+)/gu)].map(m=>m[1].toLowerCase())])];A.S.e.push({id:n.id||Date.now().toString(36)+Math.random().toString(36).slice(2,7),tipo:n.tipo||'Nota',texto:n.texto,tags,creado:n.creado||new Date().toISOString(),fecha:n.fecha||A.hoy(),...(n.tipo==='Tarea'?{vence:n.vence||null,hora:n.hora||null,prio:n.prio||null,hecha:false}:{}),origen:'claude'})}if(j.eventos){A.S.ev=A.S.ev||[];j.eventos.forEach(x=>{const i=x.id?A.S.ev.findIndex(y=>y.id===x.id):-1;if(i>=0)A.S.ev[i]={...A.S.ev[i],...x};else if(x.t)A.S.ev.push({id:x.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6),cr:new Date().toISOString(),...x})})}if(j.diasRutina&&A.S.ent){j.diasRutina.forEach(x=>A.S.ent.rutinas.forEach(r=>r.dias.forEach(d=>{if(d.nombre.startsWith(x.dia))d.wd=x.wd})))}if(j.cfg)Object.assign(A.S.cfg,j.cfg);if(j.dinero&&!A.S.cripto){const D=A.S.din=A.S.din||{deudas:[],sueldos:{},fijos:[],gastos:[],huchas:[],pagados:{},presu:{}};for(const k of['deudas','fijos','gastos','huchas']){D[k]=D[k]||[];(j.dinero[k]||[]).forEach(x=>{const i=D[k].findIndex(y=>y.id===x.id);if(i<0)D[k].push({movs:k==='huchas'?[]:undefined,...x});else D[k][i]={...D[k][i],...x}})}for(const k of['sueldos','presu','pagados']){D[k]=D[k]||{};Object.assign(D[k],j.dinero[k]||{})}(j.dinero.quitar||[]).forEach(id=>{for(const k of['deudas','fijos','gastos','huchas'])D[k]=D[k].filter(y=>y.id!==id)})}if(j.habitos){A.S.hab=A.S.hab||[];j.habitos.forEach(x=>{if(x.t&&!A.S.hab.some(y=>y.id===x.id))A.S.hab.push({id:x.id||Date.now().toString(36),t:x.t,dias:x.dias||[],...(x.n?{n:x.n,desde:x.desde||A.hoy()}:{})})})}if(j.bloques&&A.S.ent){j.bloques.forEach(x=>{A.S.ent.rutinas.forEach(r=>r.dias.forEach(dd=>{if((x.dias||[]).some(p=>dd.nombre.startsWith(p))&&!dd.bloques.some(b=>b.ref===x.id))dd.bloques.push({id:Math.random().toString(36).slice(2,9),ref:x.id,tipo:x.tipo||'movilidad',nombre:x.nombre,min:x.min||10,prio:x.prio||2,activo:true,instr:x.instr||'',obj:''})}))})}if(j.ent&&(!A.S.ent||!(A.S.ent.sesiones||[]).length))A.S.ent=j.ent;if(j.dia)for(const f2 in j.dia)A.S.d[f2]={...(A.S.d[f2]||{}),...j.dia[f2]};borrar.push(f.path);diag.push(f.name+': ok')}catch(x){console.warn('buzón',f.path,x);diag.push(f.name+': '+(x&&x.message||x))}}if(Array.isArray(bz)){A.S.diag={t:new Date().toISOString(),bz:diag};C.bzDiag=diag}
    if(borrar.length){A.save(true);C.dirty=true;A.flash('📬 '+borrar.length+' cosa(s) de Claude')}
    C.sha=head;if(!C.dirty)C.ult=new Date().toISOString();guardaC();A.refresh();
  }
  return{head,borrar};
}
async function subir(head,borrar){
  const files=[{path:'datos/estado.json',mode:'100644',type:'blob',content:JSON.stringify(A.S,null,1)}];
  const nh={};for(const f of diasConDatos()){const md=mdDia(f),h=hashStr(md);nh[f]=h;if(C.hash[f]!==h)files.push({path:'dias/'+f+'.md',mode:'100644',type:'blob',content:md})}
  borrar.forEach(p=>files.push({path:p,mode:'100644',type:'blob',sha:null}));
  const com=await gh('/git/commits/'+head);
  const tree=await gh('/git/trees',{method:'POST',body:JSON.stringify({base_tree:com.tree.sha,tree:files})});
  const nc=await gh('/git/commits',{method:'POST',body:JSON.stringify({message:'App: '+new Date().toLocaleString('es-ES'),tree:tree.sha,parents:[head]})});
  await gh('/git/refs/heads/'+C.rama,{method:'PATCH',body:JSON.stringify({sha:nc.sha})});
  C.sha=nc.sha;C.dirty=false;C.hash=nh;C.ult=new Date().toISOString();
}
async function sync(){
  if(!C.token||ocupado||!navigator.onLine){pinta();return}
  ocupado=true;pinta();
  try{
    for(let i=0;i<2;i++){
      const{head,borrar}=await bajar();
      if(!C.dirty)break;
      try{await subir(head,borrar);break}catch(e){if(e.status===422&&i===0){C.sha=null;continue}throw e}
    }
    C.err=null;
  }catch(e){A.S.diag={...(A.S.diag||{}),err:String(e.message||e).slice(0,200),errT:new Date().toISOString()};C.err=e.status===401?'La clave no vale o ha caducado.':e.status===404?'No encuentro el repo. ¿La clave tiene acceso a cerebro-datos?':'Sin conexión con GitHub ('+(e.status||e.message)+'). Lo reintento solo.'}
  ocupado=false;guardaC();pinta();
}
function marcar(){C.dirty=true;guardaC();clearTimeout(timer);timer=setTimeout(sync,4000);pinta()}
function pinta(){
  const b=$('syncBox');if(!b)return;
  const est=!C.token?'Sin conectar: solo se guarda en este móvil.':ocupado?'Sincronizando…':C.err?'⚠️ '+C.err:C.dirty?'Cambios pendientes de subir.':C.ult?'✓ Al día · '+A.hace(A.ymd(new Date(C.ult)))+' '+A.hm(C.ult):'✓ Conectado';
  b.innerHTML=`<div class="card"><div class="k">${esc(est)}</div>${(C.bzDiag||[]).length?`<p class="hint" style="margin-top:6px">Buzón: ${(C.bzDiag||[]).map(esc).join(' · ')}</p>`:''}${C.err&&A.S.diag&&A.S.diag.err?`<p class="hint">${esc(A.S.diag.err)}</p>`:''}${C.token?`<div class="act" style="margin-top:10px"><button class="p" id="syN">Sincronizar ahora</button><button id="syX">Desconectar</button></div>`:`<p class="hint" style="opacity:1;color:var(--mut)">Pega aquí la clave de GitHub (empieza por <b>github_pat_</b>). Solo se guarda en este iPhone.</p><input id="syT" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" style="width:100%;border-radius:14px;background:var(--soft)"><div class="act" style="margin-top:10px"><button class="p" id="syG">Conectar</button></div>`}</div>`;
  const g=$('syG');if(g)g.onclick=async()=>{const t=$('syT').value.trim();if(!t)return;C.token=t;C.sha=null;C.dirty=true;guardaC();await sync()};
  const n=$('syN');if(n)n.onclick=()=>{C.sha=null;sync()};
  const x=$('syX');if(x)x.onclick=()=>{if(x.dataset.c){C.token='';C.err=null;guardaC();pinta()}else{x.dataset.c=1;x.textContent='¿Seguro? Toca otra vez'}};
}
window.SYNC={marcar,sync,pinta,get C(){return C}};
pinta();
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync();else if(C.dirty)sync()});
setInterval(()=>{if(document.visibilityState==='visible')sync()},5*60*1000);
sync();
})();
