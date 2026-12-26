// Lectura conjunta de tareas y partidas para la gestión del proyecto: tablero, proyección de fechas, revisión del plan
// (atrasos, riesgos, precedencias, hitos, sobrecarga) y calendario. Son reglas fijas: nada de esto se guarda.
import { calendarioDe, type Control, ejecutadoHasta } from './control';
import { abierta, atrasada, type EstadoTarea, ocurrencias, type Prioridad, type Tarea } from './gestion';
import { recibido } from './kanban';
import { metradosVigentes, todasLasRestricciones } from './integracion';
import { type Calendario, construirRed } from './schedule';
import type { Resultados } from './types';
import { fechaCorta, num, redondear, sumarDias } from './util';

export const DIAS_AVISO = 5; // días laborables para avisar que algo vence
export const AVANCE_MINIMO = 80; // % que debería tener lo que está por vencer
const DESFASE_AVANCE = 20; // puntos de avance por debajo del tiempo transcurrido
export const MARGEN_JUSTO = 5; // días laborables de margen con que un hito se considera ajustado
export const MAX_SIMULTANEAS = 3; // tareas abiertas a la vez por persona
const HORIZONTE_CARGA = 20; // días laborables hacia adelante en que se mide la carga
const SIN_FASE = 'Sin fase';

// ------------------------------------------------------------ elementos del tablero

export interface ItemGestion {
  id: string;
  origen: 'tarea' | 'partida';
  codigo: string;
  nombre: string;
  fase: string;
  responsable: string;
  prioridad: Prioridad;
  estado: EstadoTarea;
  inicio: string;
  fin: string;
  avance: number;
  hito: boolean;
  atrasada: boolean;
  critica: boolean;
  partidaId: string;
  motivo: string; // por qué una partida está bloqueada
}

/**
 * Tareas de gestión y partidas del cronograma en una sola lista. Las partidas no se registran aquí: su avance sale de los
 * cortes, sus fechas de la línea base (o del cronograma si no hay), su responsable del frente y su bloqueo de las restricciones vencidas.
 */
export function itemsGestion(r: Resultados, c: Control, fecha: string): ItemGestion[] {
  const tareas = c.gestion.tareas.map((t): ItemGestion => ({
    id: t.id, origen: 'tarea', codigo: t.codigo, nombre: t.nombre, fase: t.fase || SIN_FASE, responsable: t.responsable, prioridad: t.prioridad, estado: t.estado,
    inicio: t.inicio, fin: t.fin, avance: t.avance, hito: t.hito, atrasada: atrasada(t, fecha), critica: false, partidaId: t.partidaId, motivo: '',
  }));
  return [...tareas, ...itemsPartidas(r, c, fecha)];
}

/** Hay obra que controlar: sin línea base ni cortes, las partidas son solo un plan y no se marcan como atrasadas. */
const enObra = (c: Control) => !!c.lineaBase || c.cortes.length > 0;

function itemsPartidas(r: Resultados, c: Control, fecha: string): ItemGestion[] {
  const fases = new Map<string, string>();
  let titulo = SIN_FASE;
  for (const f of r.filas) {
    if (f.esTitulo && f.nivel === 1) titulo = f.partida.descripcion;
    else if (!f.esTitulo) fases.set(f.partida.id, titulo);
  }
  const base = new Map((c.lineaBase?.partidas ?? []).map((b) => [b.id, b]));
  const hecho = ejecutadoHasta(c, fecha);
  const vigente = metradosVigentes(r, c);
  const bloqueos = new Map<string, string>();
  for (const x of todasLasRestricciones(r, c, fecha)) if (!x.liberada && x.fechaRequerida && x.fechaRequerida <= fecha && !bloqueos.has(x.partidaId)) bloqueos.set(x.partidaId, `${x.tipo}: ${x.descripcion}`);
  const encargado = new Map(c.frentes.flatMap((f) => f.partidas.map((id) => [id, f.responsable] as const)));
  // una partida que un deductivo dejó sin metrado ya no se ejecuta
  return r.programa.actividades.filter((a) => (vigente[a.partidaId] ?? a.metrado) > 0).map((a): ItemGestion => {
    const total = vigente[a.partidaId] ?? a.metrado;
    const avance = Math.min(100, redondear((num(hecho[a.partidaId]) / total) * 100, 1));
    const motivo = avance < 100 ? bloqueos.get(a.partidaId) ?? '' : '';
    const estado: EstadoTarea = avance >= 100 ? 'completada' : motivo ? 'bloqueada' : avance > 0 ? 'curso' : 'pendiente';
    const { inicio, fin } = base.get(a.partidaId) ?? a;
    return {
      id: a.partidaId, origen: 'partida', codigo: a.codigo, nombre: a.descripcion, fase: fases.get(a.partidaId) ?? SIN_FASE, responsable: encargado.get(a.partidaId) ?? '',
      prioridad: a.critica ? 'alta' : 'media', estado, inicio, fin, avance, hito: false, atrasada: enObra(c) && atrasada({ estado, fin }, fecha), critica: a.critica, partidaId: a.partidaId, motivo,
    };
  });
}

