// Copia pública (sin login, solo lectura) de los formatos de ósmosis inversa: R-301 y R-302 en cualquier estado salvo anulados
// (por revisar, observados y aprobados; se actualiza en cada cambio de estado o corrección).
// No lleva nombres, firmas manuscritas, historial ni fotos: solo los valores del formato y su estado.
//   publico/osmosis                        { actualizado, cfg, ids: { registroId: huella del contenido }, defs: { clave: true } }
//   publico/osmosis/registros/{id}         registro (ver registroPublico)
//   publico/osmosis/formatos/{clave}       revisión del formato con la que se llenó: { codigo, def, prefijo, version, revision }
// La escriben Registro de formatos al enviar, corregir, observar, aprobar o anular, y el Admin al abrir Ósmosis inversa
// (sincronización completa).
import { doc, getDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

export const CODIGOS_OSMOSIS = ['R-301', 'R-302'];
export const claveDef = (r) => `${r.plantillaId}_v${r.version}-r${r.revision}`;
const raiz = (db) => doc(db, 'publico', 'osmosis');

export function registroPublico(r) {
  const x = {
    codigo: r.codigo, numero: r.numero || '', nombre: r.nombre || '', plantillaId: r.plantillaId, version: r.version ?? null,
    revision: r.revision ?? null, fechaRev: r.fechaRev || '', fechaOp: r.fechaOp || '', turno: r.turno || '', hora: r.hora || '',
    ubicacion: r.ubicacion || '', equipos: r.equipos || [], v: r.v || {}, observaciones: r.observaciones || '',
    nAlertas: r.nAlertas || 0, estado: r.estado || 'enviado', aprobado: r.aprobado || '',
    observacion: r.estado === 'observado' && r.observacion ? (r.observacion.comentario || '') : '',
    // las firmas quedan como "firmado", sin nombre ni imagen
    firmas: (r.firmas || []).map(f => (f && (f.nombre || f.imagen) ? { nombre: 'Firmado', usuario: 'Firma registrada en el SIM', fechaHora: f.fechaHora || null } : {}))
  };
  return JSON.parse(JSON.stringify(x));
}

function cfgPublica(c = {}) {
  const x = { empresa: c.empresa || '', departamento: c.departamento || '', planta: c.planta || '', prefijo: c.prefijo || '', turnos: c.turnos || [] };
  if (typeof c.logo === 'string' && c.logo.length < 250000) x.logo = c.logo;
  return x;
}

// huella del contenido publicado: si cambia (estado, corrección, firma), se vuelve a publicar
function huella(x) { const s = JSON.stringify(x); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length.toString(36); }

async function leerDef(db, r) {
  const rev = await getDoc(doc(db, 'datos', 'fmt', 'plantillas', r.plantillaId, 'revisiones', `v${r.version}-r${r.revision}`)).catch(() => null);
  let d = rev && rev.exists() ? rev.data() : null;
  if (!d) {
    const p = await getDoc(doc(db, 'datos', 'fmt', 'plantillas', r.plantillaId)).catch(() => null);
    const pd = p && p.exists() ? p.data() : null;
    if (pd && pd.versionManual === r.version && pd.revision === r.revision) d = pd;
  }
  return d && d.def ? JSON.parse(JSON.stringify({ codigo: r.codigo, def: d.def, prefijo: d.prefijo || '', version: r.version, revision: r.revision })) : null;
}

/**
 * Publica los R-301/R-302 de `regs` (salvo anulados) que no estén en la copia pública o que cambiaron.
 * completo: `regs` es la lista entera; se quitan de la copia los que ya no están (p. ej. anulados).
 * quitar: ids a retirar. cfg: configuración de formatos (encabezado de la hoja), si se tiene a mano.
 * Devuelve cuántos documentos cambió.
 */
export async function publicarOsmosis(db, regs = [], { completo = false, quitar = [], cfg = null } = {}) {
  const s = await getDoc(raiz(db)), d = s.exists() ? s.data() : {};
  const ids = { ...(d.ids || {}) }, defs = { ...(d.defs || {}) }, ahora = new Date().toISOString(), ops = [];
  const vivos = regs.filter(r => CODIGOS_OSMOSIS.includes(r.codigo) && r.estado !== 'anulado' && r.estado !== 'borrador' && r.plantillaId && r.numero);
  for (const r of vivos) {
    const x = registroPublico(r), hh = huella(x);
    if (ids[r.id] === hh) continue;
    const k = claveDef(r);
    if (!defs[k]) { const f = await leerDef(db, r); if (!f) continue; ops.push(b => b.set(doc(db, 'publico', 'osmosis', 'formatos', k), f)); defs[k] = true; }
    const pub = { ...x, publicado: ahora };
    ops.push(b => b.set(doc(db, 'publico', 'osmosis', 'registros', r.id), pub)); ids[r.id] = hh;
  }
  const fuera = new Set(quitar);
  if (completo) { const vale = new Set(vivos.map(r => r.id)); Object.keys(ids).forEach(id => { if (!vale.has(id)) fuera.add(id); }); }
  fuera.forEach(id => { if (ids[id]) { ops.push(b => b.delete(doc(db, 'publico', 'osmosis', 'registros', id))); delete ids[id]; } });
  let c = d.cfg;
  if (!c) {
    const g = cfg || await getDoc(doc(db, 'datos', 'fmt', 'config', 'general')).then(x => (x.exists() ? x.data() : null)).catch(() => null);
    if (g) { c = cfgPublica(g); ops.push(() => {}); }
  }
  if (!ops.length) return 0;
  for (let i = 0; i < ops.length; i += 400) { const b = writeBatch(db); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
  const b = writeBatch(db); b.set(raiz(db), { actualizado: ahora, ids, defs, ...(c ? { cfg: c } : {}) }); await b.commit();
  return ops.length;
}
