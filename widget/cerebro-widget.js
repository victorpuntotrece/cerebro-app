// Segundo cerebro · widget para Scriptable
// Pantalla de bloqueo: rectangular (lo siguiente que toca), en línea (encima de la hora) y circular (cuántas quedan).
// Pantalla de inicio: mediano (el hueco de Calendar + Recordatorios), grande y pequeño.
// La primera vez, ejecútalo dentro de Scriptable: te pide la clave de GitHub y la guarda en el llavero del iPhone.
const REPO = 'victorpuntotrece/cerebro-datos';
const APP = 'webapp://victorpuntotrece.github.io/cerebro-app/'; // abre la app instalada; con https:// abriría Safari, que no tiene tus datos
const KEY = 'cerebro-token';

const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = f => { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (f, n) => { const d = parse(f); d.setDate(d.getDate() + n); return ymd(d); };
const now = new Date(), hoy = ymd(now), ahora = pad(now.getHours()) + ':' + pad(now.getMinutes());
const DIAS = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
const fam = config.widgetFamily || 'accessoryRectangular';
const bloqueo = fam.startsWith('accessory');

// ---- datos: GitHub y, si falla, la última copia guardada en el móvil ----
let S = null, err = null;
const fm = FileManager.local(), cache = fm.joinPath(fm.cacheDirectory(), 'cerebro-estado.json');
async function pideClave() {
  const a = new Alert(); a.title = 'Clave de GitHub'; a.message = 'Pega la clave de solo lectura de cerebro-datos. Se guarda en el llavero de este iPhone.';
  a.addSecureTextField('github_pat_…'); a.addAction('Guardar'); a.addCancelAction('Cancelar');
  if (await a.present() === -1) return;
  const t = a.textFieldValue(0).trim(); if (t) Keychain.set(KEY, t);
}
async function baja() {
  const r = new Request(`https://api.github.com/repos/${REPO}/contents/datos/estado.json`);
  r.headers = { Authorization: 'Bearer ' + Keychain.get(KEY), Accept: 'application/vnd.github.raw' };
  r.timeoutInterval = 15;
  const t = await r.loadString(), c = r.response.statusCode;
  if (c === 401 || c === 404) throw new Error('La clave no vale');
  if (c !== 200) throw new Error('GitHub ' + c);
  const j = JSON.parse(t); fm.writeString(cache, t); return j;
}
try {
  if (config.runsInApp && !Keychain.contains(KEY)) await pideClave();
  if (!Keychain.contains(KEY)) throw new Error('Falta la clave');
  try { S = await baja(); }
  catch (e) { if (!config.runsInApp || e.message !== 'La clave no vale') throw e; await pideClave(); S = await baja(); }
} catch (e) {
  err = e.message;
  try { if (fm.fileExists(cache)) S = JSON.parse(fm.readString(cache)); } catch (x) {}
}

// ---- lo que toca: las mismas reglas que la pantalla Hoy de la app ----
const limpia = t => String(t).replace(/#[\p{L}\p{N}_-]+/gu, '').replace(/\s+/g, ' ').trim() || String(t);
const hechasEnt = () => ((S.ent || {}).sesiones || []).filter(x => x.estado === 'completa' || x.estado === 'parcial');
const evOk = (f, e) => !!(((S.d || {})[f] || {}).evOk || {})[e.id] || (e.ent && hechasEnt().some(x => x.fecha === f));
const evDe = f => { const w = parse(f).getDay(); return (S.ev || []).map(e => e.mod && e.mod[f] ? { ...e, ...e.mod[f] } : e)
  .filter(e => (e.f === f || (e.dias && e.dias.includes(w) && (!e.desde || f >= e.desde))) && !(e.excl || []).includes(f)); };
function entrenoToca() { // igual que ENT.toca() de la app
  const E = S.ent; if (!E || !(E.rutinas || []).length) return null;
  const r = E.rutinas.find(x => x.id === E.activa) || E.rutinas[0], fijos = r.dias.filter(d => !d.opcional); if (!fijos.length) return null;
  const w = now.getDay(), lun = addD(hoy, -((w + 6) % 7)), H = hechasEnt();
  const ult = H.filter(x => fijos.some(d => d.id === x.diaId)).sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)))[0];
  const sig = fijos.find(d => d.wd === w && !H.some(x => x.diaId === d.id && x.fecha >= lun)) || fijos[(ult ? fijos.findIndex(d => d.id === ult.diaId) + 1 : 0) % fijos.length];
  return { nombre: sig.nombre, wd: sig.wd, hecho: E.sesiones.some(x => x.fecha === hoy && x.estado !== 'aplazada'), sem: H.filter(x => x.fecha >= lun && !x.opcional).length, obj: fijos.length };
}
// Cada fila: h = hora (o ''), t = texto, m = detalle, ic, rojo, pasado (evento que ya terminó sin marcar)
function loDeHoy() {
  const con = [], sin = [], w = now.getDay(), tc = entrenoToca(), evs = evDe(hoy), evEnt = evs.find(e => e.ent);
  const pon = f => (f.h ? con : sin).push(f);
  const fin = e => e.fin && e.fin > e.ini ? e.fin : e.fin ? '24:00' : pad(Math.min(24, +e.ini.slice(0, 2) + 1)) + e.ini.slice(2);
  const deEv = (e, t) => ({ ic: '◷', h: e.ini || '', t, m: e.ini ? e.ini + (e.fin ? '–' + e.fin : '') : 'todo el día', pasado: !!e.ini && fin(e) <= ahora });
  evs.filter(e => (!e.ent || !tc || tc.hecho) && !evOk(hoy, e)).forEach(e => pon(deEv(e, e.t)));
  if (tc && !tc.hecho && tc.sem < tc.obj && (evEnt || tc.wd === w || tc.wd == null)) {
    const n = tc.nombre.split('·')[0].trim();
    pon(evEnt ? deEv(evEnt, evEnt.t + ' · ' + n) : { ic: '◷', h: '', t: 'Entreno · ' + n, m: tc.sem + '/' + tc.obj });
  }
  const pend = (S.e || []).filter(e => e.tipo === 'Tarea' && !e.hecha);
  const venc = e => e.vence && e.vence < hoy, alta = e => e.prio === 'alta';
  const olvidadas = pend.filter(e => !e.vence && !alta(e) && e.fecha <= addD(hoy, -5)).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 2);
  pend.filter(e => venc(e) || e.vence === hoy || (alta(e) && !e.vence))
    .sort((a, b) => alta(b) - alta(a) || (a.vence || '9').localeCompare(b.vence || '9'))
    .forEach(e => { const tarde = !!venc(e) || (e.vence === hoy && !!e.hora && e.hora < ahora);
      pon({ ic: tarde ? '!' : alta(e) ? '★' : '○', h: tarde ? '' : e.vence === hoy && e.hora || '', t: limpia(e.texto), m: venc(e) ? 'vencida' : e.vence === hoy ? e.hora || 'hoy' : '', rojo: tarde }); });
  (S.hab || []).filter(h => (!h.n || (hoy >= h.desde && hoy <= addD(h.desde, h.n - 1))) && (!h.dias || !h.dias.length || h.dias.includes(w)))
    .forEach(h => { if (!(((S.d || {})[hoy] || {}).hab || {})[h.id]) sin.push({ ic: '○', h: '', t: h.t, m: 'hábito' }); });
  olvidadas.forEach(e => sin.push({ ic: '○', h: '', t: limpia(e.texto), m: 'olvidada' }));
  const filas = [...con.sort((a, b) => a.h.localeCompare(b.h)), ...sin];
  return [...filas.filter(f => !f.pasado), ...filas.filter(f => f.pasado)];
}
function loProximo() { // con el día limpio: lo primero que venga en los próximos 7 días
  for (let n = 1; n <= 7; n++) {
    const f = addD(hoy, n), L = [...evDe(f).map(e => ({ h: e.ini || '', t: e.t })), ...(S.e || []).filter(e => e.tipo === 'Tarea' && !e.hecha && e.vence === f).map(e => ({ h: e.hora || '', t: limpia(e.texto) }))];
    if (L.length) { const x = L.sort((a, b) => (a.h || '99').localeCompare(b.h || '99'))[0], d = DIAS[parse(f).getDay()]; return (n === 1 ? 'Mañana' : d[0] + d.slice(1, 3).toLowerCase()) + (x.h ? ' ' + x.h : '') + ' ' + x.t; }
  }
  return '';
}
const filas = S ? loDeHoy() : [];
const porHacer = filas.filter(f => !f.pasado), pend = porHacer.length;
const D = (S && S.d && S.d[hoy]) || {};
const w = now.getDay();
const eventos = S ? evDe(hoy) : [];
const habitos = !S ? [] : (S.hab || []).filter(h => (!h.n || (hoy >= h.desde && hoy <= addD(h.desde, h.n - 1))) && (!h.dias || !h.dias.length || h.dias.includes(w))).map(h => ({ t: h.t, ok: !!(D.hab || {})[h.id] }));

