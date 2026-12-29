/* Módulo de entrenamiento. Usa window.A (helpers y estado de la app principal). */
{
const A=window.A,$=A.$,esc=A.esc;
const TIPOS={calent:'Calentamiento',escalada:'Escalada',dominadas:'Dominadas',gym:'Gimnasio',resist:'Resistencia',kilter:'Kilter Board',bici:'Bicicleta',tobillo:'Tobillo',movilidad:'Movilidad',libre:'Libre'};
const NIV=['1','2','3','4','5','6','7','8'];
const bid=()=>Math.random().toString(36).slice(2,9);
const B=(tipo,nombre,min,prio,extra={})=>({id:bid(),tipo,nombre,min,prio,activo:true,instr:'',obj:'',...extra});
const MOV='Cadera, tobillo, tren inferior, espalda, hombros, muñecas.';
function rutinaInicial(){
  return {id:bid(),nombre:'Mi rutina',dias:[
    {id:bid(),nombre:'Día 1',objetivos:[],bloques:[B('calent','Calentamiento',10,1),B('libre','Parte principal',40,1),B('movilidad','Movilidad',10,3)]}]};
}
const OBJ0=[];
function E(){const S=A.S;if(!S.ent){const r=rutinaInicial();S.ent={rutinas:[r],activa:r.id,seq:0,sesiones:[],objetivos:OBJ0.map(([nombre,cat,met,uni,obj],i)=>({id:bid(),nombre,cat,met:met||null,uni:uni||'',ini:null,obj:obj??null,act:null,inicio:A.hoy(),fecha:null,prio:i<5?'alta':'normal',estado:'activo',notas:'',hitos:''})),medidas:[],rech:{},cfg:{beep:true}};A.save()}return S.ent}
const rut=()=>{const e=E();return e.rutinas.find(r=>r.id===e.activa)||e.rutinas[0]};
const fijos=()=>rut().dias.filter(d=>!d.opcional);
const ultimaFija=()=>{const f=fijos();return E().sesiones.filter(s=>(s.estado==='completa'||s.estado==='parcial')&&f.some(d=>d.id===s.diaId)).sort((a,b)=>b.inicio.localeCompare(a.inicio))[0]};
// Si un día de la rutina tiene día de la semana fijo (wd: 0=domingo…6=sábado) y hoy es ese día y aún no lo has hecho esta semana, toca ese.
const siguiente=(n=0)=>{const f=fijos(),u=ultimaFija(),base=u?f.findIndex(d=>d.id===u.diaId)+1:0;
  if(!n){const w=A.parse(A.hoy()).getDay(),ini=lunes(A.hoy()),d=f.find(x=>x.wd===w&&!E().sesiones.some(s=>s.diaId===x.id&&s.fecha>=ini&&(s.estado==='completa'||s.estado==='parcial')));if(d)return d}
  return f[(base+n)%f.length]};
const hechas=()=>E().sesiones.filter(s=>s.estado==='completa'||s.estado==='parcial');
const enCurso=()=>E().sesiones.find(s=>s.estado==='en curso');
const durPlan=bl=>bl.filter(b=>b.activo!==false).reduce((a,b)=>a+(+b.min||0),0);
const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const lunes=f=>{const d=A.parse(f);return A.addD(f,-((d.getDay()+6)%7))};
let vista='hoy',durSel=90,ses=null,idx=0,detalle=null,edBloque=null,edObj=null,periodo='1m',tick=null,rest=null,interval=null;

/* ---------- Adaptar al tiempo ---------- */
function adaptar(bloques,disp){
  const bl=bloques.filter(b=>b.activo!==false).map(b=>({...b,minPlan:b.min,cambio:''}));
  let tot=durPlan(bl);
  const orden=[...bl].sort((a,b)=>b.prio-a.prio);
  for(const b of orden){if(tot<=disp)break;if(b.prio===3){tot-=b.min;b.cambio='omitido';b.min=0}}
  for(const b of orden){if(tot<=disp)break;if(b.prio===2&&b.min>5){const nu=Math.max(5,Math.ceil(b.min/2));tot-=b.min-nu;b.min=nu;b.cambio='reducido'}}
  for(const b of bl){if(tot<=disp)break;if(b.prio===1&&b.tipo!=='calent'&&b.min>10){const nu=Math.max(10,b.min-(tot-disp));tot-=b.min-nu;b.min=nu;b.cambio='reducido'}}
  if(disp>tot){const prin=bl.find(b=>b.prio===1&&b.tipo!=='calent');if(prin&&disp-tot>=5&&disp>durPlan(bloques)){prin.min+=disp-tot;prin.cambio='ampliado';tot=disp}}
  return {bl:bl.filter(b=>b.min>0),omit:bl.filter(b=>b.cambio==='omitido'),red:bl.filter(b=>b.cambio==='reducido'||b.cambio==='ampliado'),tot};
}

/* ---------- Historial de bloques ---------- */
function previos(b,n=2){const out=[];const ss=hechas().sort((a,c)=>c.inicio.localeCompare(a.inicio));for(const s of ss){if(ses&&s.id===ses.id)continue;const pb=s.plan.find(p=>p.nombre===b.nombre&&p.tipo===b.tipo);if(pb&&s.reg[pb.id]&&!s.reg[pb.id].saltado){out.push({s,r:s.reg[pb.id],b:pb});if(out.length>=n)break}}return out}
function domMax(){let m=0;hechas().forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='dominadas'&&r&&r.sets)r.sets.forEach(x=>{if(+x.reps>m)m=+x.reps})}));return m}
function nivelStats(ss){const L={};NIV.forEach(n=>L[n]={f:0,h:0,x:0});ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='escalada'&&r&&r.lv)NIV.forEach(n=>{const v=r.lv[n];if(v){L[n].f+=v.f||0;L[n].h+=v.h||0;L[n].x+=v.x||0}})}));return L}
function tobilloAlerta(){const ss=hechas().sort((a,c)=>c.inicio.localeCompare(a.inicio));for(const s of ss){const p=s.plan.find(p=>p.tipo==='tobillo');const r=p&&s.reg[p.id];if(r&&(r.antes!=null||r.inflam)){return (r.despues!=null&&r.antes!=null&&+r.despues>+r.antes)||r.inflam==='Sí'||(+r.despues>=5)}}return false}

/* ---------- Reglas de progresión ---------- */
function sugerencias(dia){
  const out=[],tob=tobilloAlerta(),e=E();
  if(tob)out.push({k:'tob',txt:'El tobillo empeoró en la última sesión (más dolor o inflamación). Hoy no se sugiere subir cargas. Si sigue igual, consúltalo con el fisio.',info:true});
  dia.bloques.forEach(b=>{
    if(b.activo===false)return;const pv=previos(b,2),key=b.id+':'+hechas().length;if(e.rech[key])return;
    if(b.tipo==='dominadas'){
      if(!b.objSets&&!pv.length){out.push({k:key,txt:`${b.nombre}: no hay referencia. Haz una prueba de máximo con poca fatiga para fijar el punto de partida.`,info:true});return}
      if(tob||pv.length<2)return;
      const ok=pv.every(({r})=>r.sets&&r.sets.length>=(b.series||3)&&(b.objSets?r.sets.every((x,i)=>+x.reps>=(b.objSets[i]??0)):true)&&r.tecnica==='Buena'&&r.sets.every(x=>x.rir==null||+x.rir>=2));
      if(ok){const base=b.objSets||pv[0].r.sets.map(x=>+x.reps);const nu=[...base];const i=nu.indexOf(Math.min(...nu));nu[i]++;out.push({k:key,txt:`${b.nombre}: dos sesiones completas con buena técnica y margen. Propuesta: ${base.join('/')} → ${nu.join('/')}.`,ap:()=>{b.objSets=nu}})}
    }
    if(b.tipo==='gym'&&!tob&&pv.length>=2){
      const ok=pv.every(({r})=>r.sets&&r.sets.length>=(b.series||1)&&r.sets.every(x=>+x.reps>=(b.repsMax||0)&&(x.rir==null||+x.rir>=2)));
      if(ok){const p=+(pv[0].r.sets[0].peso||b.peso||0);out.push({k:key,txt:`${b.nombre}: dos sesiones en el rango alto con margen. Propuesta: subir de ${p} a ${p+2.5} kg.`,ap:()=>{b.peso=p+2.5}})}
    }
    if(b.tipo==='resist'&&!tob&&pv.length>=2){
      const ok=pv.every(({r})=>(r.done||0)>=(b.series||4)&&(r.fatiga==null||+r.fatiga<=6));
      if(ok)out.push({k:key,txt:`${b.nombre}: series completas sin fatiga alta dos veces. Propuesta: ${b.trabajo}s → ${b.trabajo+30}s por serie.`,ap:()=>{b.trabajo+=30}});
    }
  });
  const ult=hechas().sort((a,c)=>c.inicio.localeCompare(a.inicio)).slice(0,3).map(s=>s.cierre&&+s.cierre.fatiga).filter(x=>x);
  if(ult.length===3&&ult.every(x=>x>=4)&&ult[0]>=ult[1]&&ult[1]>=ult[2])out.push({k:'fat'+hechas().length,txt:'La fatiga ha ido subiendo en las 3 últimas sesiones. Valora bajar la carga hoy: menos volumen o más descanso.',info:true});
  return out;
}

