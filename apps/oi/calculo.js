// Ósmosis inversa — análisis de los registros R-301 (control de operación) y R-302 (químicos e insumos).
// Funciones puras, sin acceso a datos. Los campos del R-301 se ubican por el título de su sección y su
// etiqueta (no por id), así el análisis sigue funcionando si la plantilla se revisa.
import { disponibilidad } from '../../core/agua.js';

export const MODS = ['OI-01', 'OI-02'];
export const ESTADOS_VALIDOS = ['enviado', 'aprobado'];

export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
export const num = (x) => { if (x == null || x === '') return null; const n = Number(String(x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const lim = (x) => num(x);
const prom = (a) => { const b = a.filter(x => x != null && Number.isFinite(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
export const promedio = prom;
const ultimo = (a) => { for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return a[i]; return null; };

// Código de módulo (OI-01, OI-02) desde el equipo elegido en el formato (objeto con código) o un texto
export function moduloDe(x) {
  const t = x && typeof x === 'object' ? `${x.codigo || ''} ${x.descripcion || ''}` : String(x || '');
  const m = t.match(/OI[\s-]*0?(\d)/i) || String(x && typeof x === 'object' ? x.codigo || '' : x || '').match(/(\d+)\s*$/);
  return m ? 'OI-' + m[1].slice(-2).padStart(2, '0') : '';
}

// ---------- mapa de la plantilla R-301 ----------
// { eq, mmE, mmS, caE, caS, alQ, alP, peQ, peP, cal: { sid, cond, dur, ph, temp }, hou: { sid, cond, ph, n }, lim }
export function mapaR301(def) {
  const m = { cal: {}, hou: {}, lim: {} };
  for (const s of def?.secciones || []) {
    const t = norm(s.titulo);
    if (s.tipo === 'tabla') {
      const filas = Object.fromEntries((s.filas || []).map(f => [norm(f.etiqueta), f]));
      const pick = (k) => filas[k] || null;
      if (t.includes('calidad')) {
        m.cal = { sid: s.id, cols: s.columnas || [], cond: pick('conductividad'), dur: pick('dureza'), ph: pick('ph'), temp: pick('temperatura') };
      } else if (t.includes('housing')) {
        m.hou = { sid: s.id, cols: s.columnas || [], cond: pick('conductividad'), ph: pick('ph') };
      }
      continue;
    }
    for (const c of s.campos || []) {
      const e = norm(c.etiqueta);
      if (c.tipo === 'equipo' && !m.eq) m.eq = c.id;
      const set = (k) => { m[k] = c.id; m.lim[k] = { min: lim(c.min), max: lim(c.max) }; };
      if (t.includes('multimedia')) { if (e.includes('entrada')) set('mmE'); else if (e.includes('salida')) set('mmS'); else if (e.includes('diferencial')) m.lim.mmDP = { max: lim(c.max) }; }
      else if (t.includes('cartucho')) { if (e.includes('entrada')) set('caE'); else if (e.includes('salida')) set('caS'); else if (e.includes('diferencial')) m.lim.caDP = { max: lim(c.max) }; }
      else if (t.startsWith('alimentacion')) { if (e === 'flujo') set('alQ'); else if (e === 'presion') set('alP'); }
      else if (t.startsWith('permeado')) { if (e === 'flujo') set('peQ'); else if (e === 'presion') set('peP'); else if (e.includes('recuperacion')) m.lim.rec = { min: lim(c.min), max: lim(c.max) }; }
    }
  }
  return m;
}

// Rango de una fila de tabla para una columna (Alimentación, Permeado, Rechazo o Housing n)
function rangoFila(f, col) {
  if (!f) return { min: null, max: null };
  const r = f.rangos?.[col];
  return { min: lim(r?.min ?? f.min), max: lim(r?.max ?? f.max) };
}

// Límites efectivos (los de la plantilla; si falta alguno, los del manual de la planta)
export function limites(mapa) {
  const L = mapa.lim || {}, cal = mapa.cal || {}, hou = mapa.hou || {};
  const v = (x, d) => (x == null ? d : x);
  return {
    mmDP: v(L.mmDP?.max, 1), caDP: v(L.caDP?.max, 1),
    alP: v(L.alP?.max, 69), peP: v(L.peP?.max, 3),
    recMin: v(L.rec?.min, 35), recMax: v(L.rec?.max, 45),
    condP: v(rangoFila(cal.cond, 'Permeado').max, 1000),
    durP: v(rangoFila(cal.dur, 'Permeado').max, 50),
    phA: { min: v(rangoFila(cal.ph, 'Alimentación').min, 7), max: v(rangoFila(cal.ph, 'Alimentación').max, 8.5) },
    phP: { min: v(rangoFila(cal.ph, 'Permeado').min, 6.5), max: v(rangoFila(cal.ph, 'Permeado').max, 8.5) },
    tempA: v(rangoFila(cal.temp, 'Alimentación').max, 40),
    condH: v(rangoFila(hou.cond, 'Housing 1').max, 1000),
    phH: { min: v(rangoFila(hou.ph, 'Housing 1').min, 6.5), max: v(rangoFila(hou.ph, 'Housing 1').max, 8.5) }
  };
}

// ---------- normalización ----------
// Factor de corrección por temperatura a 25 °C (membranas de poliamida, constante 2640 K)
export const tcf = (T) => (T == null ? null : Math.exp(2640 * (1 / (273.15 + T) - 1 / 298.15)));
// Presión osmótica aproximada (bar) desde la conductividad (µS/cm): TDS ≈ 0,67 × CE; π ≈ TDS / 1 450
export const osmotica = (ce) => (ce == null ? null : ce * 0.67 / 1450);

// ---------- lecturas ----------
// Hora real de la lectura: el día operativo empieza a las 08:00 (antes de esa hora es el día siguiente)
export function tsLectura(fechaOp, hora) {
  if (!fechaOp) return null;
  const [h, mi] = String(hora || '08:00').split(':').map(Number);
  const d = new Date(fechaOp + 'T00:00:00');
  if (isNaN(d)) return null;
  const hh = Number.isFinite(h) ? h : 8, mm = Number.isFinite(mi) ? mi : 0;
  d.setHours(hh, mm, 0, 0);
  if (hh < 8) d.setDate(d.getDate() + 1);
  return d.getTime();
}

const celda = (reg, sec, fila, col) => (sec?.sid && fila ? num(reg.v?.[sec.sid]?.c?.[fila.id]?.['c' + col]) : null);

// Una lectura del R-301 con sus indicadores calculados
export function lectura(reg, mapa) {
  const v = reg.v || {};
  const g = (k) => (mapa[k] ? num(v[mapa[k]]) : null);
  const L = {
    id: reg.id, numero: reg.numero || '', estado: reg.estado || '', fecha: reg.fechaOp, hora: reg.hora || '', turno: reg.turno || '',
    usuario: reg.creadoPorNombre || '', ts: tsLectura(reg.fechaOp, reg.hora), modulo: moduloDe(v[mapa.eq]),
    mmE: g('mmE'), mmS: g('mmS'), caE: g('caE'), caS: g('caS'), alQ: g('alQ'), alP: g('alP'), peQ: g('peQ'), peP: g('peP'),
    condA: celda(reg, mapa.cal, mapa.cal?.cond, 0), condP: celda(reg, mapa.cal, mapa.cal?.cond, 1), condR: celda(reg, mapa.cal, mapa.cal?.cond, 2),
    durA: celda(reg, mapa.cal, mapa.cal?.dur, 0), durP: celda(reg, mapa.cal, mapa.cal?.dur, 1), durR: celda(reg, mapa.cal, mapa.cal?.dur, 2),
    phA: celda(reg, mapa.cal, mapa.cal?.ph, 0), phP: celda(reg, mapa.cal, mapa.cal?.ph, 1), phR: celda(reg, mapa.cal, mapa.cal?.ph, 2),
    tA: celda(reg, mapa.cal, mapa.cal?.temp, 0), tP: celda(reg, mapa.cal, mapa.cal?.temp, 1), tR: celda(reg, mapa.cal, mapa.cal?.temp, 2),
    hCond: [0, 1, 2, 3, 4].map(i => celda(reg, mapa.hou, mapa.hou?.cond, i)),
    hPh: [0, 1, 2, 3, 4].map(i => celda(reg, mapa.hou, mapa.hou?.ph, i))
  };
  const d2 = (a, b) => (a != null && b != null ? Math.round((a - b) * 100) / 100 : null);
  L.mmDP = d2(L.mmE, L.mmS);
  L.caDP = d2(L.caE, L.caS);
  L.rec = L.peQ != null && L.alQ > 0 ? (L.peQ / L.alQ) * 100 : null;
  L.rechazo = L.condP != null && L.condA > 0 ? (1 - L.condP / L.condA) * 100 : null;
  L.paso = L.condP != null && L.condA > 0 ? (L.condP / L.condA) * 100 : null;
  // Concentrado: medido o estimado por balance de masa
  const r = L.rec != null ? L.rec / 100 : null;
  L.condRest = L.condR ?? (L.condA != null && L.condP != null && r != null && r < 1 ? (L.condA - r * L.condP) / (1 - r) : null);
  const T = L.tA ?? L.tP;
  L.tcf = tcf(T);
  L.qN = L.peQ != null && L.tcf != null ? L.peQ * L.tcf : null;
  // Presión neta de trabajo aproximada: presión de alimentación − permeado − (π media alimentación/concentrado − π permeado)
  const pi = (L.condA != null && L.condRest != null) ? osmotica((L.condA + L.condRest) / 2) - (osmotica(L.condP) || 0) : null;
  L.ndp = L.alP != null && L.peP != null ? L.alP - L.peP - (pi || 0) : null;
  L.kN = L.qN != null && L.ndp > 0.5 ? L.qN / L.ndp : null;   // permeabilidad normalizada m³/h·bar
  return L;
}

// Registros R-301 válidos → lecturas ordenadas por hora
export function lecturasR301(regs, plantillas, { soloAprobados = false } = {}) {
  const mapas = {};
  for (const p of plantillas || []) { const def = p.def || p.trabajo; if (def) mapas[p.id] = mapaR301(def); }
  const base = Object.values(mapas)[0] || null;
  const out = [];
  for (const r of regs || []) {
    if (r.codigo !== 'R-301') continue;
    if (soloAprobados ? r.estado !== 'aprobado' : !ESTADOS_VALIDOS.includes(r.estado)) continue;
    const m = mapas[r.plantillaId] || base;
    if (!m) continue;
    const L = lectura(r, m);
    if (L.modulo && L.ts) out.push(L);
  }
  return out.sort((a, b) => a.ts - b.ts);
}

// ---------- series ----------
// Agrupa por día operativo (promedio) cuando el periodo es largo
export function porDia(lecturas, campos) {
  const g = new Map();
  for (const L of lecturas) {
    const k = L.modulo + '|' + L.fecha;
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(L);
  }
  return [...g.values()].map(a => {
    const o = { modulo: a[0].modulo, fecha: a[0].fecha, ts: new Date(a[0].fecha + 'T20:00:00').getTime(), n: a.length };
    for (const c of campos) o[c] = prom(a.map(x => x[c]));
    o.hCond = [0, 1, 2, 3, 4].map(i => prom(a.map(x => x.hCond?.[i] ?? null)));
    o.hPh = [0, 1, 2, 3, 4].map(i => prom(a.map(x => x.hPh?.[i] ?? null)));
    return o;
  }).sort((a, b) => a.ts - b.ts);
}

// Pendiente lineal por día (para decir si algo sube o baja)
export function tendencia(puntos, campo) {
  const p = puntos.filter(x => x[campo] != null && x.ts != null);
  if (p.length < 4) return null;
  const x0 = p[0].ts, xs = p.map(x => (x.ts - x0) / 864e5), ys = p.map(x => x[campo]);
  const mx = prom(xs), my = prom(ys);
  let a = 0, b = 0;
  xs.forEach((x, i) => { a += (x - mx) * (ys[i] - my); b += (x - mx) ** 2; });
  return b > 0 ? a / b : null;
}

// ---------- línea base y criterio de limpieza ----------
// Referencia: promedio de las primeras lecturas de cada módulo (los primeros 7 días con datos, mínimo 4 lecturas).
// Criterio habitual de los fabricantes de membranas para programar una limpieza química (CIP): caída de 10 % del
// flujo normalizado o aumento de 10 % del paso de sales respecto de la referencia. Aquí el flujo se evalúa como
// permeabilidad normalizada (flujo a 25 °C por bar de presión neta), que no cambia cuando se sube la presión.
// (El criterio de diferencial de presión de membranas no se aplica: el R-301 no mide la presión del concentrado.)
export const CRITERIO = { kN: -10, paso: 10 };
export function lineaBase(lecturas, modulo, todas = null) {
  const a = (todas || lecturas).filter(x => x.modulo === modulo);
  if (a.length < 4) return null;
  const fin = a[0].ts + 7 * 864e5;
  let ref = a.filter(x => x.ts <= fin);
  if (ref.length < 4) ref = a.slice(0, 4);
  return { desde: ref[0].fecha, hasta: ref[ref.length - 1].fecha, n: ref.length, qN: prom(ref.map(x => x.qN)), kN: prom(ref.map(x => x.kN)), paso: prom(ref.map(x => x.paso)), caDP: prom(ref.map(x => x.caDP)), rechazo: prom(ref.map(x => x.rechazo)) };
}
export const variacion = (act, ref) => (act != null && ref ? ((act - ref) / Math.abs(ref)) * 100 : null);

// ---------- alertas ----------
// Cada lectura fuera de los límites de la plantilla genera una alerta (con el valor y el límite)
export function alertas(lecturas, LIM) {
  const out = [];
  const fuera = (L, campo, nombre, v, min, max, unidad = '') => {
    if (v == null) return;
    if (max != null && v > max) out.push({ L, campo, nombre, v, lim: max, tipo: 'max', unidad });
    else if (min != null && v < min) out.push({ L, campo, nombre, v, lim: min, tipo: 'min', unidad });
  };
  for (const L of lecturas) {
    fuera(L, 'condP', 'Conductividad del permeado', L.condP, null, LIM.condP, 'µS/cm');
    fuera(L, 'durP', 'Dureza del permeado', L.durP, null, LIM.durP, 'ppm');
    fuera(L, 'phA', 'pH de alimentación', L.phA, LIM.phA.min, LIM.phA.max);
    fuera(L, 'phP', 'pH del permeado', L.phP, LIM.phP.min, LIM.phP.max);
    fuera(L, 'tA', 'Temperatura de alimentación', L.tA, null, LIM.tempA, '°C');
    fuera(L, 'mmDP', 'ΔP filtro multimedia', L.mmDP, null, LIM.mmDP, 'bar');
    fuera(L, 'caDP', 'ΔP filtro cartucho', L.caDP, null, LIM.caDP, 'bar');
    fuera(L, 'alP', 'Presión de alimentación', L.alP, null, LIM.alP, 'bar');
    fuera(L, 'peP', 'Presión del permeado', L.peP, null, LIM.peP, 'bar');
    fuera(L, 'rec', 'Recuperación', L.rec, LIM.recMin, LIM.recMax, '%');
    L.hCond.forEach((c, i) => fuera(L, 'hCond' + i, `Conductividad housing ${i + 1}`, c, null, LIM.condH, 'µS/cm'));
  }
  return out;
}

// ---------- housings ----------
// Housing sospechoso: su conductividad promedio supera en 50 % la mediana de los otros del mismo módulo
export function housings(lecturas, modulo) {
  const a = lecturas.filter(x => x.modulo === modulo);
  const med = (b) => { const s = b.filter(x => x != null).sort((x, y) => x - y); if (!s.length) return null; const k = Math.floor(s.length / 2); return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
  const hs = [0, 1, 2, 3, 4].map(i => {
    const serie = a.map(x => x.hCond[i]).filter(x => x != null);
    return { n: i + 1, prom: prom(serie), ultimo: ultimo(a.map(x => x.hCond[i])), ph: prom(a.map(x => x.hPh[i])), lecturas: serie.length, tend: tendencia(a.map(x => ({ ts: x.ts, v: x.hCond[i] })), 'v') };
  });
  hs.forEach(h => {
    const otros = med(hs.filter(x => x !== h).map(x => x.prom));
    h.relacion = h.prom != null && otros > 0 ? h.prom / otros : null;
    h.sospechoso = h.relacion != null && h.relacion > 1.5;
  });
  return hs;
}

// ---------- químicos (R-302) ----------
export function salidasR302(regs, desde = '') {
  const out = [];
  for (const r of regs || []) {
    if (r.codigo !== 'R-302' || !r.fechaOp || (desde && r.fechaOp < desde)) continue;
    if (!ESTADOS_VALIDOS.includes(r.estado)) continue;
    for (const sid of ['r302q', 'r302c']) for (const f of (r.v?.[sid] || [])) {
      const can = num(f.can);
      if (!f.ins || !(can > 0)) continue;
      out.push({ tipo: sid === 'r302q' ? 'quimico' : 'cambio', fecha: r.fechaOp, hora: r.hora || '', ts: tsLectura(r.fechaOp, r.hora), nombre: f.ins, modulo: f.mod || '', cantidad: can,
        dp: num(f.dp), motivo: f.mot || '', obs: f.obs || '', numero: r.numero || '' });
    }
  }
  return out.sort((a, b) => a.ts - b.ts);
}

// Permeado producido por módulo en el periodo (m³): flujo promedio de cada día × horas de producción del día
// (24 h menos los retrolavados). Es una estimación: el caudalímetro del R-303 mide los dos módulos juntos.
export function produccion(lecturas, modulo, horasDia = 24 * disponibilidad()) {
  const dias = porDia(lecturas.filter(x => x.modulo === modulo), ['peQ']);
  return dias.reduce((s, d) => s + (d.peQ || 0) * horasDia, 0);
}

// Consumo de químicos por módulo (kg y g por m³ de permeado). "Ambos" se reparte según la producción.
export function consumoQuimicos(salidas, lecturas, mods = MODS) {
  const m3 = Object.fromEntries(mods.map(m => [m, produccion(lecturas, m)]));
  const tot = mods.reduce((s, m) => s + m3[m], 0);
  const porIns = new Map();
  for (const s of salidas.filter(x => x.tipo === 'quimico')) {
    if (!porIns.has(s.nombre)) porIns.set(s.nombre, Object.fromEntries(mods.map(m => [m, 0])));
    const o = porIns.get(s.nombre);
    if (mods.includes(s.modulo)) o[s.modulo] += s.cantidad;
    else mods.forEach(m => { o[m] += s.cantidad * (tot > 0 ? m3[m] / tot : 1 / mods.length); });
  }
  return { m3, filas: [...porIns.entries()].map(([nombre, o]) => ({ nombre, kg: o, total: mods.reduce((s, m) => s + o[m], 0), gm3: Object.fromEntries(mods.map(m => [m, m3[m] > 0 ? (o[m] * 1000) / m3[m] : null])) })) };
}

// ---------- resumen por módulo ----------
export function resumenModulo(lecturas, modulo, base, LIM) {
  const a = lecturas.filter(x => x.modulo === modulo);
  if (!a.length) return null;
  const u = a[a.length - 1];
  const r = {
    n: a.length, ultimo: u,
    condP: prom(a.map(x => x.condP)), condA: prom(a.map(x => x.condA)), rechazo: prom(a.map(x => x.rechazo)), rec: prom(a.map(x => x.rec)),
    phP: prom(a.map(x => x.phP)), phA: prom(a.map(x => x.phA)), tA: prom(a.map(x => x.tA)), durP: prom(a.map(x => x.durP)),
    mmDP: prom(a.map(x => x.mmDP)), caDP: prom(a.map(x => x.caDP)), alP: prom(a.map(x => x.alP)), peQ: prom(a.map(x => x.peQ)), alQ: prom(a.map(x => x.alQ)),
    qN: prom(a.slice(-6).map(x => x.qN)), kN: prom(a.slice(-6).map(x => x.kN)), paso: prom(a.slice(-6).map(x => x.paso)), caDPrec: prom(a.slice(-6).map(x => x.caDP)),
    tendCondP: tendencia(a, 'condP'), tendKN: tendencia(a, 'kN')
  };
  r.var = base ? { qN: variacion(r.qN, base.qN), kN: variacion(r.kN, base.kN), paso: variacion(r.paso, base.paso) } : null;
  r.limpieza = r.var ? Object.entries(CRITERIO).filter(([k, c]) => r.var[k] != null && (c < 0 ? r.var[k] <= c : r.var[k] >= c)).map(([k]) => k) : [];
  r.fuera = alertas(a, LIM).length;
  return r;
}