// ------------------------------------------------------------ proyección de las tareas

export interface Proyeccion { inicio: string; fin: string }

/** Primer día en que puede empezar una tarea después de su predecesora (los hitos no consumen el día). */
const despuesDe = (r: Resultados, pred: Tarea, finPred: string, t: Tarea) => (pred.hito || t.hito ? finPred : calendarioDe(r, sumarDias(finPred, 1)).fecha(0));

function redTareas(tareas: readonly Tarea[], errores: string[] = []) {
  return construirRed(tareas.map((t) => ({ id: t.id, codigo: t.codigo, predecesoras: t.predecesoras.map((id) => ({ id, tipo: 'FC' as const, desfase: 0 })) })), errores);
}

/** Fechas probables a la fecha de corte (ese día ya cuenta como trabajado): lo no iniciado no puede empezar antes de hoy ni de sus predecesoras; lo iniciado termina cuando se haga lo que falta. */
export function proyectarTareas(r: Resultados, todas: readonly Tarea[], fecha: string): Map<string, Proyeccion> {
  const tareas = todas.filter((t) => t.inicio && t.fin && t.fin >= t.inicio);
  const red = redTareas(tareas);
  const out = new Map<string, Proyeccion>();
  for (const i of red.orden) {
    const t = tareas[i];
    if (!abierta(t)) { out.set(t.id, { inicio: t.inicio, fin: t.fin }); continue; }
    const dias = Math.max(1, calendarioDe(r, t.inicio).laborablesEntre(t.inicio, t.fin));
    if (t.avance > 0 || t.estado === 'curso') {
      const falta = Math.max(1, Math.ceil((dias * (100 - t.avance)) / 100));
      const fin = calendarioDe(r, sumarDias(fecha, 1)).fecha(falta - 1);
      out.set(t.id, { inicio: t.inicio, fin: fin > t.fin ? fin : t.fin });
      continue;
    }
    const inicio = red.preds[i].reduce((m, p) => {
      const pred = tareas[p.i];
      const desde = despuesDe(r, pred, out.get(pred.id)?.fin ?? pred.fin, t);
      return desde > m ? desde : m;
    }, t.inicio > fecha ? t.inicio : t.hito ? fecha : calendarioDe(r, sumarDias(fecha, 1)).fecha(0));
    const movida = inicio > t.inicio;
    out.set(t.id, t.hito ? { inicio, fin: inicio } : { inicio, fin: movida ? calendarioDe(r, inicio).fecha(dias - 1) : t.fin });
  }
  return out;
}

// ------------------------------------------------------------ revisión del plan

export type TipoHallazgo = 'atrasada' | 'riesgo' | 'bloqueada' | 'precedencia' | 'responsable' | 'sobrecarga' | 'datos';
export const NOMBRE_HALLAZGO: Record<TipoHallazgo, string> = {
  atrasada: 'Atrasada', riesgo: 'En riesgo', bloqueada: 'Bloqueada', precedencia: 'Precedencia', responsable: 'Sin responsable', sobrecarga: 'Sobrecarga', datos: 'Datos',
};

export interface Hallazgo {
  tipo: TipoHallazgo;
  nivel: 'error' | 'advertencia';
  codigo: string;
  nombre: string;
  responsable: string;
  problema: string;
  accion: string;
  peso: number; // orden de urgencia
  tareaId?: string;
  partidaId?: string;
}

export interface EvaluacionHito {
  nombre: string;
  compromiso: string;
  prevista: string;
  margen: number | null; // días laborables; negativo = atraso
  estado: 'cumplido' | 'cumple' | 'ajustado' | 'incumple' | 'sin_dato';
}