/* ---------- Pantalla del módulo ---------- */
function pinta(){
  E();const segs=[['hoy','Hoy'],['rut','Rutinas'],['evo','Evolución'],['obj','Objetivos'],['his','Histórico'],['calc','🧠 Cálculo']];
  $('entSeg').innerHTML=segs.map(([k,l])=>`<button class="${vista===k?'on':''}" data-ev="${k}">${l}</button>`).join('');
  const pc=$('pCalc');if(pc)pc.hidden=vista!=='calc';if(vista==='calc'){$('entBody').innerHTML='';if(window.CALC)CALC.pinta();return}
  $('entBody').innerHTML={hoy:vHoy,rut:vRut,evo:vEvo,obj:vObj,his:vHis}[vista]();
}
function vHoy(){
  const e=E(),cur=enCurso(),f=A.hoy();
  if(!fijos().length)return '<p class="hint">La rutina activa no tiene días fijos. Añade uno en Rutinas.</p>';
  if(cur)return `<div class="card hero"><div class="k">Entrenamiento a medias</div><p>${esc(cur.diaNombre)}</p><div class="k">Empezado a las ${A.hm(cur.inicio)}</div><div class="act"><button class="p" data-ea="seguir">Continuar donde lo dejé</button></div></div>`;
  const hoyS=e.sesiones.filter(s=>s.fecha===f&&s.estado!=='en curso');
  const d=siguiente(),ad=adaptar(d.bloques,durSel),sug=sugerencias(d);
  const ini=lunes(f),sem=hechas().filter(s=>s.fecha>=ini&&!s.opcional).length,obj=fijos().length;
  let h='';
  if(hoyS.length)h+=`<div class="card"><div class="k">Hoy ya</div><p>${hoyS.map(s=>esc(estadoTxt(s.estado))+(s.diaNombre?' · '+esc(s.diaNombre):'')).join('<br>')}</p></div>`;
  const ver=detalle==='ver';
  h+=`<div class="card hero"><div class="k">Toca · ${sem} de ${obj} esta semana</div><p>${esc(d.nombre)}</p>
   <div class="seg" style="margin-top:12px">${[60,90,120].map(m=>`<button class="${durSel===m?'on':''}" data-dur="${m}">${m}′</button>`).join('')}</div>
   <button class="save" data-ea="empezar" style="margin-top:14px">Empezar</button>
   <div class="act" style="margin-top:6px"><button data-ea="verBl">${ver?'Ocultar':'Ver'} ejercicios (${ad.bl.length})</button>${ad.omit.length||ad.red.length?`<span class="hint" style="align-self:center">ajustado a ${durSel}′</span>`:''}</div>
   ${ver?`<div class="list" style="margin-top:8px">${ad.bl.map(b=>`<div class="li"><div class="tx">${esc(b.nombre)}${b.obj?`<small>${esc(b.obj)}</small>`:''}</div><span class="hint">${b.min}′</span></div>`).join('')}</div>${ad.omit.length?`<p class="hint">Se omite: ${ad.omit.map(b=>esc(b.nombre)).join(', ')}</p>`:''}`:''}</div>`;
  const s1=sug.find(x=>!x.info)||sug[0];
  if(s1)h+=`<div class="card"><p style="font-size:15px">${esc(s1.txt)}</p>${s1.info?'':`<div class="act"><button class="p" data-sug="${esc(s1.k)}">Vale</button><button data-sugno="${esc(s1.k)}">No</button></div>`}</div>`;
  h+=`<div class="act"><button data-ea="cambiar">Otra sesión</button><button data-ea="libre">Libre</button><button data-ea="descanso">Descanso</button></div>`;
  if(detalle==='cambiar')h+=`<div class="list" style="margin-top:8px">${rut().dias.map(x=>`<div class="li"><div class="tx" data-elegir="${x.id}">${esc(x.nombre)}${x.opcional?'<small>Opcional</small>':''}</div></div>`).join('')}</div>`;
  const pr=mejoras();if(pr.length)h+=`<h2>Última mejora</h2><div class="list"><div class="li"><div class="tx">${esc(pr[0].t)}<small>${A.hace(pr[0].f)}</small></div></div></div>`;
  return h;
}
const estadoTxt=s=>({completa:'Completado',parcial:'Parcial',descanso:'Descanso',aplazada:'Aplazado','en curso':'En curso',libre:'Sesión libre'}[s]||s);
function mejoras(){
  const out=[],best={},ss=hechas().sort((a,c)=>a.inicio.localeCompare(c.inicio));
  ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(!r)return;
    if(p.tipo==='dominadas'&&r.sets){const m=Math.max(0,...r.sets.map(x=>+x.reps||0));if(m>(best.dom||0)){if(best.dom)out.push({t:`Dominadas: ${m} reps en una serie (antes ${best.dom})`,f:s.fecha});best.dom=m}}
    if(p.tipo==='gym'&&r.sets){const m=Math.max(0,...r.sets.map(x=>+x.peso||0));const k='g'+p.nombre;if(m>(best[k]??-1)){if(best[k]!=null)out.push({t:`${p.nombre}: ${m} kg`,f:s.fecha});best[k]=m}}
    if(p.tipo==='escalada'&&r.lv){NIV.forEach(n=>{const v=r.lv[n];if(v&&(v.f||v.h)&&!(best['n'+n])){if(+n>=5&&Object.keys(best).some(k=>k[0]==='n'))out.push({t:`Primer bloque de nivel ${n} completado`,f:s.fecha});best['n'+n]=1}})}
  }));
  return out.reverse();
}

/* ---------- Objetivos ---------- */
function valorMet(o){
  if(o.met==='dom')return domMax()||null;
  if(o.met==='nivel7'){const L=nivelStats(hechas());return (L['7'].f+L['7'].h)||null}
  if(o.met==='exito6'){const L=nivelStats(hechas())['6'],t=L.f+L.h+L.x;return t?Math.round((L.f+L.h)/t*100):null}
  if(o.met==='cm'){const m=E().medidas.filter(x=>x.tipo==='cm').sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];return m?m.v:null}
  if(o.met==='sem'){const ini=lunes(A.hoy());return hechas().filter(s=>s.fecha>=ini&&!s.opcional).length}
  return o.act;
}
function objRow(o){
  const v=valorMet(o),ini=o.ini,ob=o.obj;
  const pct=(v!=null&&ob!=null)?Math.max(0,Math.min(100,((v-(ini||0))/((ob-(ini||0))||1))*100)):null;
  return `<div class="card" data-eobj="${o.id}" style="cursor:pointer"><div class="k">${esc(o.cat)} · ${esc(o.estado)}${o.prio==='alta'?' · prioridad alta':''}${o.fecha?' · para el '+esc(A.largo(o.fecha)):''}</div><p>${esc(o.nombre)}</p>
  ${pct!=null?`<div class="bars"><div><span>${v} de ${ob} ${esc(o.uni)}</span><i style="width:${pct*.6}%"></i>${Math.round(pct)}%</div></div>`:`<p class="hint">${v!=null?'Actual: '+v+' '+esc(o.uni)+(ob==null?' · sin valor objetivo':''):'Sin referencia todavía. Se fija con los primeros registros.'}</p>`}</div>`;
}
function vObj(){
  const e=E();
  if(edObj){const o=e.objetivos.find(x=>x.id===edObj)||{};const f=(k,l,t='text')=>`<label class="hint">${l}<input type="${t}" id="o_${k}" value="${esc(o[k]??'')}" style="width:100%;margin:2px 0 8px"></label>`;
    return `<div class="ed">${f('nombre','Nombre')}${f('cat','Categoría')}<div class="row">${f('ini','Valor inicial','number')}${f('act','Valor actual','number')}${f('obj','Valor objetivo','number')}</div>${f('uni','Unidad')}<div class="row">${f('inicio','Inicio','date')}${f('fecha','Fecha objetivo','date')}</div>
    <div class="chips">${['activo','pausado','completado','archivado'].map(s=>`<button class="chip${o.estado===s?' on':''}" data-oest="${s}">${s}</button>`).join('')}</div>
    <div class="chips">${['alta','normal','baja'].map(s=>`<button class="chip${o.prio===s?' on':''}" data-oprio="${s}">Prioridad ${s}</button>`).join('')}</div>
    ${o.met?`<p class="hint">El valor actual se calcula solo con tus registros.</p>`:''}
    <label class="hint">Hitos intermedios<textarea id="o_hitos" style="min-height:60px">${esc(o.hitos||'')}</textarea></label><label class="hint">Notas<textarea id="o_notas" style="min-height:60px">${esc(o.notas||'')}</textarea></label>
    <div class="act"><button class="p" data-ea="objOk">Guardar</button><button data-ea="objNo">Cancelar</button>${o.id?'<button class="danger" data-ea="objDel">Borrar</button>':''}</div></div>`}
  const g=['activo','pausado','completado','archivado'];
  return `<div class="act"><button class="p" data-ea="objNew">Nuevo objetivo</button></div>`+g.map(s=>{const l=e.objetivos.filter(o=>o.estado===s);return l.length?`<h2>${s[0].toUpperCase()+s.slice(1)}s <span class="hint">${l.length}</span></h2>`+l.map(objRow).join(''):''}).join('');
}

