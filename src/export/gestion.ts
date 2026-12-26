// Salidas de la gestión del proyecto: hojas de Excel (tareas, revisión del plan, hitos, RACI, comunicaciones) y calendario .ics
// para Google Calendar, Outlook o el teléfono.
import { auditar, type EntradaCalendario, NOMBRE_HALLAZGO, proyectarTareas, textoHito } from '../engine/auditoria';
import type { Control } from '../engine/control';
import { errorRaci, ESTADOS_TAREA, fasesRaci, PRIORIDADES } from '../engine/gestion';
import type { Resultados } from '../engine/types';
import { fechaCorta, sumarDias } from '../engine/util';
import type { Fila, Tabla } from './tablas';

const T = (clave: string, titulo: string, cabecera: string[], filas: Fila['celdas'][], anchos: number[], numericas: number[] = []): Tabla => ({
  clave, titulo, cabecera, anchos, filas: filas.map((celdas) => ({ celdas })),
  alinear: cabecera.map((_, i) => (numericas.includes(i) ? 'r' : 'l')), decimales: cabecera.map((_, i) => (numericas.includes(i) ? 0 : null)),
});
const fc = (s: string | undefined) => (s ? fechaCorta(s) : '');

export function tablasGestion(r: Resultados, c: Control, fecha: string): { hoja: string; tabla: Tabla }[] {
  const g = c.gestion;
  const a = auditar(r, c, fecha);
  const proy = proyectarTareas(r, g.tareas, fecha);
  const codigo = new Map(g.tareas.map((t) => [t.id, t.codigo]));
  const estado = new Map(ESTADOS_TAREA.map((e) => [e.id, e.texto]));
  const prioridad = new Map(PRIORIDADES.map((e) => [e.id, e.texto]));
  return [
    { hoja: 'Tareas', tabla: T('ctl_tareas', 'TAREAS DE GESTIÓN', ['Cód.', 'Tarea', 'Fase', 'Responsable', 'Prioridad', 'Estado', 'Inicio', 'Fin', 'Fin proyectado', 'Avance (%)', 'Predecesoras', 'Nota'],
      g.tareas.map((t) => [t.codigo, t.nombre, t.fase, t.responsable, prioridad.get(t.prioridad) ?? '', estado.get(t.estado) ?? '', fc(t.inicio), fc(t.fin), fc(proy.get(t.id)?.fin), t.avance, t.predecesoras.map((p) => codigo.get(p) ?? '').filter(Boolean).join(', '), t.nota]),
      [8, 44, 20, 20, 11, 13, 12, 12, 14, 11, 16, 36], [9]) },
    { hoja: 'Revisión del plan', tabla: T('ctl_revision', `REVISIÓN DEL PLAN AL ${fc(fecha)}`, ['Tipo', 'Cód.', 'Tarea o partida', 'Responsable', 'Problema', 'Acción sugerida'],
      a.hallazgos.map((h) => [NOMBRE_HALLAZGO[h.tipo], h.codigo, h.nombre, h.responsable, h.problema, h.accion]), [16, 10, 44, 20, 56, 46]) },
    { hoja: 'Hitos', tabla: T('ctl_hitos', 'HITOS: COMPROMISO CONTRA FECHA PREVISTA', ['Hito', 'Compromiso', 'Fecha prevista', 'Margen (días lab.)', 'Evaluación'],
      a.hitos.map((h) => [h.nombre, fc(h.compromiso), fc(h.prevista), h.margen, textoHito(h)]), [50, 13, 15, 14, 40], [3]) },
    { hoja: 'Matriz RACI', tabla: T('ctl_raci', 'MATRIZ DE RESPONSABILIDADES (R ejecuta · A aprueba · C se le consulta · I se le informa)', ['Fase', ...g.equipo.map((p) => (p.cargo ? `${p.nombre} (${p.cargo})` : p.nombre)), 'Observación'],
      g.equipo.length ? fasesRaci(r, g).map((f) => [f.nombre, ...g.equipo.map((p) => (g.raci[f.clave]?.[p.id] ?? '').replace('AR', 'A/R')), errorRaci(g, f.clave)]) : [], [44, ...g.equipo.map(() => 18), 30]) },
    { hoja: 'Comunicaciones', tabla: T('ctl_comunicaciones', 'PLAN DE COMUNICACIONES', ['Qué se informa', 'A quién', 'Medio', 'Frecuencia', 'Responsable'],
      g.comunicaciones.map((k) => [k.informacion, k.audiencia, k.medio, k.frecuencia, k.responsable]), [44, 30, 20, 16, 24]) },
  ];
}

// ------------------------------------------------------------ calendario .ics (RFC 5545)

const escapar = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const compacta = (iso: string) => iso.replace(/-/g, '');

/** Parte las líneas de más de 75 octetos sin cortar un carácter (tildes y eñes ocupan dos). */
function plegar(linea: string): string {
  const enc = new TextEncoder();
  const partes: string[] = [];
  let actual = '';
  let bytes = 0;
  for (const ch of linea) {
    const n = enc.encode(ch).length;
    if (bytes + n > (partes.length ? 74 : 75)) { partes.push(actual); actual = ''; bytes = 0; }
    actual += ch;
    bytes += n;
  }
  return [...partes, actual].join('\r\n ');
}

/** Archivo de calendario con las entradas dadas; las que no tienen hora ocupan todo el día. `sello` es la fecha y hora de emisión. */
export function generarIcs(nombre: string, entradas: EntradaCalendario[], sello: Date = new Date()): string {
  const dtstamp = `${sello.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const lineas = entradas.flatMap((e) => [
    'BEGIN:VEVENT',
    `UID:${e.id}-${e.tipo}@expediente-pro`,
    `DTSTAMP:${dtstamp}`,
    ...(e.hora
      ? [`DTSTART:${compacta(e.fecha)}T${e.hora.replace(':', '')}00`, 'DURATION:PT1H']
      : [`DTSTART;VALUE=DATE:${compacta(e.fecha)}`, `DTEND;VALUE=DATE:${compacta(sumarDias(e.fecha, 1))}`]),
    `SUMMARY:${escapar(e.texto)}`,
    ...(e.detalle ? [`DESCRIPTION:${escapar(e.detalle)}`] : []),
    'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Expediente Pro//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escapar(nombre)}`, ...lineas, 'END:VCALENDAR'].map(plegar).join('\r\n') + '\r\n';
}
