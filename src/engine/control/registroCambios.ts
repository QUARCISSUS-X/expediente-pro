// Nombre de cada cambio del control de obra para la bitácora: qué apartado cambió y si fue registro nuevo, edición o eliminación.
import type { Control } from './modelo';

/** Apartados con nombre propio; un apartado con partes (kanban, calidad…) puede nombrar también cada parte. */
const NOMBRES: Record<keyof Control, string> = {
  lineaBase: 'Línea base',
  cortes: 'Cortes de avance',
  cambios: 'Control de cambios',
  riesgos: 'Riesgos',
  registros: 'Cuaderno de obra y consultas',
  indices: 'Índices unificados',
  hitos: 'Hitos',
  fases: 'Planificación por fases',
  restricciones: 'Restricciones',
  semanas: 'Plan semanal',
  frentes: 'Frentes de trabajo',
  mediciones: 'Rendimientos',
  cartas: 'Cartas balance',
  perdidas: 'Pérdidas',
  inspecciones: 'Inspecciones',
  ishikawas: 'Causa y efecto',
  dmaic: 'Proyectos DMAIC',
  series: 'Series de calidad',
  riesgo: 'Análisis de riesgo',
  ccpm: 'Cadena crítica',
  kanban: 'Kanban de materiales',
  calidad: 'Plan de calidad',
  valor: 'Ingeniería de valor',
  valorizarLiberado: 'Criterio de valorización',
  plantillasInforme: 'Plantillas de informe',
  adjuntos: 'Fotos y adjuntos',
  gestion: 'Gestión del proyecto',
  costos: 'Costos de obra',
};

const PARTES: Partial<Record<keyof Control, Record<string, string>>> = {
  calidad: { puntos: 'Plan de inspección', protocolos: 'Protocolos', pnc: 'Producto no conforme' },
  costos: { ordenes: 'Órdenes de compra y servicio', gastos: 'Gastos de obra' },
  gestion: { tareas: 'Tareas', eventos: 'Eventos del calendario', equipo: 'Equipo', raci: 'Matriz RACI', comunicaciones: 'Plan de comunicaciones' },
};

type Objeto = Record<string, unknown>;
const esObjeto = (x: unknown): x is Objeto => !!x && typeof x === 'object';

/** Igualdad de contenido. Lo que no se editó conserva su referencia (immer), así que casi nunca se recorre entero. */
function igual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!esObjeto(a) || !esObjeto(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => k in b && igual(a[k], b[k]));
}

function accion(antes: unknown, despues: unknown): string {
  const cuenta = (x: unknown) => (Array.isArray(x) ? x.length : x === null || x === undefined ? 0 : 1);
  const d = cuenta(despues) - cuenta(antes);
  return d > 0 ? 'registro nuevo' : d < 0 ? 'eliminación' : 'edición';
}

/** Acción de un apartado con partes: manda la primera lista que creció o se redujo. */
function accionDePartes(antes: Objeto, despues: Objeto): string {
  const acciones = Object.keys(despues).filter((k) => !igual(antes[k], despues[k])).map((k) => (Array.isArray(despues[k]) ? accion(antes[k], despues[k]) : 'edición'));
  return acciones.find((x) => x !== 'edición') ?? 'edición';
}

/** Texto para la bitácora («Restricciones: registro nuevo»); vacío si no cambió nada. */
export function describirCambioControl(antes: Control, despues: Control): string {
  const textos: string[] = [];
  for (const k of Object.keys(NOMBRES) as (keyof Control)[]) {
    const a: unknown = antes[k];
    const b: unknown = despues[k];
    if (igual(a, b)) continue;
    const partes = PARTES[k];
    if (!esObjeto(a) || !esObjeto(b) || Array.isArray(b)) textos.push(`${NOMBRES[k]}: ${accion(a, b)}`);
    else if (k === 'lineaBase') textos.push(`${NOMBRES[k]}: edición`); // actualizarla puede quitar partidas, pero no la elimina
    else if (!partes) textos.push(`${NOMBRES[k]}: ${accionDePartes(a, b)}`);
    else for (const p of Object.keys(partes)) if (!igual(a[p], b[p])) textos.push(`${partes[p]}: ${Array.isArray(b[p]) ? accion(a[p], b[p]) : 'edición'}`);
  }
  return textos.join(' · ');
}