export function textoHito(h: EvaluacionHito): string {
  if (h.estado === 'cumplido') return 'Cumplido';
  if (h.estado === 'sin_dato' || h.margen === null) return 'Sin fecha para comparar';
  if (h.estado === 'incumple') return `No llega: ${dia(-h.margen)} tarde`;
  return h.margen === 0 ? 'Cumple, sin margen' : `Cumple, con ${dia(h.margen)} de margen`;
}

export interface CargaPersona { responsable: string; abiertas: number; atrasadas: number; simultaneas: number }

export interface Auditoria {
  items: ItemGestion[];
  hallazgos: Hallazgo[];
  hitos: EvaluacionHito[];
  carga: CargaPersona[];
  porEstado: Record<EstadoTarea, number>;
  porFase: { fase: string; avance: number; items: number }[];
  avance: number; // % ponderado por duración
  atrasadas: number;
}

const dia = (n: number) => `${n} ${n === 1 ? 'día laborable' : 'días laborables'}`;

export function auditar(r: Resultados, c: Control, fecha: string): Auditoria {
  const items = itemsGestion(r, c, fecha);
  // un solo calendario desde la primera fecha: su acumulado en caché evita contar día por día en cada elemento
  const primera = [fecha, ...items.flatMap((x) => [x.inicio, x.fin]), ...c.hitos.map((h) => h.fecha)].reduce((m, f) => (f && f < m ? f : m), fecha);
  const cal = calendarioDe(r, primera);
  const proy = proyectarTareas(r, c.gestion.tareas, fecha);
  const carga = cargaPorPersona(r, items, fecha);
  const hallazgos = [
    ...items.filter((x) => x.origen === 'tarea' || enObra(c)).flatMap((x) => hallazgosDeItem(cal, x, fecha)),
    ...hallazgosPrecedencia(r, c, items),
    ...hallazgosDatos(c.gestion.tareas),
    ...carga.filter((k) => k.simultaneas > MAX_SIMULTANEAS).map((k): Hallazgo => ({
      tipo: 'sobrecarga', nivel: 'advertencia', codigo: '', nombre: k.responsable, responsable: k.responsable, peso: 20 + k.simultaneas,
      problema: `Tiene hasta ${k.simultaneas} tareas abiertas a la vez en las próximas cuatro semanas.`, accion: 'Repartir tareas o mover las que no son urgentes.',
    })),
  ].sort((a, b) => b.peso - a.peso || a.codigo.localeCompare(b.codigo));
  const porEstado: Record<EstadoTarea, number> = { pendiente: 0, curso: 0, bloqueada: 0, completada: 0 };
  for (const x of items) porEstado[x.estado]++;
  const peso = (x: ItemGestion) => (x.hito || !x.inicio || !x.fin ? 1 : Math.max(1, cal.laborablesEntre(x.inicio, x.fin)));
  const ponderar = (xs: ItemGestion[]) => {
    const total = xs.reduce((s, x) => s + peso(x), 0);
    return total ? redondear(xs.reduce((s, x) => s + peso(x) * x.avance, 0) / total, 1) : 0;
  };
  const fases = [...new Set(items.map((x) => x.fase))];
  return {
    items, hallazgos, hitos: evaluarHitos(r, c, cal, proy, fecha), carga, porEstado,
    porFase: fases.map((fase) => { const xs = items.filter((x) => x.fase === fase); return { fase, avance: ponderar(xs), items: xs.length }; }),
    avance: ponderar(items), atrasadas: items.filter((x) => x.atrasada).length,
  };
}