/* ---------- Rutinas (editor) ---------- */
function vRut(){
  const e=E(),r=rut();
  let h=`<div class="seg">${e.rutinas.map(x=>`<button class="${x.id===r.id?'on':''}" data-rsel="${x.id}">${esc(x.nombre)}</button>`).join('')}</div>
  <div class="act"><button data-ea="rDup">Duplicar rutina</button><button data-ea="rNew">Nueva rutina</button><button data-ea="rRen">Renombrar</button>${e.rutinas.length>1?'<button class="danger" data-ea="rDel">Eliminar</button>':''}<button data-ea="dNew">Añadir día</button></div>
  <p class="hint">La rutina avanza por sesiones hechas, no por días de la semana. Los cambios no tocan el histórico.</p>`;
  r.dias.forEach((d,di)=>{
    h+=`<h2><span>${esc(d.nombre)}</span><span class="hint">${durPlan(d.bloques)} min</span></h2><div class="act" style="margin:-4px 0 8px"><button data-dren="${d.id}">Renombrar</button><button data-dop="${d.id}">${d.opcional?'Hacer fija':'Hacer opcional'}</button><button data-dadd="${d.id}">Añadir ejercicio</button>${r.dias.length>1?`<button class="danger" data-ddel="${d.id}">Quitar día</button>`:''}</div><div class="list">`;
    d.bloques.forEach((b,bi)=>{
      if(edBloque===b.id){h+=`<div class="li" style="display:block">${edForm(b)}</div>`;return}
      h+=`<div class="li"><div class="tx" data-bed="${b.id}" style="${b.activo===false?'opacity:.4':''}">${esc(b.nombre)}<small>${TIPOS[b.tipo]} · ${b.min} min · prioridad ${b.prio}${resumenB(b)}${b.activo===false?' · desactivado':''}</small></div><button class="rep" data-bup="${b.id}" aria-label="Subir">↑</button><button class="rep" data-bdn="${b.id}" aria-label="Bajar">↓</button></div>`});
    h+=`</div>`;
  });
  return h;
}
const resumenB=b=>b.tipo==='dominadas'?` · ${b.series}×${b.objSets?b.objSets.join('/'):'?'}`:b.tipo==='gym'?` · ${b.series}×${b.repsMin===b.repsMax?b.repsMin:b.repsMin+'-'+b.repsMax}${b.peso?' · '+b.peso+' kg':''}`:b.tipo==='resist'?` · ${b.series}×${b.trabajo}s / ${b.pausa}s`:'';
function edForm(b){
  const n=(k,l,v)=>`<label class="hint" style="flex:1">${l}<input type="number" inputmode="decimal" id="b_${k}" value="${esc(v??'')}" style="width:100%"></label>`;
  let x=`<label class="hint">Nombre<input type="text" id="b_nombre" value="${esc(b.nombre)}" style="width:100%"></label>
  <div class="chips">${Object.keys(TIPOS).map(t=>`<button class="chip${b.tipo===t?' on':''}" data-btipo="${t}">${TIPOS[t]}</button>`).join('')}</div>
  <div class="row" style="margin-top:8px">${n('min','Minutos',b.min)}${n('prio','Prioridad 1-3',b.prio)}</div>`;
  if(b.tipo==='dominadas'||b.tipo==='gym')x+=`<div class="row">${n('series','Series',b.series)}${n('descanso','Descanso (s)',b.descanso)}</div>`;
  if(b.tipo==='dominadas')x+=`<label class="hint">Objetivo por serie (ej. 5/5/5)<input type="text" id="b_objSets" value="${esc(b.objSets?b.objSets.join('/'):'')}" style="width:100%"></label>`;
  if(b.tipo==='gym')x+=`<div class="row">${n('repsMin','Reps mín',b.repsMin)}${n('repsMax','Reps máx',b.repsMax)}${n('peso','Peso (kg)',b.peso)}</div>`;
  if(b.tipo==='resist')x+=`<div class="row">${n('series','Series',b.series)}${n('trabajo','Trabajo (s)',b.trabajo)}${n('pausa','Descanso (s)',b.pausa)}</div>`;
  x+=`<label class="hint">Objetivo<input type="text" id="b_obj" value="${esc(b.obj||'')}" style="width:100%"></label><label class="hint">Instrucciones técnicas y notas<textarea id="b_instr" style="min-height:60px">${esc(b.instr||'')}</textarea></label>
  <div class="act"><button class="p" data-ea="bOk">Guardar</button><button data-ea="bNo">Cancelar</button><button data-ea="bAct">${b.activo===false?'Activar':'Desactivar'}</button><button data-ea="bDup">Duplicar</button><button class="danger" data-ea="bDel">Eliminar</button></div>`;
  return x;
}
const findB=id=>{for(const d of rut().dias){const i=d.bloques.findIndex(b=>b.id===id);if(i>=0)return [d,i]}return [null,-1]};

/* ---------- Evolución ---------- */
const PER={'1s':7,'1m':30,'3m':91,'6m':182,'1a':365,'todo':1e5};
function spark(pts,uni=''){if(pts.length<2)return '<p class="hint">Hacen falta al menos 2 sesiones para ver la línea.</p>';
  const w=320,h=110,p=22,ys=pts.map(x=>x.v),mx=Math.max(...ys),mn=Math.min(0,...ys),X=i=>p+i*(w-2*p)/(pts.length-1),Y=v=>h-p-(v-mn)/((mx-mn)||1)*(h-2*p);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;background:var(--card);border-radius:14px"><polyline fill="none" stroke="var(--red)" stroke-width="2.5" points="${pts.map((x,i)=>X(i)+','+Y(x.v)).join(' ')}"/>${pts.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.v)}" r="3.5" fill="var(--red)"/>`).join('')}<text x="${p}" y="14" font-size="11" fill="currentColor" opacity=".6">máx ${mx}${uni}</text><text x="${w-p}" y="${h-6}" font-size="10" text-anchor="end" fill="currentColor" opacity=".5">${esc(A.largo(pts[pts.length-1].f))}</text><text x="${p}" y="${h-6}" font-size="10" fill="currentColor" opacity=".5">${esc(A.largo(pts[0].f))}</text></svg>`}
