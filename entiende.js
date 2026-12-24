/* Entiende una frase dicha tal cual y saca solo lo que importa.
   "crea un recordatorio para hoy a las 19:45 que sea que tengo que sacar las tijeras" →
   {tipo:'Tarea', titulo:'Sacar las tijeras', fecha:'2026-12-24', hora:'19:45', aviso:true}
   Todo pasa en el móvil: ni red ni claves. Pruebas: node pruebas/entiende.test.js */
(root=>{
const DIAS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const NUM={un:1,una:1,uno:1,primero:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintiun:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,'treinta y uno':31};
const N='(?:\\d{1,2}|'+Object.keys(NUM).sort((a,b)=>b.length-a.length).join('|')+')';
const num=s=>/^\d+$/.test(s)?+s:NUM[s];
const MES='(?:'+MESES.join('|')+'|setiembre)',DIA='(?:'+DIAS.join('|')+')';
const CORTE='\u0001'; // marca el hueco de lo que ya se ha extraído
const z=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const mas=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const existe=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getMonth()===m-1&&x.getDate()===d};
// Sin tildes y en minúsculas, letra a letra: mide lo mismo que el original y los cortes coinciden
const plano=s=>[...s].map(c=>{const p=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return p.length===c.length?p:c}).join('');

const PER='(?:\\s+(?:de|por|en)\\s+la\\s+(manana|tarde|noche|madrugada)|\\s+(?:del?|al)\\s+(mediodia)|\\s*([ap])\\.?\\s?m\\b\\.?)';
const HORA='('+N+')(?:\\s*[:.h]\\s*(\\d{2})(?!\\d)|\\s+(y|menos)\\s+(media|cuarto|'+N+'(?!\\s+de\\s+'+MES+')))?(?:\\s*(?:h|hs|horas?)\\b)?(?:\\s+en\\s+punto)?';
const MENU=/\b(cen(a|ar|amos|ita)|copas?|reservar mesa|fiesta|discoteca|concierto)\b/;
const EVENTO='(?:cumple(?:anos)?|reunion|cita|cena|comida|desayuno|merienda|almuerzo|brunch|boda|bautizo|comunion|funeral|entierro|concierto|fiesta|quedada|partido|viaje|vuelo|clase|visita|entrevista|llamada|videollamada|excursion|festival|examen|consulta|aniversario|obra de teatro|curso|taller|escapada)';
const EVVERBO=/^(quedar|quedada|comer|cenar|desayunar|merendar|almorzar|he quedado|hemos quedado)\b/;
const NOINF=/^(bar|lugar|mujer|ayer|taller|alquiler|hogar|mar|par|azucar|lider|mir|dolar|calamar|collar|militar|familiar|popular|escolar)$/;
const esInf=w=>/^[a-z]+(ar|er|ir)(me|te|se|nos|lo|la|los|las|le|les|melo|mela|selo|sela)?$/.test(w)&&!NOINF.test(w);
// "recuérdame que llame a Juan" → "Llamar a Juan"
const SUBJ={llame:'llamar',compre:'comprar',saque:'sacar',vaya:'ir',haga:'hacer',ponga:'poner',pague:'pagar',mande:'mandar',envie:'enviar',escriba:'escribir',recoja:'recoger',lleve:'llevar',coja:'coger',pida:'pedir',mire:'mirar',revise:'revisar',devuelva:'devolver',traiga:'traer',prepare:'preparar',limpie:'limpiar',reserve:'reservar',cancele:'cancelar',renueve:'renovar',tome:'tomar',pase:'pasar',hable:'hablar',conteste:'contestar',termine:'terminar',acabe:'acabar',baje:'bajar',suba:'subir',tire:'tirar',lave:'lavar',riegue:'regar',estudie:'estudiar',lea:'leer',arregle:'arreglar',cambie:'cambiar',busque:'buscar',diga:'decir',de:'dar',salga:'salir',entregue:'entregar',firme:'firmar',imprima:'imprimir',apague:'apagar',encienda:'encender',cierre:'cerrar',abra:'abrir',deje:'dejar',meta:'meter',quite:'quitar',compruebe:'comprobar',felicite:'felicitar',invite:'invitar',avise:'avisar',vea:'ver',pregunte:'preguntar',responda:'responder',descargue:'descargar',vuelva:'volver'};

function entiende(texto,ahora){
  const now=ahora||new Date(),H=ymd(now),hmA=z(now.getHours())+':'+z(now.getMinutes());
  let t=' '+String(texto).normalize('NFC').replace(/[\s\u0001]+/g,' ').trim()+' ',n=plano(t);
  const R={tipo:null,titulo:'',fecha:null,hora:null,fin:null,dias:null,prio:null,aviso:false};
  let orden=false,m;
  const pon=x=>{t=x;n=plano(t)};
  const corta=(i,l)=>pon(t.slice(0,i)+' '+CORTE+' '+t.slice(i+l));
  // Busca en el texto sin tildes; si la función da el visto bueno, quita ese trozo
  const saca=(re,fn)=>{const g=new RegExp(re,'g');let x;while((x=g.exec(n))){if(fn(x)!==false){corta(x.index,x[0].length);return true}if(!x[0].length)g.lastIndex++}return false};
  const B='(?<![\\p{L}\\p{N}#/:.,])',E='(?![\\p{L}\\p{N}/:]|[.,]\\d)';
  const busca=(s,fn)=>saca2(B+s+E,fn);
  function saca2(s,fn){const g=new RegExp(s,'gu');let x;while((x=g.exec(n))){if(fn(x)!==false){corta(x.index,x[0].length);return true}}return false}

  /* ---- Prioridad ---- */
  if(busca('(?:,\\s*)?(?:y\\s+)?(?:que\\s+(?:es|sea)\\s+|es\\s+)?(?:muy\\s+)?(?:con\\s+prioridad\\s+alta|prioridad\\s+alta|(?<=(?:que\\s+es|que\\s+sea|es|es\\s+muy|sea\\s+muy)\\s+)(?:importante|urgente))',()=>true))R.prio='alta';

  if(saca(',\\s*(?:muy\\s+)?(?:importante|urgente)(?=\\s*(?:[,.]|$))',()=>true))R.prio='alta';

  /* ---- Repetición semanal: "todos los martes", "cada lunes y jueves" ---- */
  busca('(?:todos\\s+los|cada)\\s+('+DIA+'s?(?:\\s*(?:,|y|e)\\s*(?:los\\s+)?'+DIA+'s?)*)',x=>{R.dias=[...new Set([...x[1].matchAll(new RegExp(DIA,'g'))].map(d=>DIAS.indexOf(d[0])))]});

  /* ---- Fecha ---- */
  const DS='(?:(?:el|este|proximo|para\\s+el)\\s+)*(?:'+DIA+'\\s*,?\\s+)?(?:(?:el|dia|del?)\\s+)*';
  const proxima=(d,mm)=>{let y=+H.slice(0,4);for(let i=0;i<5;i++,y++)if(existe(y,mm,d)&&y+'-'+z(mm)+'-'+z(d)>=H)return y+'-'+z(mm)+'-'+z(d);return null};
  const pone=f=>{if(!f)return false;R.fecha=f};
  let franja=null;
  const conAnio=(d,mm,y)=>{if(!d||mm<1||mm>12)return null;if(!y)return proxima(d,mm);y=+y;if(y<100)y+=2000;return existe(y,mm,d)?y+'-'+z(mm)+'-'+z(d):null};
  busca(DS+'('+N+')\\s+(?:de\\s+)?('+MES+')(?:\\s+(?:del?\\s+)?(?:ano\\s+)?(20\\d{2}))?',x=>pone(conAnio(num(x[1]),MESES.indexOf(x[2].replace('setiembre','septiembre'))+1,x[3])))
  ||busca(DS+'(\\d{1,2})[/-](\\d{1,2})(?:[/-](20\\d{2}|\\d{2}))?',x=>pone(conAnio(+x[1],+x[2],x[3])))
  ||busca('(?:el\\s+)?(?:dia\\s+)?('+N+')\\s+del\\s+(?:mes\\s+que\\s+viene|proximo\\s+mes)',x=>{const q=new Date(now.getFullYear(),now.getMonth()+1,1);return pone(conAnio(num(x[1]),q.getMonth()+1,q.getFullYear()))})
  ||busca('pasado\\s+manana',()=>pone(mas(H,2)))
  ||busca('(?:dentro\\s+de|en|de\\s+aqui\\s+a)\\s+('+N+')\\s+(dias?|semanas?|mes(?:es)?)',x=>{const k=num(x[1]);if(x[2][0]==='m'){const q=parse(H),d=q.getDate();q.setDate(1);q.setMonth(q.getMonth()+k);q.setDate(Math.min(d,new Date(q.getFullYear(),q.getMonth()+1,0).getDate()));return pone(ymd(q))}return pone(mas(H,k*(x[2][0]==='s'?7:1)))})
  // "el lunes 28", "el día 22", "el 22" (pero no "el 15 aniversario")
  ||busca('(?:el\\s+)?(?:'+DIA+'\\s+(?:dia\\s+)?|dia\\s+|(?<=\\bel\\s+))('+N+')(?!\\s+(?:aniversario|cumple|por\\s+ciento|de\\s+la|y\\s+media|y\\s+cuarto))',x=>{const d=num(x[1]);if(!d||d>31)return false;let y=now.getFullYear(),mm=now.getMonth()+1;if(d<now.getDate())mm++;for(let i=0;i<4;i++,mm++){const a=y+Math.floor((mm-1)/12),b=(mm-1)%12+1;if(existe(a,b,d))return pone(a+'-'+z(b)+'-'+z(d))}return false})
  ||busca('(?:(?:el|este|proximo|para)\\s+)*('+DIA+')(?:\\s+(?:que\\s+viene|proximo))?',x=>{let d=(DIAS.indexOf(x[1])-now.getDay()+7)%7;return pone(mas(H,d||7))})
  ||busca('(?:(?:el|este|proximo)\\s+)*(?:finde|fin\\s+de\\s+semana)(?:\\s+que\\s+viene)?',()=>pone(mas(H,(6-now.getDay()+7)%7)))
  ||busca('(?:la\\s+)?(?:semana\\s+que\\s+viene|proxima\\s+semana)',()=>pone(mas(H,(8-now.getDay())%7||7)))
  ||busca('(?<!(?:la|una|cada|toda\\s+la|media)\\s+)manana',()=>pone(mas(H,1)))
  ||busca('hoy(?:\\s+mismo)?',()=>pone(H))
  ||busca('esta\\s+(manana|tarde|noche)',x=>{franja=x[1];return pone(H)});
  // "…el viernes 25 mañana"/"hoy" repetido no se toca; sí la franja suelta: "mañana por la tarde", "hoy noche"
  const conFecha=!!R.fecha||!!R.dias;

  /* ---- Hora ---- */
  const aHora=(h,mi,sg,ex,per)=>{ // → minutos desde las 0:00, y si la hora dice por sí sola si es mañana o tarde
    h=num(h);let k=0;if(mi!=null)k=+mi;else if(ex)k=(ex==='media'?30:ex==='cuarto'?15:num(ex))*(sg==='menos'?-1:1);
    if(h>24||Math.abs(k)>59)return null;let dudosa=false;
    if(per==='p'||per==='tarde'){if(h<12)h+=12}
    else if(per==='noche'){if(h>=5&&h<12)h+=12;else if(h===12)h=24}
    else if(per==='mediodia'){if(h<5)h+=12}
    else if(per==='a'){if(h===12)h=0}
    else if(per==='madrugada'){if(h===12)h=24}
    else if(!per&&h<=12)dudosa=true;
    return {m:h*60+k,dudosa};
  };
  const txt=x=>{const a=((x%1440)+1440)%1440;return z(Math.floor(a/60))+':'+z(a%60)};
  const fijar=(a,cero)=>{ // resuelve "a las 8" sin decir mañana o tarde
    if(!a)return false;
    if(a.dudosa&&!cero){const h=Math.floor(a.m/60);
      if(h<12&&h>0){
        if(franja==='tarde'||(franja==='noche'&&h>=5))a.m+=720;
        else if(franja==='manana');
        else if(h<7)a.m+=720;                                   // nadie queda a las 4 de la madrugada
        else if(MENU.test(n))a.m+=720;                          // cena a las 9
        else if((!R.fecha||R.fecha===H)&&!R.dias&&txt(a.m)<=hmA)a.m+=720; // hoy a las 8, y ya son las 10
      }}
    R.hora=txt(a.m);R._sig=a.m>=1440;return true};
  // franja suelta: "por la tarde", "de la noche" sin número delante
  const leeFranja=()=>busca('(?<!\\d\\s)(?:por|a)\\s+la\\s+(manana|tarde|noche)',x=>{if(!conFecha&&!/^\s*por/.test(x[0]))return false;franja=x[1]});
  const P=x=>x||'';
  const PRE='(?:sobre|hacia|para|desde|a|de|entre|a\\s+eso\\s+de|a\\s+partir\\s+de)\\s+las?\\s+';
  if(!busca('(?:de|desde|entre)\\s+(?:las?\\s+)?'+HORA+PER+'?\\s+(?:a|hasta|y)\\s+(?:las?\\s+)?'+HORA+PER+'?',x=>{
      const p2=x[12]||x[13]||x[14],p1=x[5]||x[6]||x[7]||p2,con=/\blas?\b/.test(x[0])||x[2]||x[9]||p2||(conFecha&&/^de/.test(x[0])&&!/^\s+(?:personas?|euros?|kilos?|litros?|anos?|minutos?|dias?|horas?|semanas?|veces)/.test(n.slice(x.index+x[0].length)));if(!con)return false;
      let a=aHora(x[1],x[2],x[3],x[4],p1),b=aHora(x[8],x[9],x[10],x[11],p2);if(!a||!b)return false;
      if(x[5]===undefined&&x[6]===undefined&&x[7]===undefined&&p2&&a.m>=b.m){const q=aHora(x[1],x[2],x[3],x[4],'a');if(q)a=q} // de 11 a 1 de la tarde
      if(!fijar(a,/^0/.test(x[1])))return false;const i=+R.hora.slice(0,2)*60+ +R.hora.slice(3);let f=b.m;while(f<=i&&b.dudosa)f+=720;if(f>i&&f<1440)R.fin=txt(f)}))
  {
    if(leeFranja());
    busca('(?:'+PRE+'|a\\s+las?\\s+|las?\\s+(?=[^,]*\\bde\\s+la\\s+(?:manana|tarde|noche|madrugada)))'+HORA+PER+'?',x=>{if(/^las?\s/.test(x[0])&&!(x[5]||x[6]||x[7]))return false;return fijar(aHora(x[1],x[2],x[3],x[4],x[5]||x[6]||x[7]),/^0/.test(x[1]))})
    ||busca('(\\d{1,2})(?::(\\d{2})|h(\\d{2})?)(?:\\s*h(?:oras)?\\b)?'+PER+'?',x=>{if(/h$/.test(x[0])&&!x[2]&&+x[1]<13)return false;return fijar(aHora(x[1],x[2]||x[3]||0,null,null,x[4]||x[5]||x[6]),/^0/.test(x[1]))})
    ||busca('('+N+')(?:\\s+(y|menos)\\s+(media|cuarto|'+N+'))?'+PER,x=>fijar(aHora(x[1],null,x[2],x[3],x[4]||x[5]||x[6])))
    ||busca('al?\\s+mediodia',()=>{R.hora='14:00'})
    ||busca('a\\s+medianoche',()=>{R.hora='00:00';R._sig=true})
    ||busca('(?:dentro\\s+de|en|de\\s+aqui\\s+a)\\s+(?:(media)\\s+hora|('+N+')\\s+(minutos?|min|horas?)(\\s+y\\s+media)?)',x=>{
      const k=x[1]?30:num(x[2])*(x[3][0]==='h'?60:1)+(x[4]?30:0),d=new Date(now.getTime()+k*6e4);R.hora=z(d.getHours())+':'+z(d.getMinutes());R.fecha=ymd(d);R._sig=false});
  }
  if(R._sig&&!R.dias)R.fecha=mas(R.fecha||H,1); // las 12 de la noche del jueves ya son del viernes
  delete R._sig;
  if(R.hora&&!R.fecha&&!R.dias)R.fecha=R.hora>hmA?H:mas(H,1); // hora suelta: hoy, o mañana si ya ha pasado
  if(R.dias){for(let i=0;i<7;i++){const f=mas(H,i);if(R.dias.includes(parse(f).getDay())){R.fecha=f;break}}}

  /* ---- Limpiar los restos alrededor de los huecos ---- */
  const G='(?:[\\s,;:.]|'+CORTE+')';
  const colas=new RegExp('(?:[\\s,;:(]|(?<=[\\s'+CORTE+'])(?:que\\s+(?:sea|es|seria)|sera|es|sea|para|con\\s+fecha|fecha|hora|dia|el|la|los|las|a|al|de|del|en|por|y|que|sobre|hasta|desde|empieza|empezando))+(?='+G+'*'+CORTE+')','u');
  for(let i=0;i<8&&(m=colas.exec(n))&&m[0].trim();i++)pon(t.slice(0,m.index)+' '+t.slice(m.index+m[0].length));

  /* ---- La orden: "crea un evento que sea…", "recuérdame que…" ---- */
  const quita=s=>{const x=new RegExp('^'+G+'*(?:'+s+')(?![\\p{L}\\p{N}])'+G+'*','u').exec(n);if(!x)return null;pon(' '+t.slice(x[0].length));return x};
  const mira=s=>new RegExp('^'+G+'*(?:'+s+')(?![\\p{L}\\p{N}])','u').exec(n);
  const MULE='oye|hola|vale|venga|eh+|ehm+|mmm+|em+|a\\s+ver|bueno|pues|por\\s+favor|porfa|mira|escucha|oye\\s+trece|cerebro|claude';
  const DILO='(?:(?:quiero|necesito|me\\s+gustaria|puedes|podrias|quisiera)\\s+(?:que\\s+)?(?:me\\s+)?)?';
  const V1='crea|cree|crees|crear|pon|ponga|pongas|poner|mete|metas|meter|haz|hagas|hacer|genera|generes|generar|programa|programes|programar|guarda|guardes|guardar|abre|registra|registrar',V2='apunta|apuntes|apuntar|anota|anotes|anotar|anade|anadas|anadir|agrega|agregues|agregar|agenda|agendes|agendar';
  const V1E=V1.replace('haz|hagas|hacer|',''); // "quiero hacer un viaje" no es una orden
  const CL='(?:me|nos|la|lo|mela|melo)?',ART='(?:(?:un|una|el|la|otro|otra|nuevo|nueva|mi|unos|unas)\\s+)*';
  const TIPO='evento|tarea|recordatorio|aviso|alarma|nota|aprendizaje|momento';
  const mule=()=>{while(quita(MULE));};
  mule();
  const pideTipo=DILO+'(?:(?:'+V1+'|'+V2+')'+CL+'\\s+)?(?:(?:en\\s+el\\s+calendario|a\\s+la\\s+lista)\\s+)?'+ART+'(?:nuev[oa]\\s+)?('+TIPO+')(?:\\s+(?:nuev[oa]|(importante|urgente)))?';
  if(m=quita(pideTipo)){
    orden=true;if(m[2])R.prio='alta';
    R.tipo={evento:'Evento',tarea:'Tarea',recordatorio:'Tarea',aviso:'Tarea',alarma:'Tarea',nota:'Nota',aprendizaje:'Aprendizaje',momento:'Momento'}[m[1]];
    if(/recordatorio|aviso|alarma/.test(m[1]))R.aviso=true;
  }else if(quita(DILO+'(?:recuerda|recuerde|recuerdes|recordar|avisa|avise|avises|avisar)'+CL)||quita('acuerdate|acordarme|(?:que\\s+)?no\\s+(?:se\\s+)?(?:me\\s+)?(?:olvides?|olvide|olvidar|dejes)(?:me)?')){orden=true;R.tipo='Tarea';R.aviso=true}
  else if(mira(DILO+'(?:'+V1E+'|'+V2+')'+CL+'\\s+'+ART+EVENTO)){quita(DILO+'(?:'+V1+'|'+V2+')'+CL+'(?:\\s+(?:un|una|otro|otra|el|la))?');orden=true;R.tipo='Evento'}
  else if(quita(DILO+'(?:'+V1E+'|'+V2+')'+CL+'\\s+(?:en\\s+(?:el|mi)\\s+calendario|en\\s+la\\s+agenda)')){orden=true;R.tipo='Evento'}
  else if(quita(DILO+'(?:'+V2+')'+CL)){orden=true}
  // lo que une la orden con lo que de verdad hay que apuntar
  const DEBER='(?:yo\\s+)?(?:tengo|tenemos|tendre|tendria|hay)\\s+que|(?:he|hemos)\\s+de|debo|deberia|necesito(?=\\s+\\p{L}+[aei]r)|(?:me\\s+)?toca(?=\\s+\\p{L}+[aei]r)';
  const NEXO='(?:y\\s+)?(?:que\\s+)?(?:sea|es|seria|se\\s+llame|se\\s+titule|diga|ponga|pone)(?:\\s+(?:el|la)(?=\\s+'+EVENTO+'))?|(?:que\\s+)?(?:llamad[oa]|titulad[oa])|con\\s+(?:el\\s+)?(?:titulo|nombre|texto)(?:\\s+de)?|para|de|sobre|que|en\\s+(?:el|la)\\s+que|donde|a\\s+la\\s+lista|en\\s+el\\s+calendario|(?:para\\s+)?(?:recordarme|acordarme|no\\s+olvidarme)(?:\\s+de)?';
  let deber=false;
  const nexos=()=>{for(let i=0;i<8;i++){if(quita(DEBER)){deber=true;continue}if(orden&&(quita(NEXO)||quita(MULE)))continue;break}};
  nexos();
  if(!orden&&!deber&&(R.fecha||R.hora)&&mira('que\\s+(?:'+DEBER+')')){quita('que');nexos()}
  if(R.aviso)quita('(?:tengo|tenemos)(?=\\s+(?!que)\\p{L})'); // "recuérdame que tengo dentista"
  if(deber&&!R.tipo)R.tipo='Tarea';

  /* ---- Título ---- */
  let s=t.replace(new RegExp(CORTE,'g'),' ').replace(/\s+/g,' ').replace(/\s+([,.;:!?])/g,'$1').replace(/([,;:])(?=[,;:.])/g,'').trim();
  const cola=/(?:[\s,.;:]+(?:por favor|porfa|gracias|vale|ok|y ya está|y ya esta|ya está|ya esta|nada más|nada mas|y nada más))+[\s,.;:]*$/i;
  s=s.replace(cola,'').replace(/^[\s,.;:\-–]+|[\s,;:.\-–]+$/g,'');
  const w0=plano(s).split(/[^a-z]+/)[0]||'';
  if((orden||deber)&&R.tipo!=='Nota'&&R.tipo!=='Aprendizaje'&&R.tipo!=='Momento'){
    if((R.aviso||deber)&&SUBJ[w0]&&w0!=='de')s=SUBJ[w0]+s.slice(w0.length);
    if(R.tipo==='Evento')s=s.replace(new RegExp('^(?:el|la|un|una)\\s+(?='+EVENTO.replace('cumple(?:anos)?','cumple(?:años|anos)?').replace(/ion\b/g,'i[oó]n')+')','i'),'');
  }
  R.titulo=s.replace(/^\p{L}/u,c=>c.toUpperCase());

  /* ---- Tipo si no lo ha dicho ---- */
  const p=plano(s),inf=esInf(p.split(/[^a-z]+/)[0]||'');
  const relato=!orden&&!deber&&!EVVERBO.test(p)&&/\b(?:he|hemos|ha|han|habia)\s+(?:\p{L}+(?:ado|ido)|hecho|visto|puesto|dicho|escrito|vuelto|roto|abierto|muerto)\b|\b(?:fui|estuve|fuimos|estuvimos|ayer|anoche)\b|^son\b/u.test(p);
  if(!R.tipo){
    if(relato)R.fecha=R.hora=R.fin=R.dias=null; // "hoy he comido fatal" es algo que cuentas, no algo que hacer
    else if(R.dias)R.tipo='Evento';
    else if(R.fecha&&(EVVERBO.test(p)||new RegExp('^(?:(?:el|la|un|una)\\s+)?'+EVENTO+'\\b').test(p)))R.tipo='Evento';
    else if(orden&&inf)R.tipo='Tarea';
    else if(R.hora)R.tipo=inf?'Tarea':'Evento';
    else if(R.fecha)R.tipo='Tarea';
  }
  if(!R.tipo)R.titulo=String(texto).trim(); // sin sugerencia, el texto se queda como está
  R.orden=orden||deber;
  return R;
}
root.ENTIENDE=entiende;
if(typeof module!=='undefined')module.exports=entiende;
})(typeof window!=='undefined'?window:globalThis);