// ---- entreno y dinero ----
let ent = null;
const tc = S && entrenoToca();
if (tc) ent = { nombre: tc.nombre.split('·')[0].trim(), detalle: (tc.nombre.split('·')[1] || '').trim(), sem: tc.sem, obj: tc.obj, hoyHecho: tc.hecho, evento: eventos.find(e => e.ent) };
let din = null;
if (S && S.din) {
  const M = S.din, mes = hoy.slice(0, 7);
  const ocio = (M.gastos || []).filter(g => (g.fecha || '').slice(0, 7) === mes && g.cat === 'Ocio').reduce((a, g) => a + +g.cant, 0);
  const pres = (M.presu || {}).Ocio;
  const tot = (M.huchas || []).reduce((a, h) => a + (+h.saldo0 || 0) + (h.movs || []).reduce((b, x) => b + +x.cant, 0)
    + (M.fijos || []).filter(f => f.hucha === h.id).reduce((b, f) => b + Object.keys(M.pagados || {}).filter(m => M.pagados[m][f.id]).length * +f.cant, 0), 0);
  const debes = (M.deudas || []).filter(d => !d.saldada && d.dir === 'debo').reduce((a, d) => a + +d.cant, 0);
  const tedeben = (M.deudas || []).filter(d => !d.saldada && d.dir !== 'debo').reduce((a, d) => a + +d.cant, 0);
  din = { ocio, pres, tot, debes, tedeben };
}

