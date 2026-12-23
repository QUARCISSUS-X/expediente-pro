// Gestión del proyecto: tareas de gestión (las que no son partidas), eventos con repetición, equipo, matriz RACI y plan de comunicaciones.
// Modelo, normalización y ediciones; la lectura conjunta con el cronograma y la revisión del plan están en auditoria.ts.
import { type Resultados } from './types';
import { num, sumarDias, uid } from './util';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export type EstadoTarea = 'pendiente' | 'curso' | 'bloqueada' | 'completada';
export type Prioridad = 'alta' | 'media' | 'baja';
export type Repeticion = 'no' | 'semanal' | 'quincenal' | 'mensual';
/** '' = no participa; AR = la misma persona ejecuta y aprueba. */
export type RolRaci = '' | 'R' | 'A' | 'AR' | 'C' | 'I';

export interface Tarea {
  id: string;
  codigo: string; // T01, T02…
  nombre: string;
  fase: string;
  responsable: string;
  prioridad: Prioridad;
  estado: EstadoTarea;
  inicio: string;
  fin: string;
  avance: number; // 0..100
  hito: boolean; // sin duración: se cumple en su fecha
  predecesoras: string[]; // ids de otras tareas (fin-comienzo)
  partidaId: string;
  nota: string;
}

export interface EventoProyecto {
  id: string;
  titulo: string;
  fecha: string;
  hora: string; // hh:mm; vacío = todo el día
  repetir: Repeticion;
  hasta: string; // última fecha de la repetición; vacío = hasta el fin de obra
  responsable: string;
}

export interface PersonaEquipo {
  id: string;
  nombre: string;
  cargo: string;
}

export interface Comunicacion {
  id: string;
  informacion: string;
  audiencia: string;
  medio: string;
  frecuencia: string;
  responsable: string;
}

export interface Gestion {
  tareas: Tarea[];
  eventos: EventoProyecto[];
  equipo: PersonaEquipo[];
  /** Clave de fase (ver fasesRaci) → id de la persona → rol. */
  raci: Record<string, Record<string, RolRaci>>;
  comunicaciones: Comunicacion[];
}

export const ESTADOS_TAREA: { id: EstadoTarea; texto: string }[] = [
  { id: 'pendiente', texto: 'Pendiente' },
  { id: 'curso', texto: 'En curso' },
  { id: 'bloqueada', texto: 'Bloqueada' },
  { id: 'completada', texto: 'Completada' },
];
export const PRIORIDADES: { id: Prioridad; texto: string }[] = [
  { id: 'alta', texto: 'Alta' },
  { id: 'media', texto: 'Media' },
  { id: 'baja', texto: 'Baja' },
];
export const REPETICIONES: { id: Repeticion; texto: string }[] = [
  { id: 'no', texto: 'Una vez' },
  { id: 'semanal', texto: 'Cada semana' },
  { id: 'quincenal', texto: 'Cada dos semanas' },
  { id: 'mensual', texto: 'Cada mes' },
];
export const ROLES_RACI: { id: RolRaci; texto: string }[] = [
  { id: '', texto: '—' },
  { id: 'R', texto: 'R' },
  { id: 'A', texto: 'A' },
  { id: 'AR', texto: 'A/R' },
  { id: 'C', texto: 'C' },
  { id: 'I', texto: 'I' },
];
export const FASES_TAREA = ['Preparación', 'Permisos y contrato', 'Compras', 'Ejecución', 'Calidad y seguridad', 'Cierre'] as const;

export const gestionVacia = (): Gestion => ({ tareas: [], eventos: [], equipo: [], raci: {}, comunicaciones: [] });

/** Mientras se escribe el año, el navegador entrega fechas como 0202-12-22: no se aceptan. */
export const fechaRazonable = (iso: string): boolean => ISO.test(iso) && iso >= '2000-01-01' && iso < '2200-01-01';

// ------------------------------------------------------------ lectura de archivos

