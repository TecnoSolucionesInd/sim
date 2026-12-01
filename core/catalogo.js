// Catálogo de aplicativos del SIM.
// Para integrar un aplicativo nuevo: agregar su entrada aquí con su `url`
// (relativa a la raíz del portal) y sus módulos.
//
// estado: 'prod' | 'dev' | 'plan' | 'adm'
// grupo:  'op' (Operación) | 'mae' (Maestros) | 'gest' (Gestión)

export const ROLES = [
  { id: 'admin',      label: 'Admin',      desc: 'Control total del aplicativo' },
  { id: 'supervisor', label: 'Supervisor', desc: 'Registra, edita y aprueba' },
  { id: 'operador',   label: 'Operador',   desc: 'Registra información' },
  { id: 'lectura',    label: 'Lectura',    desc: 'Solo consulta' }
];

export const ROLES_ESCRITURA = ['admin', 'supervisor', 'operador'];

export const ESTADOS = {
  prod: { label: 'En producción',      bg: 'rgba(11,154,139,.13)',  fg: '#087F74' },
  dev:  { label: 'En construcción',    bg: 'rgba(245,185,74,.2)',   fg: '#946005' },
  plan: { label: 'Planificado',        bg: 'rgba(15,27,36,.07)',    fg: '#465662' },
  adm:  { label: 'Solo administrador', bg: 'rgba(85,100,216,.13)',  fg: '#4753C4' }
};

export const GRUPOS = [
  { id: 'all',  label: 'Todos' },
  { id: 'op',   label: 'Operación' },
  { id: 'mae',  label: 'Maestros' },
  { id: 'gest', label: 'Gestión' }
];