// ---- estilo ----
const INK = Color.dynamic(new Color('#1d1d1f'), new Color('#f5f5f7'));
const MUT = Color.dynamic(new Color('#6e6e73'), new Color('#a1a1a6'));
const BLUE = Color.dynamic(new Color('#0071e3'), new Color('#2997ff'));
const RED = Color.dynamic(new Color('#d70015'), new Color('#ff6961'));
const GREEN = Color.dynamic(new Color('#1e7b34'), new Color('#30d158'));
const BG = Color.dynamic(new Color('#ffffff'), new Color('#1c1c1e'));
const TILE = Color.dynamic(new Color('#f2f2f7'), new Color('#2c2c2e'));
const eur = n => (Math.round(n * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 0 }) + ' €';
function txt(st, t, font, color, lines) { const x = st.addText(String(t)); x.font = font; x.textColor = color; if (lines) x.lineLimit = lines; return x; }
function fila(st, f, size) {
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 7;
  const i = r.addText(f.ic); i.font = Font.semiboldSystemFont(size); i.textColor = f.rojo ? RED : BLUE;
  txt(r, f.t, Font.mediumSystemFont(size), f.pasado ? MUT : INK, 1);
  r.addSpacer(4);
  if (f.m) txt(r, f.m, Font.systemFont(size - 2), f.rojo ? RED : MUT, 1);
}
function tile(st, titulo, grande, colorG, lineas) {
  const t = st.addStack(); t.layoutVertically(); t.backgroundColor = TILE; t.cornerRadius = 16; t.setPadding(10, 12, 10, 12); t.size = new Size(0, 92);
  txt(t, titulo, Font.semiboldSystemFont(11), MUT, 1); t.addSpacer(2);
  const g = txt(t, grande, Font.boldSystemFont(20), colorG, 1); g.minimumScaleFactor = 0.6;
  t.addSpacer();
  lineas.forEach(([l, c]) => txt(t, l, Font.systemFont(11), c || MUT, 1));
  const h = t.addStack(); h.addSpacer();
  return t;
}