type Crudo = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const fecha = (v: unknown) => (ISO.test(texto(v)) ? texto(v) : '');
const uno = <T extends string>(v: unknown, lista: readonly { id: T }[], def: T): T => (lista.some((x) => x.id === v) ? (v as T) : def);
const objetos = (v: unknown): Crudo[] => (Array.isArray(v) ? v.filter((x): x is Crudo => !!x && typeof x === 'object') : []);
const acotar = (v: unknown) => Math.min(100, Math.max(0, num(v)));

export function normalizarGestion(x: unknown): Gestion {
  const g = (x && typeof x === 'object' ? x : {}) as Crudo;
  const raci: Gestion['raci'] = {};
  if (g.raci && typeof g.raci === 'object') {
    for (const [fase, roles] of Object.entries(g.raci as Record<string, unknown>)) {
      if (!roles || typeof roles !== 'object') continue;
      raci[fase] = Object.fromEntries(Object.entries(roles as Crudo).map(([p, rol]) => [p, uno(rol, ROLES_RACI, '')]));
    }
  }
  return {
    tareas: objetos(g.tareas).map((t) => ({
      id: texto(t.id) || uid('tar'),
      codigo: texto(t.codigo),
      nombre: texto(t.nombre),
      fase: texto(t.fase),
      responsable: texto(t.responsable),
      prioridad: uno(t.prioridad, PRIORIDADES, 'media'),
      estado: uno(t.estado, ESTADOS_TAREA, 'pendiente'),
      inicio: fecha(t.inicio),
      fin: fecha(t.fin),
      avance: acotar(t.avance),
      hito: t.hito === true,
      predecesoras: Array.isArray(t.predecesoras) ? t.predecesoras.filter((p): p is string => typeof p === 'string') : [],
      partidaId: texto(t.partidaId),
      nota: texto(t.nota),
    })),
    eventos: objetos(g.eventos).map((e) => ({ id: texto(e.id) || uid('eve'), titulo: texto(e.titulo), fecha: fecha(e.fecha), hora: /^\d{2}:\d{2}$/.test(texto(e.hora)) ? texto(e.hora) : '', repetir: uno(e.repetir, REPETICIONES, 'no'), hasta: fecha(e.hasta), responsable: texto(e.responsable) })),
    equipo: objetos(g.equipo).map((p) => ({ id: texto(p.id) || uid('per'), nombre: texto(p.nombre), cargo: texto(p.cargo) })),
    raci,
    comunicaciones: objetos(g.comunicaciones).map((k) => ({ id: texto(k.id) || uid('com'), informacion: texto(k.informacion), audiencia: texto(k.audiencia), medio: texto(k.medio), frecuencia: texto(k.frecuencia), responsable: texto(k.responsable) })),
  };
}

// ------------------------------------------------------------ ediciones (sobre el borrador de immer)

export function codigoSiguiente(tareas: readonly Tarea[]): string {
  const n = tareas.reduce((m, t) => Math.max(m, num(/^T(\d+)$/.exec(t.codigo)?.[1])), 0) + 1;
  return `T${String(n).padStart(2, '0')}`;
}

export function nuevaTarea(tareas: readonly Tarea[], datos: Partial<Tarea> = {}): Tarea {
  return {
    id: uid('tar'), codigo: codigoSiguiente(tareas), nombre: '', fase: FASES_TAREA[0], responsable: '', prioridad: 'media', estado: 'pendiente',
    inicio: '', fin: '', avance: 0, hito: false, predecesoras: [], partidaId: '', nota: '', ...datos,
  };
}

/** Estado y avance se mantienen coherentes: completada = 100 %, pendiente = 0 %; al reabrir, el avance baja de 100 %. */
export function conEstado(t: Tarea, estado: EstadoTarea): Tarea {
  const avance = estado === 'completada' ? 100 : estado === 'pendiente' ? 0 : Math.min(99, t.avance);
  return { ...t, estado, avance };
}