function vEvo(){
  const desde=A.addD(A.hoy(),-PER[periodo]),ss=hechas().filter(s=>s.fecha>=desde).sort((a,b)=>a.inicio.localeCompare(b.inicio));
  let h=`<div class="seg">${Object.keys(PER).map(k=>`<button class="${periodo===k?'on':''}" data-per="${k}">${{'1s':'Semana','1m':'Mes','3m':'3 meses','6m':'6 meses','1a':'Año','todo':'Todo'}[k]}</button>`).join('')}</div>`;
  if(!ss.length)return h+'<p class="hint" style="margin-top:16px">No hay entrenamientos en este periodo. Las gráficas aparecen al registrar sesiones.</p>';
  if(ss.length<3)h+='<p class="hint">Pocos datos: con menos de 3 sesiones las tendencias no son fiables.</p>';
  const mins=ss.reduce((a,s)=>a+(s.dur||0),0),dist={};ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(r&&!r.saltado)dist[TIPOS[p.tipo]]=(dist[TIPOS[p.tipo]]||0)+(+p.min||0)}));
  const semanas={};ss.forEach(s=>{if(!s.opcional){const k=lunes(s.fecha);semanas[k]=(semanas[k]||0)+1}});const obj=fijos().length;
  let racha=0;for(let k=lunes(A.hoy());;k=A.addD(k,-7)){if((semanas[k]||0)>=obj)racha++;else if(k!==lunes(A.hoy()))break;if(racha>200||k<desde)break}
  h+=`<h2>Constancia</h2><p><span class="big3">${ss.length}</span> <span class="hint">sesiones</span> &nbsp; <span class="big3">${Math.round(mins/60*10)/10}</span> <span class="hint">horas</span> &nbsp; <span class="big3">${racha}</span> <span class="hint">semanas completas seguidas</span></p>
  <div class="bars">${Object.keys(semanas).sort().slice(-8).map(k=>`<div><span>Semana del ${A.parse(k).getDate()}/${A.parse(k).getMonth()+1}</span><i style="width:${Math.min(1,semanas[k]/obj)*60}%"></i>${semanas[k]}/${obj}</div>`).join('')}</div>
  <div class="sub">Tiempo por actividad (planificado de lo hecho)</div><div class="bars">${Object.entries(dist).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div><span>${esc(k)}</span><i style="width:${v/Math.max(...Object.values(dist))*60}%"></i>${v}′</div>`).join('')}</div>`;
  const L=nivelStats(ss),hayE=NIV.some(n=>L[n].f+L[n].h+L[n].x);
  if(hayE)h+=`<h2>Escalada por nivel</h2><div class="list">${NIV.filter(n=>L[n].f+L[n].h+L[n].x).map(n=>{const v=L[n],t=v.f+v.h+v.x,ok=v.f+v.h;return `<div class="li"><div class="tx">Nivel ${n}<small>${ok} completados (${v.f} al primer intento) · ${v.x} fallidos</small></div><b>${Math.round(ok/t*100)}%</b></div>`}).join('')}</div><p class="hint">Los bloques cambian: compara volumen y % de éxito por nivel, no bloques concretos.</p>`;
  const dom=[];ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='dominadas'&&r&&r.sets&&r.sets.length)dom.push({f:s.fecha,v:Math.max(...r.sets.map(x=>+x.reps||0)),t:r.sets.reduce((a,x)=>a+(+x.reps||0),0),sets:r.sets.map(x=>x.reps).join('/'),test:r.test})}));
  if(dom.length)h+=`<h2>Dominadas</h2><div class="sub">Mejor serie por sesión</div>${spark(dom)}<div class="sub">Repeticiones totales por sesión</div>${spark(dom.map(x=>({f:x.f,v:x.t})))}<div class="list">${dom.slice(-5).reverse().map(x=>`<div class="li"><div class="tx">${x.sets}${x.test?' · prueba de máximo':''}<small>${esc(A.largo(x.f))}</small></div></div>`).join('')}</div>`;
  const gym={};ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='gym'&&r&&r.sets&&r.sets.length){(gym[p.nombre]=gym[p.nombre]||[]).push({f:s.fecha,v:Math.max(...r.sets.map(x=>+x.peso||0)),reps:r.sets.map(x=>x.reps).join('/')})}}));
  if(Object.keys(gym).length)h+=`<h2>Gimnasio</h2><div class="list">${Object.entries(gym).map(([k,a])=>`<div class="li"><div class="tx">${esc(k)}<small>Último: ${a[a.length-1].v} kg × ${a[a.length-1].reps} · primero del periodo: ${a[0].v} kg</small></div><b>${Math.max(...a.map(x=>x.v))} kg</b></div>`).join('')}</div>`;
  const res=[];ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='resist'&&r&&r.done!=null)res.push({f:s.fecha,v:Math.round((r.done*(r.trabajo||p.trabajo))/60*10)/10,fat:r.fatiga,dur:r.trabajo||p.trabajo,d:r.done,n:p.series})}));
  if(res.length)h+=`<h2>Resistencia</h2><div class="sub">Minutos escalando en continuo</div>${spark(res,' min')}<div class="list">${res.slice(-5).reverse().map(x=>`<div class="li"><div class="tx">${x.d}/${x.n} series de ${x.dur}s${x.fat?' · fatiga '+x.fat+'/10':''}<small>${esc(A.largo(x.f))}</small></div></div>`).join('')}</div>`;
  const tob=[];ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='tobillo'&&r&&!r.saltado)tob.push({f:s.fecha,...r})}));
  const cm=E().medidas.filter(m=>m.tipo==='cm'&&m.fecha>=desde).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  if(tob.length||cm.length)h+=`<h2>Tobillo</h2><p class="hint">${tob.length} sesiones de rehabilitación en el periodo.</p>${tob.filter(x=>x.despues!=null).length?'<div class="sub">Dolor después (0-10)</div>'+spark(tob.filter(x=>x.despues!=null).map(x=>({f:x.f,v:+x.despues}))):''}${tob.filter(x=>x.rigidez!=null).length?'<div class="sub">Rigidez (0-10)</div>'+spark(tob.filter(x=>x.rigidez!=null).map(x=>({f:x.f,v:+x.rigidez}))):''}${cm.length?'<div class="sub">Rodilla-pared (cm)</div>'+spark(cm.map(m=>({f:m.fecha,v:+m.v})),' cm'):''}`;
  return h;
}

/* ---------- Histórico ---------- */
function vHis(){
  const e=E();
  if(detalle&&detalle!=='cambiar'){const s=e.sesiones.find(x=>x.id===detalle);if(s)return detalleSes(s)}
  const l=[...e.sesiones].filter(s=>s.estado!=='en curso').sort((a,b)=>b.inicio.localeCompare(a.inicio));
  return `<div class="act"><button data-ea="csv">Copiar histórico (CSV)</button><button data-ea="json">Copiar (JSON)</button></div><div class="hint" id="entMsg"></div>`+(l.length?`<div class="list" style="margin-top:8px">${l.map(s=>`<div class="li"><span class="dot ${dotCls(s.estado)}" style="margin-top:8px"></span><div class="tx" data-ses="${s.id}">${esc(s.diaNombre||estadoTxt(s.estado))}<small>${esc(A.largo(s.fecha))} · ${estadoTxt(s.estado)}${s.dur?' · '+s.dur+' min':''}</small></div></div>`).join('')}</div>`:'<p class="hint">Aún no hay sesiones.</p>');
}
const dotCls=e=>({completa:'g',parcial:'y',descanso:'b',aplazada:'',libre:'g'}[e]||'');
function regTxt(p,r){if(!r)return 'Sin registrar';if(r.saltado)return 'Saltado';
  switch(p.tipo){case 'escalada':return NIV.filter(n=>r.lv&&r.lv[n]&&(r.lv[n].f+r.lv[n].h+r.lv[n].x)).map(n=>`N${n}: ${r.lv[n].f+r.lv[n].h}✓${r.lv[n].f?' ('+r.lv[n].f+' flash)':''} ${r.lv[n].x}✗`).join(' · ')||'Hecho';
  case 'dominadas':return (r.sets||[]).map(x=>x.reps).join('/')+(r.test?' · prueba de máximo':'')+(r.tecnica?' · técnica '+r.tecnica.toLowerCase():'')+(r.lastre?' · lastre '+r.lastre+' kg':'');
  case 'gym':return (r.sets||[]).map(x=>(x.peso||0)+'kg×'+x.reps).join(', ');
  case 'resist':return `${r.done||0}/${p.series} series de ${r.trabajo||p.trabajo}s${r.fatiga?' · fatiga '+r.fatiga:''}${r.nivel?' · nivel '+r.nivel:''}`;
  case 'kilter':return [r.bloques&&r.bloques+' intentados',r.hechos&&r.hechos+' completados',r.grado&&'máx '+r.grado,r.incl&&r.incl+'°'].filter(Boolean).join(' · ')||'Hecho';
  case 'bici':return `${r.min||p.min} min${r.intens?' · intensidad '+r.intens:''}`;
  case 'tobillo':return [r.antes!=null&&'dolor '+r.antes+'→'+(r.despues??'?'),r.rigidez!=null&&'rigidez '+r.rigidez,r.inflam&&'inflamación '+r.inflam.toLowerCase(),r.cm&&r.cm+' cm'].filter(Boolean).join(' · ')||'Hecho';
  default:return r.hecho?'Hecho':'—'}}
function detalleSes(s){
  const c=s.cierre||{};
  return `<div class="act"><button data-ea="volver">‹ Volver</button>${s.plan.length?`<button class="p" data-eedit="${s.id}">Corregir registros</button>`:''}<button class="danger" data-ea="sesDel">Borrar</button></div>
  <h2>${esc(s.diaNombre||estadoTxt(s.estado))}</h2><p class="hint">${esc(A.largo(s.fecha))} · ${estadoTxt(s.estado)}${s.dur?' · '+s.dur+' min':''}</p>
  ${s.plan.length?`<div class="list">${s.plan.map(p=>`<div class="li"><div class="tx">${esc(p.nombre)}<small>${esc(regTxt(p,s.reg[p.id]))}${s.reg[p.id]&&s.reg[p.id].nota?' · '+esc(s.reg[p.id].nota):''}</small></div></div>`).join('')}</div>`:''}
  ${Object.keys(c).length?`<h2>Sensaciones</h2><p class="hint">${[['Energía',c.energia],['Fatiga',c.fatiga],['Motivación',c.motivacion],['Calidad',c.calidad]].filter(x=>x[1]).map(x=>x[0]+' '+x[1]+'/5').join(' · ')}</p>${c.molestias?'<p>Molestias: '+esc(c.molestias)+'</p>':''}${c.mejorado?'<p>He mejorado: '+esc(c.mejorado)+'</p>':''}${c.trabajar?'<p>Próxima vez: '+esc(c.trabajar)+'</p>':''}`:''}
  ${s.nota?'<p>Nota: '+esc(s.nota)+'</p>':''}`;
}

/* ---------- Modo entrenamiento ---------- */
function empezar(dia,libre){
  const e=E(),ad=libre?{bl:[B('libre','Sesión libre',durSel,1)]}:adaptar(dia.bloques,durSel);
  ses={id:bid(),fecha:A.hoy(),diaId:libre?null:dia.id,diaNombre:libre?'Sesión libre':dia.nombre,opcional:!!(dia&&dia.opcional)||!!libre,inicio:new Date().toISOString(),pausaMs:0,pausa:null,estado:'en curso',dur:durSel,plan:JSON.parse(JSON.stringify(ad.bl)),reg:{},idx:0,nota:''};
  e.sesiones.push(ses);A.save();idx=0;abrir();
}
function abrir(){ses=enCurso()||ses;if(!ses)return;idx=ses.idx||0;{const R=ses.reg||{},hz=b=>R[b.id]&&(R[b.id].hecho||R[b.id].saltado);if(ses.plan[idx]&&hz(ses.plan[idx])){const j=ses.plan.findIndex(b=>!hz(b));idx=j<0?ses.plan.length:j}Object.values(R).forEach(r=>{delete r._st})}$('ent').hidden=false;document.body.style.overflow='hidden';render();clearInterval(tick);tick=setInterval(tic,1000)}
function cerrarUI(){$('ent').hidden=true;document.body.style.overflow='';clearInterval(tick);clearInterval(interval);interval=null;rest=null;ses=null;A.refresh()}
const trans=()=>{if(!ses)return 0;const p=ses.pausa?Date.now()-new Date(ses.pausa):0;return (Date.now()-new Date(ses.inicio)-ses.pausaMs-p)/1000};
function tic(){const c=$('eClock');if(c)c.textContent=fmt(trans());if(rest){const left=(rest.fin-Date.now())/1000;const r=$('eRest');if(left<=0){rest=null;beep(2);if(r)r.innerHTML='';render()}else if(r)r.innerHTML=`<div class="card hero" style="text-align:center"><div class="k">Descanso</div><p style="font-size:44px;font-weight:800">${fmt(left)}</p><div class="act" style="justify-content:center"><button data-ea="rest+">+30 s</button><button class="p" data-ea="restFin">Seguir</button></div></div>`}}
let actx=null;
function beep(n=1){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+i*.3;o.start(t);o.stop(t+.18)}}catch(x){}try{navigator.vibrate&&navigator.vibrate(300)}catch(x){}}
const reg=p=>ses.reg[p.id]||(ses.reg[p.id]={});
const ok=r=>!!r&&!r.saltado&&Object.keys(r).some(k=>k[0]!=='_'&&k!=='nSeries');
// una sincronización puede cambiar el estado entero con el entreno abierto: volver a colgar de él la sesión en pantalla
const ancla=()=>{const l=E().sesiones,i=l.findIndex(s=>s.id===ses.id);if(i<0)l.push(ses);else l[i]=ses};
const guarda=()=>{ses.idx=idx;ancla();A.save()};
function lastOf(p){const pv=previos(p,1)[0];return pv?pv.r:null}
function render(){
  const p=ses.plan[idx];if(!p){finForm();return}
  const r=ses.reg[p.id],lst=lastOf(p),nx=ses.plan[idx+1];
  let h=`<div class="row" style="justify-content:space-between"><button data-ea="eMin" style="color:var(--mut)">Minimizar</button><span class="hint">${idx+1} de ${ses.plan.length}</span><b id="eClock">${fmt(trans())}</b></div>
  <div class="fbar"><span style="width:${(idx)/ses.plan.length*100}%"></span></div>
  ${ses.pausa?`<div class="card hero" style="text-align:center"><p>En pausa</p><div class="act" style="justify-content:center"><button class="p" data-ea="pausa">Reanudar</button></div></div>`:''}
  <div class="k hint" style="margin-top:14px">${TIPOS[p.tipo]} · ${p.min} min${p.cambio==='reducido'?' (reducido)':''}</div>
  <div class="fq" style="margin:4px 0 6px">${esc(p.nombre)}</div>
  ${p.obj?`<p style="margin:0 0 4px"><b>Objetivo:</b> ${esc(p.obj)}</p>`:''}
  ${p.instr?`<details><summary class="hint">Instrucciones</summary><p class="hint">${esc(p.instr)}</p></details>`:''}
  ${lst?`<p class="hint" style="margin:6px 0">Última vez: ${esc(regTxt(p,lst))}${lst.nota?' · “'+esc(lst.nota)+'”':''}</p>`:''}
  <div id="eRest"></div><div id="eIn">${entrada(p,r||{})}</div>
  ${r&&r.nota?`<p class="hint">Nota: ${esc(r.nota)}</p>`:''}
  <div id="eNota" hidden><textarea id="eNotaT" placeholder="Nota del ejercicio (texto o dictado)">${esc((r&&r.nota)||'')}</textarea><div class="act"><button class="p" data-ea="notaOk">Guardar nota</button></div></div>
  <button class="save" data-ea="next" style="min-height:60px;font-size:19px">${nx?'Hecho · siguiente':'Hecho · terminar'}</button>
  <div class="act" style="justify-content:space-between"><button data-ea="prev">‹ Anterior</button><button data-ea="skip">Saltar</button><button data-ea="nota">Nota</button><button class="danger" data-ea="fin">Terminar</button></div>
  <details><summary class="hint">Más</summary><div class="act"><button data-ea="sust">Sustituir ejercicio</button><button data-ea="pausa">${ses.pausa?'Reanudar':'Pausar'}</button></div></details>
  ${nx?`<p class="hint" style="margin-top:10px">Siguiente: ${esc(nx.nombre)} · ${nx.min} min</p>`:''}`;
  $('entIn').innerHTML=h;tic();
}
function stepper(id,v,lbl){return `<div class="row" style="justify-content:center;gap:14px"><button class="stp" data-stp="${id}:-1">−</button><div style="text-align:center;min-width:80px"><div class="hint">${lbl}</div><b style="font-size:40px" id="stp_${id}">${v??0}</b></div><button class="stp" data-stp="${id}:1">+</button></div>`}
function entrada(p,r){
  switch(p.tipo){
  case 'escalada':{const lv=r.lv||{};const tot=n=>{const v=lv[n]||{f:0,h:0,x:0};return v.f+v.h};
    return `<p class="hint" style="margin:6px 0">Toca el nivel de cada bloque que encadenes.</p><div class="lvq">${NIV.map(n=>`<button data-lv="${n}:h"><b>${n}</b><span>${tot(n)||''}</span></button>`).join('')}</div><div class="act"><button data-ea="lvUndo">Deshacer</button></div>
    <details><summary class="hint">Detalle: flash y fallos</summary><div class="niv">${NIV.map(n=>{const v=lv[n]||{f:0,h:0,x:0};return `<div class="nv"><b>${n}</b><button data-lv="${n}:f">Flash<br><span>${v.f}</span></button><button data-lv="${n}:h">Hecho<br><span>${v.h}</span></button><button data-lv="${n}:x">Fallo<br><span>${v.x}</span></button></div>`}).join('')}</div><p class="hint">Flash = a la primera.</p></details>`}
  case 'dominadas':case 'gym':{
    const sets=r.sets||[],n=Math.max(r.nSeries||p.series||3,sets.length),lst=lastOf(p);
    const objS=p.tipo==='dominadas'?(p.objSets||(lst&&lst.sets?lst.sets.map(x=>+x.reps):null)):null;
    const cur=sets.length;const tgt=p.tipo==='dominadas'?(objS?objS[cur]??objS[objS.length-1]:null):(p.repsMax||p.repsMin);
    const pesoDef=sets.length?sets[sets.length-1].peso:(lst&&lst.sets&&lst.sets[0]?lst.sets[0].peso:p.peso);
    if(r._reps==null)r._reps=tgt??(lst&&lst.sets&&lst.sets[cur]?+lst.sets[cur].reps:5);
    if(p.tipo==='gym'&&r._peso==null)r._peso=pesoDef??0;
    let h=`<p style="margin:6px 0"><b>${p.tipo==='dominadas'?(objS?'Objetivo hoy: '+objS.join(' / '):r.test?'Prueba de máximo: hasta el fallo técnico':'Sin referencia: haz la prueba de máximo'):`Objetivo: ${p.series} × ${p.repsMin===p.repsMax?p.repsMin:p.repsMin+'-'+p.repsMax}`}</b></p>
    <div class="chips">${[...Array(n)].map((_,i)=>`<span class="chip${i<cur?' on':''}">${i<cur?(p.tipo==='gym'?sets[i].peso+'kg×':'')+sets[i].reps:'Serie '+(i+1)}</span>`).join('')}</div>`;
    if(cur<n){h+=`<div style="margin:14px 0">${stepper('reps',r._reps,'Repeticiones')}${p.tipo==='gym'?stepper('peso',r._peso,'Peso (kg) · ±2,5'):''}</div>
      <button class="save" data-ea="serie" style="background:var(--ink);color:var(--bg)">Serie ${cur+1} hecha · descanso ${fmt(p.descanso||90)}</button>`}
    else h+=`<p class="hint" style="text-align:center">Series completadas.</p>`;
    h+=`<details><summary class="hint">Más detalles</summary><div class="chips"><span class="hint" style="align-self:center">Reps en reserva (próx. serie):</span>${[0,1,2,3,4].map(v=>`<button class="chip${r._rir===v?' on':''}" data-rir="${v}">${v}</button>`).join('')}</div>`;
    h+=`<div class="act"><button data-ea="addSerie">Añadir serie</button>${cur?'<button data-ea="undoSerie">Deshacer serie</button>':''}${p.tipo==='dominadas'?`<button class="${r.test?'p':''}" data-ea="test">Prueba de máximo</button>`:''}</div>`;
    if(p.tipo==='dominadas')h+=`<div class="chips"><span class="hint" style="align-self:center">Técnica:</span>${['Buena','Regular','Mala'].map(v=>`<button class="chip${r.tecnica===v?' on':''}" data-tec="${v}">${v}</button>`).join('')}</div><div class="row" style="margin-top:8px"><label class="hint" style="flex:1">Lastre (+kg) o asistencia (−kg)<input type="number" inputmode="decimal" data-f="lastre" value="${esc(r.lastre??'')}" style="width:100%"></label><label class="hint" style="flex:1">Peso corporal (kg)<input type="number" inputmode="decimal" data-f="pc" value="${esc(r.pc??'')}" style="width:100%"></label></div>`;
    h+='</details>';return h}
  case 'resist':{const tr=r.trabajo||p.trabajo,pa=p.pausa,ns=p.series;const st=r._st;
    return `<p style="margin:6px 0"><b>${ns} × ${fmt(tr)} escalando · ${fmt(pa)} descanso</b></p><div class="chips">${[...Array(ns)].map((_,i)=>`<span class="chip${i<(r.done||0)?' on':''}">Serie ${i+1}</span>`).join('')}</div>
    <div id="eInt" class="card hero" style="text-align:center;margin-top:12px">${st?'':'<p>Temporizador de intervalos</p><div class="k">Pita al cambiar de fase</div><div class="act" style="justify-content:center"><button class="p" data-ea="intGo">Empezar</button></div>'}</div>
    <div class="act"><button data-ea="intMas">+1 serie hecha</button><button data-ea="intMenos">−1</button>${st?'<button data-ea="intStop">Parar</button>':''}</div>
    <details><summary class="hint">Más detalles</summary><div class="row" style="margin-top:8px"><label class="hint" style="flex:1">Nivel aprox.<input type="text" data-f="nivel" value="${esc(r.nivel??'')}" style="width:100%"></label></div>
    <div class="chips"><span class="hint" style="align-self:center">Fatiga:</span>${[...Array(10)].map((_,i)=>`<button class="chip${+r.fatiga===i+1?' on':''}" data-fv="fatiga:${i+1}">${i+1}</button>`).join('')}</div></details>`}
  case 'kilter':return `<details><summary class="hint">Apuntar resumen (opcional)</summary><div class="row">${num('bloques','Intentados',r)}${num('hechos','Completados',r)}</div><div class="row">${txt('grado','Grado máx.',r)}${num('incl','Inclinación (°)',r)}</div>${txt('ref','Bloque de referencia',r)}</details>`;
  case 'bici':return `<details><summary class="hint">Apuntar detalles (opcional)</summary><div class="row">${num('min','Minutos',r,p.min)}${num('dist','Distancia km (opc.)',r)}${num('resis','Resistencia (opc.)',r)}</div><div class="chips"><span class="hint" style="align-self:center">Intensidad:</span>${[...Array(10)].map((_,i)=>`<button class="chip${+r.intens===i+1?' on':''}" data-fv="intens:${i+1}">${i+1}</button>`).join('')}</div></details>`;
  case 'tobillo':return `${escala('despues','¿Cuánto molesta hoy? (0-10)',r)}<details><summary class="hint">Más detalles</summary>${escala('antes','Dolor antes (0-10)',r)}${escala('rigidez','Rigidez (0-10)',r)}
    <div class="chips"><span class="hint" style="align-self:center">Inflamación:</span>${['No','Leve','Sí'].map(v=>`<button class="chip${r.inflam===v?' on':''}" data-fv="inflam:${v}">${v}</button>`).join('')}</div>
    <div class="chips"><span class="hint" style="align-self:center">Movilidad:</span>${['Peor','Igual','Mejor'].map(v=>`<button class="chip${r.mov===v?' on':''}" data-fv="mov:${v}">${v}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px">${num('cm','Rodilla-pared (cm), si te la ha indicado el fisio',r)}</div>${txt('ejer','Ejercicios hechos',r)}</details>
    ${(r.despues!=null&&r.antes!=null&&+r.despues>+r.antes)||r.inflam==='Sí'?'<div class="card" style="margin-top:8px"><p style="font-size:15px">Ha ido a peor. No se sugerirán subidas de carga. Si se repite, coméntalo con el fisio.</p></div>':''}`;
  case 'movilidad':return `<details><summary class="hint">Zonas trabajadas (opcional)</summary><div class="chips">${['Cadera','Tobillo','Tren inferior','Espalda','Hombros','Muñecas'].map(z=>`<button class="chip${(r.zonas||[]).includes(z)?' on':''}" data-zona="${z}">${z}</button>`).join('')}</div></details>`;
  default:return `<p class="hint">Marca hecho cuando termines.</p>`;
  }
}
const num=(k,l,r,def)=>`<label class="hint" style="flex:1">${l}<input type="number" inputmode="decimal" data-f="${k}" value="${esc(r[k]??def??'')}" style="width:100%"></label>`;
const txt=(k,l,r)=>`<label class="hint" style="flex:1;display:block">${l}<input type="text" data-f="${k}" value="${esc(r[k]??'')}" style="width:100%"></label>`;
const escala=(k,l,r)=>`<div class="hint" style="margin-top:8px">${l}</div><div class="chips" style="margin-top:2px">${[...Array(11)].map((_,i)=>`<button class="chip${r[k]!=null&&+r[k]===i?' on':''}" data-fv="${k}:${i}" style="min-width:36px;padding:6px 8px">${i}</button>`).join('')}</div>`;
function intervalo(){const p=ses.plan[idx],r=reg(p),tr=r.trabajo||p.trabajo,pa=p.pausa;clearInterval(interval);
  r._st={fase:'trabajo',fin:Date.now()+tr*1000};beep(1);
  interval=setInterval(()=>{const el=$('eInt');if(!r._st){clearInterval(interval);return}let left=(r._st.fin-Date.now())/1000;
    if(left<=0){if(r._st.fase==='trabajo'){r.done=(r.done||0)+1;guarda();if(r.done>=p.series){r._st=null;clearInterval(interval);beep(3);render();return}r._st={fase:'descanso',fin:Date.now()+pa*1000};beep(2)}else{r._st={fase:'trabajo',fin:Date.now()+tr*1000};beep(1)}render();left=(r._st.fin-Date.now())/1000}
    if(el)el.innerHTML=`<div class="k">${r._st.fase==='trabajo'?'Escalando · serie '+((r.done||0)+1):'Descanso'}</div><p style="font-size:52px;font-weight:800">${fmt(left)}</p>`},250)}
