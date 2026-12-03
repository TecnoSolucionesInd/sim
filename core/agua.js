// Agua de planta: pozos de agua producto de ósmosis, módulos y consumos (producción congelado y planta de hielo).
// Compartido por el formato R-303 (Registro de formatos) y el aplicativo Agua de planta.

export const POZOS = [
  { id: 'p1', nombre: 'Pozo 1', largo: 10.57, ancho: 5.87, alto: 2.37 },
  { id: 'p2', nombre: 'Pozo 2', largo: 10.57, ancho: 5.87, alto: 2.37 },
  { id: 'p3', nombre: 'Pozo 3', largo: 12.14, ancho: 10.76, alto: 2.144 }
];
export const MODULOS = [
  { id: 'm1', nombre: 'OI-01', caudal: 12.5 },
  { id: 'm2', nombre: 'OI-02', caudal: 12.5 }
];
// Retrolavado: veces por día y minutos por vez (cada módulo)
export const RETROLAVADO = { veces: 4, minutos: 35 };
export const PARAM_BASE = {
  pozos: POZOS, modulos: MODULOS, retrolavado: RETROLAVADO,
  pozoProduccion: 'p2', // único pozo del que sale el agua a producción congelado; los otros lo abastecen con bomba manual
  pozoHielo: 'p1',      // pozo del que sale el agua a planta de hielo
  umbral: 85,          // % de la producción teórica por debajo del cual se alerta
  reservaPct: 2,       // % del volumen total que no se usa (succión de bombas)
  alertaHoras: 24,     // autonomía por debajo de la cual se alerta para programar cisternas
  criticoHoras: 12
};

export const area = (p) => p.largo * p.ancho;
export const capacidad = (p) => area(p) * p.alto;
export const redondear = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
// fracción del día que produce un módulo descontando los retrolavados
export const disponibilidad = (r = RETROLAVADO) => 1 - (r.veces * r.minutos) / 1440;
export const teoricoDia = (m, r = RETROLAVADO) => m.caudal * 24 * disponibilidad(r);

// Ids fijos de los campos del R-303 (el aplicativo Agua de planta los lee).
// Caudalímetros mecánicos (totalizador): en cada muestra se anota lectura y hora inicial y final;
// lo producido es final − inicial y el caudal, lo producido ÷ horas entre ambas lecturas.
// Ósmosis: un solo caudalímetro para los dos módulos.
export const R303 = {
  altura: (p) => `${p}h`, volumen: (p) => `${p}v`, estado: (m) => `${m}e`, destino: 'dst',
  medidor: {
    o: { tIni: 'oTi', lIni: 'oLi', tFin: 'oTf', lFin: 'oLf', vol: 'oV', dur: 'oD', q: 'oQ' },   // producción de ósmosis
    c: { tIni: 'cTi', lIni: 'cLi', tFin: 'cTf', lFin: 'cLf', vol: 'cV', dur: 'cD', q: 'cQ' },   // consumo de producción congelado
    h: { tIni: 'hTi', lIni: 'hLi', tFin: 'hTf', lFin: 'hLf', vol: 'hV', dur: 'hD', q: 'hQ' }    // consumo de planta de hielo (desde dic 2026)
  }
};
export const ESTADOS_MODULO = ['Produciendo', 'Retrolavado', 'Parado'];
export const DESTINOS = ['Pozos 1 y 2', 'Pozo 3'];

// Copia pública de una muestra del R-303 para la vista pública del estado del agua (sin login).
// Solo lleva las lecturas del agua: sin nombres, firmas, observaciones ni fotos.
// Firestore: publico/agua (parámetros, turnos, actualizado) y publico/agua/muestras/{idRegistro}.
export const CAMPOS_PUBLICOS = [
  ...POZOS.flatMap(p => [R303.altura(p.id), R303.volumen(p.id)]),
  ...MODULOS.map(m => R303.estado(m.id)), R303.destino,
  ...Object.values(R303.medidor.o), ...Object.values(R303.medidor.c), ...Object.values(R303.medidor.h)
];
export function muestraPublica(r) {
  const v = {};
  CAMPOS_PUBLICOS.forEach(k => { const x = r.v && r.v[k]; if (x != null && x !== '') v[k] = x; });
  return { codigo: 'R-303', fechaOp: r.fechaOp || '', hora: r.hora || '', turno: r.turno || '', estado: r.estado || 'enviado', numero: r.numero || '', v };
}