// ---- pantalla de bloqueo ---- (iOS la pinta en un solo color: manda el tamaño y el grosor)
function pintaBloqueo() {
  const corto = f => (f.h ? f.h + ' ' : f.ic === '!' ? '! ' : f.ic === '★' ? '★ ' : '') + f.t;
  // con la clave caducada se avisa aunque haya copia guardada: si no, se quedaría parado en un día viejo sin decir nada
  const aviso = err === 'La clave no vale' ? 'Clave caducada: abre Scriptable' : S ? '' : err === 'Falta la clave' ? 'Ejecuta el script en Scriptable' : 'Sin conexión';
  if (fam === 'accessoryInline') { W.addText(aviso || (pend ? corto(porHacer[0]) : 'Todo hecho ✓')); return; }
  if (fam === 'accessoryCircular') {
    W.addAccessoryWidgetBackground = true;
    const n = W.addText(aviso ? '–' : pend ? String(pend) : '✓'); n.font = Font.boldSystemFont(24); n.centerAlignText();
    if (pend && !aviso) { const p = W.addText('hoy'); p.font = Font.systemFont(11); p.centerAlignText(); }
    return;
  }
  const lin = (t, b) => { const x = W.addText(t); x.font = b ? Font.semiboldSystemFont(15) : Font.systemFont(14); x.lineLimit = 1; };
  if (aviso) { lin('Cerebro', true); lin(aviso); }
  else if (!pend) { const p = loProximo(); lin('Hoy, todo hecho ✓', true); if (p) lin(p); }
  else {
    lin(corto(porHacer[0]), true);
    porHacer.slice(1, pend > 3 ? 2 : 3).forEach(f => lin(corto(f)));
    if (pend > 3) lin('+' + (pend - 2) + ' más');
  }
  W.addSpacer();
}

const W = new ListWidget();
if (!bloqueo) W.backgroundColor = BG; W.url = APP;
W.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