function finForm(){
  const c=ses.cierre||{};
  $('entIn').innerHTML=`<div class="fq" style="margin-top:20px">¿Qué tal ha ido?</div><p class="hint">${fmt(trans())} · ${Object.values(ses.reg).filter(ok).length} de ${ses.plan.length} hechos</p>
  <div class="big">${[[2,'😫 Duro'],[3,'😐 Normal'],[4,'🙂 Bien'],[5,'💪 Genial']].map(([v,l])=>`<button data-cf="calidad:${v}" class="${+c.calidad===v?'on':''}">${l}</button>`).join('')}</div>
  <details style="margin-top:10px"><summary class="hint">Añadir nota o molestias</summary><label class="hint" style="display:block;margin-top:8px">Molestias<input type="text" id="cf_molestias" value="${esc(c.molestias||'')}" style="width:100%"></label><label class="hint" style="display:block;margin-top:8px">Para la próxima<input type="text" id="cf_trabajar" value="${esc(c.trabajar||'')}" style="width:100%"></label><label class="hint" style="display:block;margin-top:8px">Nota<textarea id="cf_nota" style="min-height:60px">${esc(ses.nota||'')}</textarea></label><button class="save" data-ea="cerrar">Guardar</button></details>
  <div class="act"><button data-ea="prev">‹ Volver a ejercicios</button></div>`;
}
function cerrarSesion(){
  ancla();
  const c=ses.cierre=ses.cierre||{};['molestias','trabajar'].forEach(k=>{const el=$('cf_'+k);if(!el)return;const v=el.value.trim();if(v)c[k]=v;else delete c[k]});if($('cf_nota'))ses.nota=$('cf_nota').value.trim();
  Object.values(ses.reg).forEach(r=>{delete r._reps;delete r._peso;delete r._rir;delete r._st});
  const princ=ses.plan.filter(p=>p.prio===1),hechos=princ.filter(p=>ok(ses.reg[p.id])).length;
  const era=ses.estado;
  if(era==='en curso'){ses.estado=ses.diaNombre==='Sesión libre'?'completa':(hechos===princ.length?'completa':'parcial');ses.fin=new Date().toISOString();ses.dur=Math.max(1,Math.round(trans()/60));
    const d=rut().dias.find(x=>x.id===ses.diaId);if(d&&!d.opcional){const f=fijos(),i=f.findIndex(x=>x.id===d.id);E().seq=i+1}
    ses.plan.forEach(p=>{const r=ses.reg[p.id];if(p.tipo==='tobillo'&&r&&r.cm)E().medidas.push({fecha:ses.fecha,tipo:'cm',v:+r.cm})})}
  A.save();const id=ses.id;ses=null;cerrarUI();A.flash('Entreno guardado');vista='his';detalle=id;pinta();
}