export function conAvance(t: Tarea, valor: number): Tarea {
  const avance = acotar(valor);
  if (avance >= 100) return { ...t, avance: 100, estado: 'completada' };
  if (t.estado === 'bloqueada') return { ...t, avance };
  return { ...t, avance, estado: avance > 0 ? 'curso' : 'pendiente' };
}

export function guardarTarea(g: Gestion, t: Tarea): void {
  const limpia = { ...t, fin: t.hito ? t.inicio : t.fin, predecesoras: t.predecesoras.filter((p) => p !== t.id) };
  const i = g.tareas.findIndex((x) => x.id === t.id);
  if (i < 0) g.tareas.push(limpia);
  else g.tareas[i] = limpia;
}

export function eliminarTarea(g: Gestion, id: string): void {
  g.tareas = g.tareas.filter((t) => t.id !== id).map((t) => (t.predecesoras.includes(id) ? { ...t, predecesoras: t.predecesoras.filter((p) => p !== id) } : t));
}

export function eliminarPersona(g: Gestion, id: string): void {
  g.equipo = g.equipo.filter((p) => p.id !== id);
  for (const roles of Object.values(g.raci)) delete roles[id];
}

export function asignarRol(g: Gestion, fase: string, persona: string, rol: RolRaci): void {
  g.raci[fase] = { ...g.raci[fase], [persona]: rol };
}

// ------------------------------------------------------------ consultas

export const abierta = (t: { estado: EstadoTarea }) => t.estado !== 'completada';
export const atrasada = (t: { estado: EstadoTarea; fin: string }, hoy: string) => abierta(t) && !!t.fin && t.fin < hoy;

/** Fechas en que ocurre un evento dentro de [desde, hasta]. */
export function ocurrencias(e: EventoProyecto, desde: string, hasta: string): string[] {
  if (!e.fecha) return [];
  const limite = e.hasta && e.hasta < hasta ? e.hasta : hasta;
  if (e.repetir === 'no') return e.fecha >= desde && e.fecha <= hasta ? [e.fecha] : [];
  const out: string[] = [];
  for (let k = 0, f = e.fecha; f <= limite && k < 2000; k++, f = siguiente(e, k)) if (f >= desde) out.push(f);
  return out;
}

function siguiente(e: EventoProyecto, k: number): string {
  if (e.repetir !== 'mensual') return sumarDias(e.fecha, k * (e.repetir === 'semanal' ? 7 : 14));
  const [a, m, d] = e.fecha.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + k + 1, 0));
  return `${ultimo.toISOString().slice(0, 8)}${String(Math.min(d, ultimo.getUTCDate())).padStart(2, '0')}`;
}

export interface FaseRaci { clave: string; nombre: string }

/** Filas de la matriz RACI: los títulos de primer nivel del presupuesto y las fases que usan las tareas. */
export function fasesRaci(r: Resultados, g: Gestion): FaseRaci[] {
  const fases = [...new Set(g.tareas.map((t) => t.fase).filter(Boolean))];
  return [
    ...fases.map((f) => ({ clave: `f:${f}`, nombre: f })),
    ...r.filas.filter((f) => f.esTitulo && f.nivel === 1).map((f) => ({ clave: `p:${f.partida.id}`, nombre: `${f.partida.codigo} ${f.partida.descripcion}` })),
  ];
}

/** Regla de la matriz: un solo aprobador (A) y al menos un ejecutor (R) por fase. Devuelve '' si cumple. */
export function errorRaci(g: Gestion, clave: string): string {
  const ids = new Set(g.equipo.map((p) => p.id));
  const roles = Object.entries(g.raci[clave] ?? {}).filter(([id]) => ids.has(id)).map(([, rol]) => rol);
  const aprueban = roles.filter((x) => x === 'A' || x === 'AR').length;
  const ejecutan = roles.filter((x) => x === 'R' || x === 'AR').length;
  if (aprueban === 0) return 'Falta quien aprueba (A)';
  if (aprueban > 1) return 'Hay más de un aprobador (A)';
  return ejecutan === 0 ? 'Falta quien ejecuta (R)' : '';
}