if (bloqueo) pintaBloqueo();
else if (!S) { txt(W, err === 'Falta la clave' ? 'Abre Scriptable y ejecuta el script una vez' : err === 'La clave no vale' ? 'La clave de GitHub no vale. Ejecuta el script en Scriptable' : 'Sin conexión con GitHub', Font.mediumSystemFont(14), MUT); }
else if (fam === 'small') {
  W.setPadding(14, 16, 14, 16);
  txt(W, DIAS[w], Font.semiboldSystemFont(12), RED); txt(W, now.getDate(), Font.lightSystemFont(40), INK);
  txt(W, pend ? pend + (pend === 1 ? ' pendiente' : ' pendientes') : 'Todo al día', Font.mediumSystemFont(13), pend ? BLUE : MUT);
  W.addSpacer(); if (filas[0]) fila(W, filas[0], 12);
}
else if (fam === 'medium') {
  W.setPadding(14, 14, 14, 16);
  const row = W.addStack(); row.spacing = 14;
  // columna izquierda: fecha, pendientes, entreno y ocio
  const L = row.addStack(); L.layoutVertically(); L.size = new Size(96, 0);
  txt(L, DIAS[w], Font.semiboldSystemFont(11), RED);
  txt(L, now.getDate(), Font.lightSystemFont(36), INK);
  txt(L, pend ? pend + (pend === 1 ? ' pendiente' : ' pendientes') : 'Todo al día', Font.semiboldSystemFont(12), pend ? BLUE : GREEN, 1);
  L.addSpacer();
  if (ent) txt(L, ent.hoyHecho ? '🧗 Hecho ✓' : '🧗 ' + ent.nombre + ' · ' + ent.sem + '/' + ent.obj, Font.systemFont(11), ent.hoyHecho ? GREEN : MUT, 1);
  if (din && din.pres != null) txt(L, '💶 Ocio ' + eur(din.pres - din.ocio), Font.systemFont(11), din.ocio > din.pres ? RED : MUT, 1);
  // columna derecha: lo de hoy
  const R = row.addStack(); R.layoutVertically(); R.spacing = 8;
  const max = 4, ls = filas.length > max ? filas.slice(0, max - 1) : filas;
  ls.forEach(f => fila(R, f, 14));
  if (filas.length > max) txt(R, '+' + (filas.length - max + 1) + ' más en la app', Font.systemFont(12), MUT);
  if (!filas.length) txt(R, 'Nada urgente hoy 🙌', Font.mediumSystemFont(14), MUT);
  R.addSpacer();
}
else {
  const large = fam === 'large' || fam === 'extraLarge';
  W.setPadding(16, 16, 16, 16);
  // cabecera: fecha + resumen
  const top = W.addStack(); top.centerAlignContent();
  const L = top.addStack(); L.layoutVertically();
  txt(L, DIAS[w], Font.semiboldSystemFont(12), RED);
  txt(L, now.getDate() + ' ' + ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][now.getMonth()], Font.boldSystemFont(large ? 28 : 22), INK);
  top.addSpacer();
  const Rr = top.addStack(); Rr.layoutVertically();
  const p = txt(Rr, pend ? pend + (pend === 1 ? ' pendiente' : ' pendientes') : 'Todo al día', Font.semiboldSystemFont(14), pend ? BLUE : GREEN); p.rightAlignText();
  const hh = habitos.length ? habitos.filter(h => h.ok).length + '/' + habitos.length + ' hábitos' : '';
  if (hh) { const x = txt(Rr, hh, Font.systemFont(12), MUT); x.rightAlignText(); }
  W.addSpacer(large ? 12 : 8);
  // lista del día
  const max = large ? 5 : 3;
  const lista = W.addStack(); lista.layoutVertically(); lista.spacing = large ? 9 : 6;
  filas.slice(0, max).forEach(f => fila(lista, f, large ? 15 : 14));
  if (filas.length > max) txt(lista, '+' + (filas.length - max) + ' más en la app', Font.systemFont(12), MUT);
  if (!filas.length) txt(lista, 'Nada urgente hoy 🙌', Font.mediumSystemFont(15), MUT);
  W.addSpacer();
  if (large) {
    const fila2 = W.addStack(); fila2.spacing = 10;
    if (ent) tile(fila2, '🧗 ENTRENO', ent.hoyHecho ? 'Hecho hoy ✓' : ent.nombre, ent.hoyHecho ? GREEN : INK,
      [[ent.evento ? (ent.evento.ini || '') + (ent.evento.fin ? '–' + ent.evento.fin : '') + ' · hoy' : ent.detalle, ent.evento ? BLUE : MUT], [ent.sem + ' de ' + ent.obj + ' esta semana']]);
    if (din) tile(fila2, '💶 OCIO ESTE MES', din.pres ? eur(din.pres - din.ocio) : eur(din.ocio), din.pres && din.ocio > din.pres ? RED : INK,
      [[din.pres ? 'te quedan de ' + eur(din.pres) : 'gastado'], ['Huchas ' + eur(din.tot), BLUE]].concat(din.debes || din.tedeben ? [[(din.tedeben ? 'Te deben ' + eur(din.tedeben) : '') + (din.debes && din.tedeben ? ' · ' : '') + (din.debes ? 'Debes ' + eur(din.debes) : '')]] : []));
  }
}
if (err && S && !bloqueo) { W.addSpacer(2); const e = W.addText('sin actualizar'); e.font = Font.systemFont(9); e.textColor = MUT; }

if (config.runsInWidget) Script.setWidget(W); else await W.presentAccessoryRectangular();
Script.complete();