export const APPS = [
  {
    id: 'adm', nombre: 'Administración', sub: 'Usuarios, permisos y aplicativos',
    grupo: 'gest', estado: 'adm', fase: 'F0', color: '#CFD8E3', soloAdmin: true,
    url: 'admin/',
    icon: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4',
    modulos: [
      { id: 'usuarios', nombre: 'Usuarios' },
      { id: 'permisos', nombre: 'Permisos' },
      { id: 'aplicativos', nombre: 'Aplicativos' }
    ]
  },
  {
    id: 'cong', nombre: 'Congelamiento', sub: 'Control de túneles y congeladores',
    grupo: 'op', estado: 'prod', fase: 'F1', color: '#7CC8F8',
    url: 'apps/cong/',
    herramientas: [{ nombre: 'Copia de datos desde el sistema actual', url: 'apps/cong/migrar.html' }],
    icon: 'M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9 4l3 2 3-2M9 20l3-2 3 2M4.3 10.4l2.7.6-.4 2.8M19.7 13.6l-2.7-.6.4-2.8',
    modulos: [
      { id: 'proceso', nombre: 'En proceso' },
      { id: 'registros', nombre: 'Registros' },
      { id: 'eventos', nombre: 'Eventos / Paradas' },
      { id: 'dashboard', nombre: 'Dashboard' },
      { id: 'pantalla', nombre: 'Pantalla' },
      { id: 'config', nombre: 'Configuración' }
    ]
  },
  {
    id: 'cost', nombre: 'Costos de mantenimiento', sub: 'OPEX, CAPEX y costo por TM',
    grupo: 'gest', estado: 'dev', fase: 'F2', color: '#F5B94A', url: 'apps/cost/',
    herramientas: [{ nombre: 'Cargar datos de Nisira', url: 'apps/cost/cargar.html' }],
    icon: 'M3 3v18h18M7 15l4-4 3 3 5-6M16 8h3v3',
    modulos: [
      { id: 'general', nombre: 'Dashboard general' },
      { id: 'ratio', nombre: 'S/ por TM producida' },
      { id: 'congelado', nombre: 'Congelado' },
      { id: 'hielo', nombre: 'Planta de hielo' },
      { id: 'osmosis', nombre: 'Planta de ósmosis' },
      { id: 'calderos', nombre: 'Calderos' },
      { id: 'resto', nombre: 'Resto de planta' },
      { id: 'equipos', nombre: 'Análisis por equipo' },
      { id: 'asignar', nombre: 'Asignación de costos' },
      { id: 'catalogo', nombre: 'Catálogo de equipos' },
      { id: 'capex', nombre: 'CAPEX' }
    ]
  },
  {
    id: 'fmt', nombre: 'Registro de formatos', sub: 'Llenado, revisión y control documental',
    grupo: 'op', estado: 'dev', fase: 'F8', color: '#F7E07C', url: 'apps/fmt/', porArea: true, // cada usuario ve los formatos de sus áreas (sistemas)
    icon: 'M7 3h8l4 4v14H7zM15 3v4h4M10 11h6M10 15h6M10 19h3',
    modulos: [
      { id: 'llenar', nombre: 'Llenar formatos' },
      { id: 'registros', nombre: 'Registros' },
      { id: 'plantillas', nombre: 'Plantillas' },
      { id: 'maestra', nombre: 'Lista maestra' },
      { id: 'config', nombre: 'Configuración' }
    ]
  },
  {
    id: 'eq', nombre: 'Equipos', sub: 'Base maestra de equipos de planta',
    grupo: 'mae', estado: 'dev', fase: 'F3', color: '#A9B4FF', url: 'apps/eq/',
    icon: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
    modulos: [
      { id: 'equipos', nombre: 'Base de equipos' },
      { id: 'tipos', nombre: 'Tipos de equipo' },
      { id: 'ubicaciones', nombre: 'Ubicaciones' },
      { id: 'carga', nombre: 'Carga masiva' }
    ]
  },
  {
    id: 'mat', nombre: 'Materiales e inventario', sub: 'Químicos e insumos de ósmosis: stock, kardex y alertas',
    grupo: 'mae', estado: 'dev', fase: 'F5', color: '#F29E7A', url: 'apps/mat/',
    icon: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8M7.5 5.5l9 5',
    modulos: [
      { id: 'analisis', nombre: 'Análisis' },
      { id: 'movimientos', nombre: 'Movimientos' },
      { id: 'catalogo', nombre: 'Catálogo' }
    ]
  },
  {
    id: 'agua', nombre: 'Agua de planta', sub: 'Pozos, producción de ósmosis y consumo de producción congelado',
    grupo: 'op', estado: 'dev', fase: 'F5', color: '#5FB6E8', url: 'apps/agua/', porArea: false,
    icon: 'M12 2.7s-6.5 7.1-6.5 11.6a6.5 6.5 0 0 0 13 0C18.5 9.8 12 2.7 12 2.7z',
    modulos: [
      { id: 'hmi', nombre: 'Panel HMI' },
      { id: 'analisis', nombre: 'Análisis' },
      { id: 'parametros', nombre: 'Parámetros' }
    ]
  },
  {
    id: 'oi', nombre: 'Ósmosis inversa', sub: 'Calidad del agua, operación, membranas y químicos de OI-01 y OI-02',
    grupo: 'op', estado: 'dev', fase: 'F5', color: '#7FD6E0', url: 'apps/oi/',
    icon: 'M3 7h18M3 12h18M3 17h18M7 4v2M7 8v2M7 13v2M7 18v2M17 4v2M17 8v2M17 13v2M17 18v2',
    modulos: [
      { id: 'resumen', nombre: 'Resumen' },
      { id: 'calidad', nombre: 'Calidad del agua' },
      { id: 'operacion', nombre: 'Operación y filtros' },
      { id: 'membranas', nombre: 'Membranas' },
      { id: 'quimicos', nombre: 'Químicos' },
      { id: 'lecturas', nombre: 'Lecturas' }
    ]
  },
  {
    id: 'conf', nombre: 'Conformidades', sub: 'Trabajos realizados por proveedores',
    grupo: 'gest', estado: 'plan', fase: 'F6', color: '#8FE39A', url: null,
    icon: 'M9 3h6v3H9zM9 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-3M9 14l2 2 4-4',
    modulos: []
  },
  {
    id: 'ot', nombre: 'Órdenes de trabajo', sub: 'Registro y control de trabajos de mantenimiento',
    grupo: 'op', estado: 'dev', fase: 'F6', color: '#E7A9F0', url: 'apps/ot/',
    icon: 'M9 3h6v3H9zM7 4.5H5V21h14V4.5h-2M9 13l2 2 4-4',
    modulos: [
      { id: 'mis', nombre: 'Mis trabajos' },
      { id: 'solicitudes', nombre: 'Solicitudes' },
      { id: 'ordenes', nombre: 'Órdenes de trabajo' },
      { id: 'pmp', nombre: 'Preventivo de la semana' },
      { id: 'capacidad', nombre: 'Capacidad' },
      { id: 'rol', nombre: 'Rol de guardia' },
      { id: 'dashboard', nombre: 'Dashboard gerencial' },
      { id: 'personal', nombre: 'Personal' },
      { id: 'config', nombre: 'Configuración' }
    ]
  },
  {
    id: 'inf', nombre: 'Informes técnicos', sub: 'Solicitudes de aprobación, fallas y evaluaciones',
    grupo: 'gest', estado: 'dev', fase: 'F9', color: '#C9A7FF', url: 'apps/inf/',
    icon: 'M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 15h4M14 17l1.6 1.6L19 15.2',
    modulos: [
      { id: 'informes', nombre: 'Informes' },
      { id: 'destinatarios', nombre: 'Destinatarios' },
      { id: 'almacenamiento', nombre: 'Almacenamiento' }
    ]
  },
  {
    id: 'plan', nombre: 'Plan de mantenimiento y OT', sub: 'Plan preventivo, programas de trabajo y órdenes de trabajo',
    grupo: 'gest', estado: 'dev', fase: 'F7', color: '#FF8FA3', url: 'apps/plan/',
    icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
    modulos: [
      { id: 'preventivo', nombre: 'Plan preventivo' },
      { id: 'programas', nombre: 'Programas de trabajo' }
    ]
  }
];

export const appPorId = (id) => APPS.find(a => a.id === id) || null;