// ------------------------------------------------------------ plantilla de arranque y cierre

type Modelo = { clave: string; nombre: string; fase: string; ini: number; fin?: number; tras?: string[]; prioridad?: Prioridad; desde?: 'fin' };
/** Días calendario respecto del inicio de obra (o del fin, en el cierre). Sin `fin` es un hito. */
const PLANTILLA: Modelo[] = [
  { clave: 'contrato', nombre: 'Firma del contrato', fase: 'Permisos y contrato', ini: -42, prioridad: 'alta' },
  { clave: 'plan', nombre: 'Plan de trabajo y cronograma aprobado', fase: 'Preparación', ini: -38, fin: -29, tras: ['contrato'], prioridad: 'alta' },
  { clave: 'seguros', nombre: 'Seguros de obra y del personal', fase: 'Permisos y contrato', ini: -38, fin: -24, tras: ['contrato'] },
  { clave: 'permisos', nombre: 'Permisos y licencias', fase: 'Permisos y contrato', ini: -38, fin: -10, tras: ['contrato'], prioridad: 'alta' },
  { clave: 'seguridad', nombre: 'Plan de seguridad y salud en obra', fase: 'Calidad y seguridad', ini: -25, fin: -15, tras: ['plan'] },
  { clave: 'personal', nombre: 'Contratación del personal clave', fase: 'Preparación', ini: -25, fin: -10, tras: ['plan'] },
  { clave: 'compras', nombre: 'Compra de los materiales de la primera etapa', fase: 'Compras', ini: -25, fin: -6, tras: ['plan'], prioridad: 'alta' },
  { clave: 'terreno', nombre: 'Entrega del terreno', fase: 'Preparación', ini: -14, tras: ['contrato'], prioridad: 'alta' },
  { clave: 'provisionales', nombre: 'Almacén, oficina y servicios provisionales', fase: 'Preparación', ini: -11, fin: -4, tras: ['terreno'] },
  { clave: 'arranque', nombre: 'Reunión de arranque', fase: 'Preparación', ini: -1, tras: ['permisos', 'personal', 'provisionales'] },
  { clave: 'observaciones', nombre: 'Levantamiento de observaciones', fase: 'Cierre', ini: 3, fin: 14, desde: 'fin' },
  { clave: 'recepcion', nombre: 'Recepción de la obra', fase: 'Cierre', ini: 19, tras: ['observaciones'], prioridad: 'alta', desde: 'fin' },
  { clave: 'liquidacion', nombre: 'Planos finales, dossier y liquidación', fase: 'Cierre', ini: 23, fin: 50, tras: ['recepcion'], desde: 'fin' },
];

/** Agrega las tareas habituales de arranque y cierre, con fechas según el cronograma. No repite las que ya existen por nombre. */
export function agregarPlantilla(r: Resultados, g: Gestion): number {
  const ids = new Map(PLANTILLA.map((m) => [m.clave, g.tareas.find((t) => t.nombre === m.nombre)?.id ?? uid('tar')]));
  let n = 0;
  for (const m of PLANTILLA) {
    if (g.tareas.some((t) => t.nombre === m.nombre)) continue;
    const base = m.desde === 'fin' ? r.programa.fin : r.programa.inicio;
    const inicio = sumarDias(base, m.ini);
    g.tareas.push(nuevaTarea(g.tareas, {
      id: ids.get(m.clave)!, nombre: m.nombre, fase: m.fase, inicio, fin: m.fin === undefined ? inicio : sumarDias(base, m.fin), hito: m.fin === undefined,
      prioridad: m.prioridad ?? 'media', predecesoras: (m.tras ?? []).map((k) => ids.get(k)!),
    }));
    n++;
  }
  return n;
}
