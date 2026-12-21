// Segundo cerebro · widget para Scriptable
// Pensado para el tamaño MEDIANO (el hueco de Calendar + Recordatorios). Grande y pequeño también funcionan.
// La primera vez, ejecútalo dentro de Scriptable: te pide la clave de GitHub y la guarda en el llavero del iPhone.
const REPO = 'victorpuntotrece/cerebro-datos';
const APP = 'https://victorpuntotrece.github.io/cerebro-app/';
const KEY = 'cerebro-token';

if (!Keychain.contains(KEY) || (config.runsInApp && args.queryParameters.reset)) {
  if (!config.runsInApp) { const w = msg('Abre Scriptable y ejecuta el script una vez'); Script.setWidget(w); Script.complete(); return; }
  const a = new Alert(); a.title = 'Clave de GitHub'; a.message = 'Pega la misma clave que usas en la app (solo cerebro-datos).';
  a.addSecureTextField('github_pat_…'); a.addAction('Guardar'); a.addCancelAction('Cancelar');
  if (await a.present() === -1) return;
  Keychain.set(KEY, a.textFieldValue(0).trim());
}

const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const now = new Date(), hoy = ymd(now), ahora = pad(now.getHours()) + ':' + pad(now.getMinutes());
const DIAS = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
const fam = config.widgetFamily || 'medium';

let S = null, err = null;
const fm = FileManager.local(), cache = fm.joinPath(fm.cacheDirectory(), 'cerebro-estado.json');
try {
  const r = new Request(`https://api.github.com/repos/${REPO}/contents/datos/estado.json`);
  r.headers = { Authorization: 'Bearer ' + Keychain.get(KEY), Accept: 'application/vnd.github.raw' };
  const txt = await r.loadString();
  if (r.response.statusCode !== 200) throw new Error('GitHub ' + r.response.statusCode);
  S = JSON.parse(txt); fm.writeString(cache, txt);
} catch (e) { err = e.message; if (fm.fileExists(cache)) S = JSON.parse(fm.readString(cache)); }

// ---- datos del día ----
const D = (S && S.d && S.d[hoy]) || {};
const w = now.getDay();
const eventos = !S ? [] : (S.ev || []).filter(e => (e.f ? e.f === hoy : (e.dias || []).includes(w) && (!e.desde || e.desde <= hoy)) && !(e.excl || []).includes(hoy))
  .sort((a, b) => (a.ini || '').localeCompare(b.ini || ''));
const habitos = !S ? [] : (S.hab || []).filter(h => !h.dias || !h.dias.length || h.dias.includes(w)).map(h => ({ t: h.t, ok: !!(D.hab || {})[h.id] }));
const tareas = !S ? [] : (S.e || []).filter(e => e.tipo === 'Tarea' && !e.hecha);
const urgentes = tareas.filter(e => e.prio === 'alta' || (e.vence && e.vence <= hoy))
  .sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9') || (a.hora || '').localeCompare(b.hora || ''));
const limpia = t => String(t).replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();

const filas = [];
eventos.forEach(e => filas.push({ ic: '◷', t: e.t, m: (e.ini || '') + (e.fin ? '–' + e.fin : ''), pasado: e.fin && e.fin < ahora }));
habitos.filter(h => !h.ok).forEach(h => filas.push({ ic: '○', t: h.t, m: 'hábito' }));
urgentes.forEach(e => filas.push({ ic: e.vence && e.vence < hoy ? '!' : e.prio === 'alta' ? '★' : '○', t: limpia(e.texto), m: e.vence && e.vence < hoy ? 'vencida' : (e.hora || (e.vence === hoy ? 'hoy' : '')), rojo: e.vence && e.vence < hoy }));
const pend = habitos.filter(h => !h.ok).length + urgentes.length;

// ---- entreno y dinero ----
let ent = null;
if (S && S.ent && S.ent.rutinas) {
  const E = S.ent, r = E.rutinas.find(x => x.id === E.activa) || E.rutinas[0];
  const fijos = r.dias.filter(d => !d.opcional);
  const hechas = (E.sesiones || []).filter(x => (x.estado === 'completa' || x.estado === 'parcial'));
  const ult = hechas.filter(x => !x.opcional && fijos.some(d => d.id === x.diaId)).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).pop();
  const sig = fijos[ult ? (fijos.findIndex(d => d.id === ult.diaId) + 1) % fijos.length : 0];
  const lun = new Date(now); lun.setDate(now.getDate() - ((w + 6) % 7));
  const sem = hechas.filter(x => x.fecha >= ymd(lun) && !x.opcional).length;
  const hoyHecho = hechas.some(x => x.fecha === hoy);
  ent = { nombre: sig ? sig.nombre.split('·')[0].trim() : '', detalle: sig && sig.nombre.includes('·') ? sig.nombre.split('·')[1].trim() : '', sem, obj: fijos.length, hoyHecho, evento: eventos.find(e => e.ent) };
}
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

const W = new ListWidget();
W.backgroundColor = BG; W.url = APP;
W.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

if (!S) { txt(W, 'Sin conexión con GitHub', Font.mediumSystemFont(14), MUT); }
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
if (err && S) { W.addSpacer(2); const e = W.addText('sin actualizar'); e.font = Font.systemFont(9); e.textColor = MUT; }

if (config.runsInWidget) Script.setWidget(W); else await W.presentMedium();
Script.complete();