/* ---------- Eventos ---------- */
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-ev],[data-ea],[data-dur],[data-sug],[data-sugno],[data-elegir],[data-eobj],[data-oest],[data-oprio],[data-rsel],[data-dren],[data-dop],[data-dadd],[data-ddel],[data-bed],[data-bup],[data-bdn],[data-btipo],[data-per],[data-ses],[data-eedit],[data-lv],[data-stp],[data-rir],[data-tec],[data-fv],[data-zona],[data-cf]');
  if(!b)return;const d=b.dataset,e=E();
  if(d.ev){vista=d.ev;detalle=null;edBloque=null;edObj=null;pinta();scrollTo(0,0);return}
  if(d.dur){durSel=+d.dur;pinta();return}
  if(d.sug||d.sugno){const sg=sugerencias(siguiente()).find(s=>s.k===(d.sug||d.sugno));if(sg){if(d.sug&&sg.ap)sg.ap();else e.rech[sg.k]=1;A.save()}pinta();return}
  if(d.elegir){const dia=rut().dias.find(x=>x.id===d.elegir);detalle=null;empezar(dia);return}
  if(d.eobj){edObj=d.eobj;pinta();return}
  if(d.oest){const o=e.objetivos.find(x=>x.id===edObj);if(o){o.estado=d.oest;A.save();pinta()}return}
  if(d.oprio){const o=e.objetivos.find(x=>x.id===edObj);if(o){o.prio=d.oprio;A.save();pinta()}return}
  if(d.rsel){e.activa=d.rsel;A.save();pinta();return}
  if(d.dren){const dia=rut().dias.find(x=>x.id===d.dren);edBloque=null;renombrar(dia);return}
  if(d.dop){const dia=rut().dias.find(x=>x.id===d.dop);dia.opcional=!dia.opcional;A.save();pinta();return}
  if(d.dadd){const dia=rut().dias.find(x=>x.id===d.dadd);const nb=B('movilidad','Nuevo ejercicio',10,3);dia.bloques.push(nb);edBloque=nb.id;A.save();pinta();return}
  if(d.ddel){const r=rut();if(b.dataset.c){r.dias=r.dias.filter(x=>x.id!==d.ddel);A.save();pinta()}else{b.dataset.c=1;b.textContent='¿Seguro?'}return}
  if(d.bed){edBloque=d.bed;pinta();return}
  if(d.bup||d.bdn){const [dia,i]=findB(d.bup||d.bdn);const j=d.bup?i-1:i+1;if(dia&&j>=0&&j<dia.bloques.length){[dia.bloques[i],dia.bloques[j]]=[dia.bloques[j],dia.bloques[i]];A.save();pinta()}return}
  if(d.btipo){const [dia,i]=findB(edBloque);const bl=dia.bloques[i];bl.tipo=d.btipo;if((bl.tipo==='gym'||bl.tipo==='dominadas')&&!bl.series){bl.series=3;bl.descanso=90;bl.repsMin=bl.repsMax=10}if(bl.tipo==='resist'&&!bl.trabajo){bl.series=4;bl.trabajo=180;bl.pausa=120}A.save();pinta();return}
  if(d.per){periodo=d.per;pinta();return}
  if(d.ses){detalle=d.ses;pinta();scrollTo(0,0);return}
  if(d.eedit){ses=e.sesiones.find(x=>x.id===d.eedit);idx=0;$('ent').hidden=false;document.body.style.overflow='hidden';render();clearInterval(tick);tick=setInterval(tic,1000);return}
  /* dentro del entreno */
  if(!ses)return accionFuera(d.ea,b);
  const p=ses.plan[idx];
  if(d.lv){const [n,k]=d.lv.split(':'),r=reg(p);r.lv=r.lv||{};r.lv[n]=r.lv[n]||{f:0,h:0,x:0};r.lv[n][k]++;(r.hist=r.hist||[]).push(n+':'+k);guarda();render();return}
  if(d.stp){const [k,s]=d.stp.split(':'),r=reg(p);if(k==='reps')r._reps=Math.max(0,(+r._reps||0)+ +s);else r._peso=Math.max(0,Math.round(((+r._peso||0)+ s*2.5)*10)/10);$('stp_'+k).textContent=k==='reps'?r._reps:r._peso;return}
  if(d.rir){reg(p)._rir=+d.rir;render();return}
  if(d.tec){reg(p).tecnica=d.tec;guarda();render();return}
  if(d.fv){const [k,v]=d.fv.split(':'),r=reg(p);r[k]=isNaN(+v)?v:+v;guarda();render();return}
  if(d.zona){const r=reg(p);r.zonas=r.zonas||[];r.zonas=r.zonas.includes(d.zona)?r.zonas.filter(z=>z!==d.zona):[...r.zonas,d.zona];guarda();render();return}
  if(d.cf){const [k,v]=d.cf.split(':');ses.cierre=ses.cierre||{};ses.cierre[k]=+v;A.save();if(k==='calidad'){cerrarSesion();return}finForm();return}
  const r=p?reg(p):null;
  switch(d.ea){
    case 'eMin':guarda();cerrarUI();break;
    case 'next':if(r){delete r.saltado;r.hecho=true}idx++;rest=null;guarda();render();scrollTo(0,0);break;
    case 'prev':if(idx>0)idx--;else if(!p)idx=ses.plan.length-1;guarda();render();break;
    case 'skip':r.saltado=true;idx++;guarda();render();break;
    case 'nota':$('eNota').hidden=false;$('eNotaT').focus();break;
    case 'notaOk':r.nota=$('eNotaT').value.trim();guarda();render();break;
    case 'sust':{const box=$('eNota');box.hidden=false;box.innerHTML=`<input type="text" id="eSust" value="${esc(p.nombre)}" style="width:100%"><div class="act"><button class="p" data-ea="sustOk">Sustituir solo hoy</button></div>`;$('eSust').focus();break}
    case 'sustOk':{const v=$('eSust').value.trim();if(v){r.sustituye=p.nombre;p.nombre=v}guarda();render();break}
    case 'pausa':if(ses.pausa){ses.pausaMs+=Date.now()-new Date(ses.pausa);ses.pausa=null}else ses.pausa=new Date().toISOString();guarda();render();break;
    case 'fin':idx=ses.plan.length;guarda();render();break;
    case 'cerrar':cerrarSesion();break;
    case 'serie':{r.sets=r.sets||[];const s={reps:+r._reps};if(p.tipo==='gym')s.peso=+r._peso;if(r._rir!=null)s.rir=r._rir;r.sets.push(s);delete r._rir;
      const lst=lastOf(p),objS=p.objSets||(lst&&lst.sets?lst.sets.map(x=>+x.reps):null),c=r.sets.length;r._reps=p.tipo==='dominadas'&&objS?(objS[c]??objS[objS.length-1]):r._reps;
      if(c<(r.nSeries||p.series||3)){rest={fin:Date.now()+(p.descanso||90)*1000}}guarda();render();break}
    case 'addSerie':r.nSeries=Math.max(r.nSeries||p.series||3,(r.sets||[]).length)+1;guarda();render();break;
    case 'undoSerie':if(r.sets&&r.sets.length){const s=r.sets.pop();r._reps=s.reps;if(s.peso!=null)r._peso=s.peso}rest=null;guarda();render();break;
    case 'test':r.test=!r.test;r.nSeries=r.test?Math.max(1,(r.sets||[]).length+(r.sets&&r.sets.length?0:1)):null;guarda();render();break;
    case 'lvUndo':if(r.hist&&r.hist.length){const [n,k]=r.hist.pop().split(':');r.lv[n][k]=Math.max(0,r.lv[n][k]-1)}guarda();render();break;
    case 'rest+':if(rest)rest.fin+=30000;break;
    case 'restFin':rest=null;render();break;
    case 'intGo':intervalo();render();break;
    case 'intStop':r._st=null;clearInterval(interval);render();break;
    case 'intMas':r.done=Math.min(p.series,(r.done||0)+1);guarda();render();break;
    case 'intMenos':r.done=Math.max(0,(r.done||0)-1);guarda();render();break;
  }
});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.f&&ses){const p=ses.plan[idx],r=reg(p);r[t.dataset.f]=t.type==='number'?(t.value===''?null:+t.value):t.value;if(r[t.dataset.f]==null||r[t.dataset.f]==='')delete r[t.dataset.f];guarda()}});
function renombrar(dia){const box=document.createElement('div');box.className='ed';box.innerHTML=`<input type="text" id="dRen" value="${esc(dia.nombre)}" style="width:100%"><div class="act"><button class="p" id="dRenOk">Guardar</button></div>`;$('entBody').prepend(box);$('dRen').focus();$('dRenOk').onclick=()=>{dia.nombre=$('dRen').value.trim()||dia.nombre;A.save();pinta()}}
function accionFuera(a,btn){
  const e=E();
  switch(a){
    case 'empezar':empezar(siguiente());break;
    case 'seguir':abrir();break;
    case 'durP':{const box=document.createElement('div');box.className='row';box.style.marginTop='8px';box.innerHTML=`<input type="number" inputmode="numeric" id="durIn" placeholder="Minutos" style="flex:1"><button class="rep" id="durOk">OK</button>`;btn.closest('.card').appendChild(box);$('durIn').focus();$('durOk').onclick=()=>{const v=+$('durIn').value;if(v>=15){durSel=v;pinta()}};break}
    case 'cambiar':detalle=detalle==='cambiar'?null:'cambiar';pinta();break;
    case 'verBl':detalle=detalle==='ver'?null:'ver';pinta();break;
    case 'aplazar':e.sesiones.push({id:bid(),fecha:A.hoy(),diaId:siguiente().id,diaNombre:siguiente().nombre,inicio:new Date().toISOString(),estado:'aplazada',plan:[],reg:{}});A.save();A.flash('Aplazado: seguirá pendiente');pinta();break;
    case 'libre':empezar(null,true);break;
    case 'descanso':e.sesiones.push({id:bid(),fecha:A.hoy(),diaNombre:'Descanso',inicio:new Date().toISOString(),estado:'descanso',plan:[],reg:{}});A.save();A.flash('Día de descanso apuntado');pinta();break;
    case 'objNew':{const o={id:bid(),nombre:'Nuevo objetivo',cat:'General',met:null,uni:'',ini:null,obj:null,act:null,inicio:A.hoy(),fecha:null,prio:'normal',estado:'activo',notas:'',hitos:''};e.objetivos.push(o);edObj=o.id;A.save();pinta();break}
    case 'objOk':{const o=e.objetivos.find(x=>x.id===edObj);['nombre','cat','uni','inicio','fecha'].forEach(k=>o[k]=$('o_'+k).value.trim()||null);['ini','act','obj'].forEach(k=>{const v=$('o_'+k).value;o[k]=v===''?null:+v});o.hitos=$('o_hitos').value;o.notas=$('o_notas').value;o.nombre=o.nombre||'Objetivo';edObj=null;A.save();pinta();break}
    case 'objNo':edObj=null;pinta();break;
    case 'objDel':e.objetivos=e.objetivos.filter(x=>x.id!==edObj);edObj=null;A.save();pinta();break;
    case 'rDup':{const r=JSON.parse(JSON.stringify(rut()));r.id=bid();r.nombre+=' (copia)';r.dias.forEach(d=>{d.id=bid();d.bloques.forEach(b=>b.id=bid())});e.rutinas.push(r);e.activa=r.id;e.seq=0;A.save();pinta();break}
    case 'rNew':{const r={id:bid(),nombre:'Rutina nueva',dias:[{id:bid(),nombre:'Día 1',objetivos:[],bloques:[B('calent','Calentamiento',10,1)]}]};e.rutinas.push(r);e.activa=r.id;e.seq=0;A.save();pinta();break}
    case 'rRen':{const box=document.createElement('div');box.className='ed';box.innerHTML=`<input type="text" id="rRen" value="${esc(rut().nombre)}" style="width:100%"><div class="act"><button class="p" id="rRenOk">Guardar</button></div>`;$('entBody').prepend(box);$('rRenOk').onclick=()=>{rut().nombre=$('rRen').value.trim()||rut().nombre;A.save();pinta()};break}
    case 'rDel':if(btn.dataset.c){e.rutinas=e.rutinas.filter(r=>r.id!==e.activa);e.activa=e.rutinas[0].id;e.seq=0;A.save();pinta()}else{btn.dataset.c=1;btn.textContent='¿Seguro? Toca otra vez'}break;
    case 'dNew':rut().dias.push({id:bid(),nombre:'Día '+(rut().dias.length+1),objetivos:[],bloques:[B('calent','Calentamiento',10,1)]});A.save();pinta();break;
    case 'bOk':{const [dia,i]=findB(edBloque),bl=dia.bloques[i],g=k=>{const el=$('b_'+k);return el?el.value:undefined};
      bl.nombre=g('nombre').trim()||bl.nombre;bl.min=+g('min')||bl.min;bl.prio=Math.min(3,Math.max(1,+g('prio')||bl.prio));bl.obj=g('obj').trim();bl.instr=g('instr').trim();
      ['series','descanso','repsMin','repsMax','peso','trabajo','pausa'].forEach(k=>{const v=g(k);if(v!==undefined)bl[k]=v===''?null:+v});
      if(g('objSets')!==undefined){const s=g('objSets').split(/[\/,\s]+/).map(Number).filter(x=>x>0);bl.objSets=s.length?s:null}
      edBloque=null;A.save();pinta();break}
    case 'bNo':edBloque=null;pinta();break;
    case 'bAct':{const [dia,i]=findB(edBloque);dia.bloques[i].activo=dia.bloques[i].activo===false;A.save();pinta();break}
    case 'bDup':{const [dia,i]=findB(edBloque);const c={...JSON.parse(JSON.stringify(dia.bloques[i])),id:bid()};dia.bloques.splice(i+1,0,c);A.save();pinta();break}
    case 'bDel':{const [dia,i]=findB(edBloque);if(btn.dataset.c){dia.bloques.splice(i,1);edBloque=null;A.save();pinta()}else{btn.dataset.c=1;btn.textContent='¿Seguro?'}break}
    case 'volver':detalle=null;pinta();break;
    case 'sesDel':if(btn.dataset.c){e.sesiones=e.sesiones.filter(s=>s.id!==detalle);detalle=null;A.save();pinta()}else{btn.dataset.c=1;btn.textContent='¿Seguro? Toca otra vez'}break;
    case 'csv':{const rows=[['fecha','sesion','estado','duracion_min','ejercicio','tipo','resultado','nota']];e.sesiones.forEach(s=>{if(!s.plan.length)rows.push([s.fecha,s.diaNombre,s.estado,'','','','',s.nota||'']);s.plan.forEach(p=>rows.push([s.fecha,s.diaNombre,s.estado,s.dur||'',p.nombre,TIPOS[p.tipo],regTxt(p,s.reg[p.id]),(s.reg[p.id]||{}).nota||'']))});
      const csv=rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n');navigator.clipboard.writeText(csv).then(()=>$('entMsg').textContent='Histórico copiado en CSV.',()=>$('entMsg').textContent='No se pudo copiar desde aquí.');break}
    case 'json':navigator.clipboard.writeText(JSON.stringify(e,null,1)).then(()=>$('entMsg').textContent='Copiado en JSON.',()=>$('entMsg').textContent='No se pudo copiar desde aquí.');break;
  }
}

/* ---------- Integración con calendario y revisión ---------- */
window.ENT={toca:()=>{try{const f=fijos();if(!f.length)return null;const hoyS=E().sesiones.some(x=>x.fecha===A.hoy()&&x.estado!=='aplazada'&&x.estado!=='en curso');const sem=hechas().filter(x=>x.fecha>=lunes(A.hoy())&&!x.opcional).length;return{nombre:siguiente().nombre,wd:siguiente().wd,hecho:hoyS,sem,obj:f.length}}catch(x){return null}},
  pinta,
  enCurso:()=>!!(A.S.ent&&enCurso()),
  dots:f=>A.S.ent?A.S.ent.sesiones.filter(s=>s.fecha===f&&s.estado!=='en curso').map(s=>dotCls(s.estado)):[],
  dia:f=>{if(!A.S.ent)return '';const l=A.S.ent.sesiones.filter(s=>s.fecha===f);if(!l.length)return '';return '<div class="sub">Entrenamiento</div>'+l.map(s=>`<div class="ent" data-entses="${s.id}"><div class="k"><span class="dot ${dotCls(s.estado)}"></span> ${estadoTxt(s.estado)}${s.dur&&s.plan.length?' · '+s.dur+' min':''}</div><p>${esc(s.diaNombre||'')}</p>${s.plan.length?`<p class="hint">${s.plan.filter(p=>s.reg[p.id]&&!s.reg[p.id].saltado).length} de ${s.plan.length} ejercicios${s.nota?' · '+esc(s.nota):''}</p>`:''}</div>`).join('')},
  verSesion:id=>{vista='his';detalle=id;pinta()},
  rev:(ini,fin)=>{if(!A.S.ent)return '';const ss=hechas().filter(s=>s.fecha>=ini&&s.fecha<=fin);const mins=ss.reduce((a,s)=>a+(s.dur||0),0),obj=fijos().length,fij=ss.filter(s=>!s.opcional).length;
    const tob=[];ss.forEach(s=>s.plan.forEach(p=>{const r=s.reg[p.id];if(p.tipo==='tobillo'&&r&&!r.saltado)tob.push(r)}));
    const mj=mejoras().filter(m=>m.f>=ini&&m.f<=fin),sg=sugerencias(siguiente()).filter(s=>!s.info);
    return `<h2>Entrenamiento</h2><p><span class="big3">${fij}/${obj}</span> <span class="hint">sesiones${ss.length>fij?' + '+(ss.length-fij)+' opcional':''}</span> &nbsp; <span class="big3">${Math.round(mins/6)/10}</span> <span class="hint">horas</span></p>
    ${mj.length?'<p class="hint">Mejoras: '+mj.map(m=>esc(m.t)).join(' · ')+'</p>':''}
    ${tob.length?`<p class="hint">Tobillo: ${tob.length} sesiones${tob.some(r=>r.inflam==='Sí')?' · hubo inflamación':''}${tob.filter(r=>r.despues!=null).length?' · dolor después medio '+(Math.round(tob.filter(r=>r.despues!=null).reduce((a,r)=>a+ +r.despues,0)/tob.filter(r=>r.despues!=null).length*10)/10):''}</p>`:''}
    ${ss.filter(s=>s.cierre&&s.cierre.trabajar).map(s=>'<p class="hint">Pendiente de trabajar: '+esc(s.cierre.trabajar)+'</p>').join('')}
    ${sg.length?'<p class="hint">Ajustes propuestos para la próxima semana: '+sg.map(s=>esc(s.txt)).join(' ')+'</p>':''}`}
};
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-entses]');if(t){window.A.irEnt(t.dataset.entses)}});
}
setTimeout(()=>{try{A.refresh()}catch(x){}},0);/*fin*/