/** Las acciones más urgentes: una por tarea o partida. */
export function accionesUrgentes(a: Auditoria, n = 3): Hallazgo[] {
  const vistos = new Set<string>();
  return a.hallazgos.filter((h) => { const k = `${h.codigo}|${h.nombre}`; if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, n);
}

function hallazgosDeItem(cal: Calendario, x: ItemGestion, fecha: string): Hallazgo[] {
  if (!abierta(x)) return [];
  const comun = { codigo: x.codigo, nombre: x.nombre, responsable: x.responsable, ...(x.origen === 'tarea' ? { tareaId: x.id } : { partidaId: x.partidaId }) };
  const urgencia = (x.critica || x.prioridad === 'alta' ? 15 : 0);
  const out: Hallazgo[] = [];
  if (x.atrasada) {
    const dias = cal.laborablesEntre(sumarDias(x.fin, 1), fecha);
    out.push({ ...comun, tipo: 'atrasada', nivel: 'error', peso: 100 + urgencia + Math.min(60, dias), problema: `Debió terminar el ${fechaCorta(x.fin)} (${dia(dias)} de atraso) y va en ${x.avance} %.`, accion: x.origen === 'partida' ? 'Definir la recuperación: más cuadrillas, otro turno o reprogramar.' : 'Terminarla o acordar una fecha nueva.' });
  } else if (x.inicio && x.fin && x.inicio <= fecha) {
    const total = Math.max(1, cal.laborablesEntre(x.inicio, x.fin));
    const pasados = cal.laborablesEntre(x.inicio, fecha);
    const quedan = cal.laborablesEntre(sumarDias(fecha, 1), x.fin);
    const tiempo = Math.round((pasados / total) * 100);
    if (quedan <= DIAS_AVISO && x.avance < AVANCE_MINIMO && !x.hito) out.push({ ...comun, tipo: 'riesgo', nivel: 'advertencia', peso: 60 + urgencia + (DIAS_AVISO - quedan), problema: `${quedan === 0 ? 'Vence hoy' : `Vence en ${dia(quedan)}`} y va en ${x.avance} %.`, accion: 'Confirmar qué falta y si llega a la fecha.' });
    else if (tiempo - x.avance > DESFASE_AVANCE && !x.hito) out.push({ ...comun, tipo: 'riesgo', nivel: 'advertencia', peso: 40 + urgencia, problema: `Pasó el ${tiempo} % de su tiempo y va en ${x.avance} %.`, accion: 'Revisar el ritmo y corregirlo antes de que se atrase.' });
  }
  if (x.estado === 'bloqueada') out.push({ ...comun, tipo: 'bloqueada', nivel: x.atrasada ? 'error' : 'advertencia', peso: 70 + urgencia, problema: x.motivo || 'Está marcada como bloqueada.', accion: x.origen === 'partida' ? 'Liberar la restricción en Last Planner.' : 'Resolver lo que la detiene.' });
  if (x.origen === 'tarea' && !x.responsable.trim()) out.push({ ...comun, tipo: 'responsable', nivel: 'advertencia', peso: 30 + urgencia, problema: 'No tiene responsable.', accion: 'Asignar a una persona.' });
  return out;
}

function hallazgosPrecedencia(r: Resultados, c: Control, items: ItemGestion[]): Hallazgo[] {
  const out: Hallazgo[] = [];
  const porId = new Map(c.gestion.tareas.map((t) => [t.id, t]));
  for (const t of c.gestion.tareas) {
    if (!abierta(t) || !t.inicio) continue;
    for (const p of t.predecesoras.map((id) => porId.get(id))) {
      if (!p?.fin || !(p.hito || t.hito ? t.inicio < p.fin : t.inicio <= p.fin)) continue;
      out.push({ tipo: 'precedencia', nivel: 'error', codigo: t.codigo, nombre: t.nombre, responsable: t.responsable, tareaId: t.id, peso: 80, problema: `Empieza el ${fechaCorta(t.inicio)}, antes de que termine ${p.codigo} ${p.nombre} (${fechaCorta(p.fin)}).`, accion: 'Corregir las fechas o la predecesora.' });
    }
  }
  // en obra: avance en una partida cuya predecesora fin-comienzo no ha empezado
  const avance = new Map(items.filter((x) => x.origen === 'partida').map((x) => [x.id, x]));
  for (const a of r.programa.actividades) {
    const x = avance.get(a.partidaId);
    if (!x || x.avance <= 0) continue;
    for (const pr of a.predecesoras) {
      const p = avance.get(pr.id);
      if (pr.tipo !== 'FC' || pr.desfase < 0 || !p || p.avance > 0) continue;
      out.push({ tipo: 'precedencia', nivel: 'advertencia', codigo: x.codigo, nombre: x.nombre, responsable: x.responsable, partidaId: x.partidaId, peso: 50, problema: `Tiene ${x.avance} % de avance y su predecesora ${p.codigo} no registra ninguno.`, accion: 'Revisar los metrados de los cortes o la secuencia.' });
    }
  }
  return out;
}

function hallazgosDatos(tareas: readonly Tarea[]): Hallazgo[] {
  const errores: string[] = [];
  redTareas(tareas, errores);
  const de = (t: Tarea, problema: string, accion: string): Hallazgo => ({ tipo: 'datos', nivel: 'error', codigo: t.codigo, nombre: t.nombre, responsable: t.responsable, tareaId: t.id, peso: 90, problema, accion });
  return [
    ...errores.map((e): Hallazgo => ({ tipo: 'datos', nivel: 'error', codigo: '', nombre: 'Predecesoras de las tareas', responsable: '', peso: 95, problema: e, accion: 'Quitar una de las predecesoras del ciclo.' })),
    ...tareas.filter((t) => abierta(t) && (!t.inicio || !t.fin)).map((t) => de(t, 'No tiene fechas.', 'Completar inicio y fin.')),
    ...tareas.filter((t) => t.inicio && t.fin && t.fin < t.inicio).map((t) => de(t, 'Termina antes de empezar.', 'Corregir las fechas.')),
  ];
}

function evaluarHitos(r: Resultados, c: Control, cal: Calendario, proy: Map<string, Proyeccion>, fecha: string): EvaluacionHito[] {
  const plan = new Map(r.programa.actividades.map((a) => [a.partidaId, a.fin]));
  const evaluar = (nombre: string, compromiso: string, prevista: string, cumplido: boolean): EvaluacionHito => {
    if (cumplido) return { nombre, compromiso, prevista, margen: null, estado: 'cumplido' };
    if (!compromiso || !prevista) return { nombre, compromiso, prevista, margen: null, estado: 'sin_dato' };
    const tarde = prevista > compromiso;
    const [a, b] = tarde ? [compromiso, prevista] : [prevista, compromiso];
    const dias = cal.laborablesEntre(sumarDias(a, 1), b);
    return { nombre, compromiso, prevista, margen: tarde ? -dias : dias, estado: tarde ? 'incumple' : dias <= MARGEN_JUSTO ? 'ajustado' : 'cumple' };
  };
  return [
    // hitos de Last Planner: fin de su partida en el cronograma (si ya pasó y no se cumplió, hoy)
    ...c.hitos.map((h) => {
      const fin = plan.get(h.partidaId) ?? '';
      const prevista = h.cumplido ? h.fechaReal || h.fecha : fin && fin < fecha ? fecha : fin;
      return evaluar(h.nombre, h.fecha, prevista, h.cumplido);
    }),
    ...c.gestion.tareas.filter((t) => t.hito).map((t) => evaluar(`${t.codigo} ${t.nombre}`, t.fin, proy.get(t.id)?.fin ?? '', !abierta(t))),
  ].sort((a, b) => (a.compromiso || '9999').localeCompare(b.compromiso || '9999'));
}

/** Carga por responsable. Las simultáneas cuentan solo tareas de gestión: es normal que un frente lleve varias partidas a la vez. */
function cargaPorPersona(r: Resultados, items: ItemGestion[], fecha: string): CargaPersona[] {
  const cal = calendarioDe(r, fecha);
  const dias = Array.from({ length: HORIZONTE_CARGA }, (_, i) => cal.fecha(i));
  const mapa = new Map<string, ItemGestion[]>();
  for (const x of items) if (abierta(x) && x.responsable.trim()) mapa.set(x.responsable.trim(), [...(mapa.get(x.responsable.trim()) ?? []), x]);
  return [...mapa.entries()]
    .map(([responsable, xs]) => {
      const tareas = xs.filter((x) => x.origen === 'tarea' && !x.hito && x.inicio && x.fin);
      // lo atrasado sigue ocupando a la persona desde hoy
      const simultaneas = Math.max(0, ...dias.map((d, i) => tareas.filter((t) => t.inicio <= d && (t.fin >= d || (i === 0 && t.atrasada))).length));
      return { responsable, abiertas: xs.length, atrasadas: xs.filter((x) => x.atrasada).length, simultaneas };
    })
    .sort((a, b) => b.simultaneas - a.simultaneas || b.abiertas - a.abiertas);
}

// ------------------------------------------------------------ calendario

export type TipoEntrada = 'feriado' | 'evento' | 'hito' | 'tarea' | 'partida' | 'corte' | 'consulta' | 'restriccion' | 'material';
export const TIPOS_ENTRADA: { id: TipoEntrada; texto: string }[] = [
  { id: 'feriado', texto: 'Feriados' },
  { id: 'evento', texto: 'Reuniones y eventos' },
  { id: 'hito', texto: 'Hitos' },
  { id: 'tarea', texto: 'Tareas que vencen' },
  { id: 'partida', texto: 'Inicio y fin de partidas' },
  { id: 'corte', texto: 'Cortes de avance' },
  { id: 'consulta', texto: 'Consultas por responder' },
  { id: 'restriccion', texto: 'Restricciones por liberar' },
  { id: 'material', texto: 'Materiales en obra' },
];

export interface EntradaCalendario {
  id: string;
  tipo: TipoEntrada;
  fecha: string;
  hora: string;
  texto: string;
  detalle: string;
  alerta: boolean;
  tareaId?: string;
  eventoId?: string;
  partidaId?: string;
}

/** Todo lo que tiene fecha en el proyecto dentro de [desde, hasta]. */
export function entradasCalendario(r: Resultados, c: Control, desde: string, hasta: string, hoy: string): EntradaCalendario[] {
  const out: EntradaCalendario[] = [];
  const poner = (e: Omit<EntradaCalendario, 'hora' | 'detalle' | 'alerta'> & Partial<EntradaCalendario>) => {
    if (e.fecha && e.fecha >= desde && e.fecha <= hasta) out.push({ hora: '', detalle: '', alerta: false, ...e });
  };
  for (const f of r.proyecto.meta.feriados) poner({ id: `fer-${f}`, tipo: 'feriado', fecha: f, texto: 'Feriado' });
  const finObra = r.programa.fin || hasta;
  for (const e of c.gestion.eventos) {
    const tope = e.repetir !== 'no' && !e.hasta && e.fecha <= finObra && finObra < hasta ? finObra : hasta;
    for (const f of ocurrencias(e, desde, tope)) poner({ id: `${e.id}-${f}`, tipo: 'evento', fecha: f, hora: e.hora, texto: e.titulo, detalle: e.responsable, eventoId: e.id });
  }
  for (const h of c.hitos) poner({ id: h.id, tipo: 'hito', fecha: h.fecha, texto: h.nombre, alerta: !h.cumplido && h.fecha < hoy, partidaId: h.partidaId });
  for (const t of c.gestion.tareas) poner({ id: t.id, tipo: t.hito ? 'hito' : 'tarea', fecha: t.fin, texto: `${t.codigo} ${t.nombre}`, detalle: t.responsable, alerta: atrasada(t, hoy), tareaId: t.id });
  for (const a of r.programa.actividades) {
    poner({ id: `ini-${a.partidaId}`, tipo: 'partida', fecha: a.inicio, texto: `Inicia ${a.codigo} ${a.descripcion}`, partidaId: a.partidaId });
    poner({ id: `fin-${a.partidaId}`, tipo: 'partida', fecha: a.fin, texto: `Termina ${a.codigo} ${a.descripcion}`, partidaId: a.partidaId });
  }
  for (const k of c.cortes) poner({ id: k.id, tipo: 'corte', fecha: k.fecha, texto: `Corte: ${k.nombre}` });
  for (const x of c.registros) if (x.estado === 'abierto') poner({ id: x.id, tipo: 'consulta', fecha: x.fechaLimite, texto: `${x.numero} ${x.asunto}`.trim(), detalle: x.destinatario, alerta: x.fechaLimite < hoy, partidaId: x.partidaId });
  for (const x of c.restricciones) if (!x.liberada) poner({ id: x.id, tipo: 'restriccion', fecha: x.fechaRequerida, texto: `${x.tipo}: ${x.descripcion}`, detalle: x.responsable, alerta: x.fechaRequerida < hoy, partidaId: x.partidaId });
  for (const t of c.kanban.tarjetas) if (!recibido(t.estado)) poner({ id: t.id, tipo: 'material', fecha: t.fechaNecesaria, texto: t.descripcion, detalle: t.proveedor, alerta: t.fechaNecesaria < hoy, partidaId: t.partidaId });
  const orden = new Map(TIPOS_ENTRADA.map((t, i) => [t.id, i]));
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || orden.get(a.tipo)! - orden.get(b.tipo)! || a.hora.localeCompare(b.hora) || a.texto.localeCompare(b.texto));
}
