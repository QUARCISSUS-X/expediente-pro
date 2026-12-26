// Resumen de costos de obra por recurso, título o partida: presupuestado, comprometido, ejecutado, disponible y ganado; alertas y órdenes desde el kanban.
import { mapaInsumos } from './compute';
import type { Control, LineaBase } from './control';
import { cambiosACostoDirecto } from './control/evm';
import { costoDeCortes, type GastoObra, type Imputacion, montoGasto, type OrdenCosto, RECURSOS_COSTO, type RecursoCosto } from './costos';
import type { Resultados, TipoInsumo } from './types';
import { compararCodigos, fmt, num, redondear, uid } from './util';

export type AgrupacionCosto = 'recurso' | 'titulo' | 'partida';

export interface FilaCosto {
  clave: string;
  codigo: string;
  nombre: string;
  presupuestado: number; // línea base (o presupuesto actual) más los cambios aprobados, a costo directo
  comprometido: number; // órdenes más gastos sin orden
  ejecutado: number; // gastos registrados
  disponible: number; // presupuestado − comprometido
  usoPct: number | null; // comprometido / presupuestado
  ganado: number | null; // valor ganado al último corte (null: no aplica o sin cortes)
  variacion: number | null; // ganado − ejecutado hasta ese corte: negativo = cuesta más de lo previsto (null: ver sinVariacion)
}

export interface ResumenCostos {
  filas: FilaCosto[];
  directo: FilaCosto; // total a costo directo
  gastosGenerales: FilaCosto;
  total: FilaCosto;
  fechaCorte: string; // último corte ('' = sin cortes)
  sinVariacion: string; // por qué no se puede comparar lo ganado con lo gastado ('' = sí se puede)
}

const SIN_ASIGNAR = 'sin-asignar';
const CAMBIOS = 'cambios';
const OTRO = 'otro';
const TOLERANCIA = 1; // diferencias de redondeo que no se informan
const TIPOS: TipoInsumo[] = ['MO', 'MAT', 'EQ', 'SC'];
const NOMBRE = new Map<string, string>(RECURSOS_COSTO.map((x) => [x.id, x.texto]));

type BasePartida = Pick<LineaBase['partidas'][number], 'id' | 'codigo' | 'descripcion' | 'metrado' | 'pu' | 'parcial'>;
interface Base extends Pick<LineaBase, 'costoDirecto' | 'subtotal' | 'gg'> { partidas: BasePartida[] }

/** Con línea base congelada manda esa; si no, el presupuesto actual. */
function baseDe(r: Resultados, c: Control): Base {
  if (c.lineaBase) return c.lineaBase;
  const partidas = r.hojas.map((h) => ({ id: h.partida.id, codigo: h.partida.codigo, descripcion: h.partida.descripcion, metrado: h.metrado, pu: h.pu, parcial: h.parcial }));
  return { partidas, costoDirecto: r.pie.costoDirecto, subtotal: r.pie.subtotal, gg: r.pie.gg };
}

interface Cargo extends Imputacion { comprometido: number; ejecutado: number; alCorte: number }

/** Cada orden y cada gasto suelto como un cargo a su recurso y partida. */
function cargos(c: Control, corte: string): Cargo[] {
  const { ordenes, gastos } = c.costos;
  const porOrden = new Map<string, GastoObra[]>(ordenes.map((o) => [o.id, []]));
  const sueltos: GastoObra[] = [];
  for (const g of gastos) (porOrden.get(g.ordenId) ?? sueltos).push(g);
  const suma = (gs: GastoObra[]) => gs.reduce((s, g) => s + montoGasto(g), 0);
  const hasta = (gs: GastoObra[]) => suma(gs.filter((g) => !!g.fecha && g.fecha <= corte));
  return [
    ...ordenes.map((o) => {
      const gs = porOrden.get(o.id)!;
      const ejecutado = suma(gs);
      // una orden cerrada o anulada ya no compromete más que lo facturado
      return { recurso: o.recurso, partidaId: o.partidaId, comprometido: o.estado === 'abierta' ? Math.max(num(o.monto), ejecutado) : ejecutado, ejecutado, alCorte: hasta(gs) };
    }),
    ...sueltos.map((g) => ({ recurso: g.recurso, partidaId: g.partidaId, comprometido: montoGasto(g), ejecutado: montoGasto(g), alCorte: hasta([g]) })),
  ];
}

interface Acumulado { codigo: string; nombre: string; presupuestado: number; comprometido: number; ejecutado: number; ganado: number; alCorte: number }

function fila(clave: string, a: Acumulado, conGanado: boolean, conVariacion = false): FilaCosto {
  const presupuestado = redondear(a.presupuestado);
  const comprometido = redondear(a.comprometido);
  return {
    clave, codigo: a.codigo, nombre: a.nombre, presupuestado, comprometido, ejecutado: redondear(a.ejecutado), disponible: redondear(presupuestado - comprometido),
    usoPct: presupuestado > 0 ? (comprometido / presupuestado) * 100 : null,
    ganado: conGanado ? redondear(a.ganado) : null,
    variacion: conGanado && conVariacion ? redondear(a.ganado - a.alCorte) : null,
  };
}

/** La variación por rubro solo vale si todo el costo de los cortes viene de los gastos: un monto a mano no dice a qué rubro va. */
function motivoSinVariacion(c: Control, corte: string): string {
  if (!corte) return 'necesita un corte de avance';
  if ([...costoDeCortes(c).values()].some((k) => k.origen === 'manual')) return 'hay cortes con costo escrito a mano';
  return c.costos.gastos.some((g) => !!g.fecha && g.fecha <= corte) ? '' : 'sin gastos hasta el último corte';
}

export function resumirCostos(r: Resultados, c: Control, por: AgrupacionCosto): ResumenCostos {
  const base = baseDe(r, c);
  const fechaCorte = c.cortes.reduce((s, k) => (k.fecha > s ? k.fecha : s), '');
  const avance: Record<string, number> = {};
  for (const k of c.cortes) for (const [id, m] of Object.entries(k.metrados)) avance[id] = (avance[id] ?? 0) + num(m);
  const mayores: Record<string, number> = {};
  for (const x of c.cambios) if (x.estado === 'aprobado') for (const p of x.partidas ?? []) mayores[p.partidaId] = (mayores[p.partidaId] ?? 0) + (x.tipo === 'deductivo' ? -1 : 1) * Math.abs(num(p.metrado));

  const partidas = new Map(base.partidas.map((b) => [b.id, b]));
  const filasPresupuesto = new Map(r.filas.map((f) => [f.partida.id, f]));
  const titulos = new Map(r.filas.filter((f) => f.esTitulo).map((f) => [f.partida.codigo, f.partida.descripcion]));
  const grupos = new Map<string, Acumulado>();
  const en = (clave: string, codigo: string, nombre: string): Acumulado => {
    let a = grupos.get(clave);
    if (!a) grupos.set(clave, (a = { codigo, nombre, presupuestado: 0, comprometido: 0, ejecutado: 0, ganado: 0, alCorte: 0 }));
    return a;
  };
  const enRecurso = (x: string) => en(x, x === OTRO ? '' : x, NOMBRE.get(x) ?? 'Sin análisis de precios');
  const enCodigo = (id: string, codigo: string, nombre: string) => {
    const t = codigo.split('.')[0];
    return por === 'titulo' ? en(`t:${t}`, t, titulos.get(t) ?? nombre) : en(id, codigo, nombre);
  };

  let ganadoTotal = 0;
  let presupuestoPartidas = 0;
  for (const b of base.partidas) {
    const presupuestado = b.parcial + (mayores[b.id] ?? 0) * b.pu;
    const ganado = Math.min(avance[b.id] ?? 0, b.metrado) * b.pu;
    presupuestoPartidas += presupuestado;
    ganadoTotal += ganado;
    if (por !== 'recurso') {
      const a = enCodigo(b.id, b.codigo, b.descripcion);
      a.presupuestado += presupuestado;
      a.ganado += ganado;
      continue;
    }
    // el presupuesto de la partida se reparte según su análisis de precios
    const sub = r.apus[b.id]?.subtotales;
    const suma = sub ? TIPOS.reduce((s, t) => s + num(sub[t]), 0) : 0;
    for (const [t, parte] of suma > 0 ? TIPOS.map((t) => [t, num(sub![t]) / suma] as const) : [[OTRO, 1] as const]) {
      if (!parte) continue;
      const a = enRecurso(t);
      a.presupuestado += presupuestado * parte;
      a.ganado += ganado * parte;
    }
  }
  // cambios aprobados con monto pero sin partidas: están en el presupuesto vigente y no se sabe a qué rubro van
  const sinRepartir = cambiosACostoDirecto(c, base) - (presupuestoPartidas - base.partidas.reduce((s, b) => s + b.parcial, 0));
  if (Math.abs(sinRepartir) >= TOLERANCIA) en(CAMBIOS, '', 'Cambios aprobados sin partidas').presupuestado += sinRepartir;

  const directo: Acumulado = { codigo: '', nombre: 'Costo directo', presupuestado: 0, comprometido: 0, ejecutado: 0, ganado: ganadoTotal, alCorte: 0 };
  const gg: Acumulado = { codigo: 'GG', nombre: NOMBRE.get('GG')!, presupuestado: base.gg, comprometido: 0, ejecutado: 0, ganado: 0, alCorte: 0 };
  for (const x of cargos(c, fechaCorte)) {
    const destinos = [x.recurso === 'GG' ? gg : directo];
    if (x.recurso !== 'GG') {
      const b = partidas.get(x.partidaId);
      const f = filasPresupuesto.get(x.partidaId);
      if (por === 'recurso') destinos.push(enRecurso(x.recurso));
      else if (b) destinos.push(enCodigo(b.id, b.codigo, b.descripcion));
      else if (f) destinos.push(enCodigo(f.partida.id, f.partida.codigo, f.esTitulo ? `${f.partida.descripcion} (sin partida)` : f.partida.descripcion));
      else destinos.push(en(SIN_ASIGNAR, '', 'Sin asignar a una partida'));
    }
    for (const a of destinos) {
      a.comprometido += x.comprometido;
      a.ejecutado += x.ejecutado;
      a.alCorte += x.alCorte;
    }
  }
  for (const a of grupos.values()) directo.presupuestado += a.presupuestado;

  const hayCorte = !!fechaCorte;
  const sinVariacion = motivoSinVariacion(c, fechaCorte);
  const orden = (f: FilaCosto) => (f.clave === CAMBIOS ? 1 : f.clave === SIN_ASIGNAR || f.clave === OTRO ? 2 : 0);
  const rec = RECURSOS_COSTO.map((x) => x.id as string);
  const filas = [...grupos].map(([clave, a]) => fila(clave, a, hayCorte && clave !== CAMBIOS, !sinVariacion))
    .sort((a, b) => orden(a) - orden(b) || (por === 'recurso' ? rec.indexOf(a.clave) - rec.indexOf(b.clave) : compararCodigos(a.codigo, b.codigo)));
  const total: Acumulado = { codigo: '', nombre: 'Total sin utilidad', presupuestado: directo.presupuestado + gg.presupuestado, comprometido: directo.comprometido + gg.comprometido, ejecutado: directo.ejecutado + gg.ejecutado, ganado: 0, alCorte: 0 };
  return { filas, directo: fila('directo', directo, hayCorte, !sinVariacion), gastosGenerales: fila('GG', gg, false), total: fila('total', total, false), fechaCorte, sinVariacion };
}

// ------------------------------------------------------------ alertas

export interface AlertaCosto {
  nivel: 'error' | 'advertencia';
  texto: string;
  partidaId?: string;
  fecha?: string;
}

const hayCostos = (c: Control) => !!c.costos && c.costos.ordenes.length + c.costos.gastos.length > 0;

/** Rubros pasados del presupuesto, órdenes facturadas de más, documentos repetidos y gastos sin partida. */
export function alertasCostos(r: Resultados, c: Control): AlertaCosto[] {
  if (!hayCostos(c)) return [];
  const m = r.proyecto.meta.moneda;
  const out: AlertaCosto[] = [];
  const porRecurso = resumirCostos(r, c, 'recurso');
  // un adicional aprobado sin partidas amplía el presupuesto total, pero no se sabe qué rubro: el exceso que cubra no es sobregiro seguro
  const sinRepartir = porRecurso.filas.find((f) => f.clave === CAMBIOS)?.presupuestado ?? 0;
  for (const f of [...porRecurso.filas, porRecurso.gastosGenerales, ...resumirCostos(r, c, 'titulo').filas]) {
    if (f.clave === SIN_ASIGNAR || f.clave === CAMBIOS || f.disponible > -TOLERANCIA) continue;
    const cubierto = f.clave !== 'GG' && -f.disponible <= sinRepartir;
    out.push({ nivel: cubierto ? 'advertencia' : 'error', texto: `${[f.codigo, f.nombre].filter(Boolean).join(' ')}: comprometido ${m} ${fmt(-f.disponible)} por encima del presupuesto${cubierto ? '; indique las partidas de los cambios aprobados para saber si le corresponde' : ''}` });
  }
  const { ordenes, gastos } = c.costos;
  const facturado = new Map<string, number>();
  const vistos = new Map<string, number>();
  for (const g of gastos) {
    if (g.ordenId) facturado.set(g.ordenId, (facturado.get(g.ordenId) ?? 0) + montoGasto(g));
    const clave = g.numero.trim() ? [g.tipo, g.proveedor.trim().toLowerCase(), g.numero.trim().toLowerCase(), num(g.monto), g.ordenId, g.recurso, g.partidaId].join('|') : '';
    if (!clave) continue;
    vistos.set(clave, (vistos.get(clave) ?? 0) + 1);
    if (vistos.get(clave) === 2) out.push({ nivel: 'advertencia', texto: `Posible documento repetido: ${g.numero}${g.proveedor ? ` de ${g.proveedor}` : ''} por ${m} ${fmt(num(g.monto))}`, fecha: g.fecha });
  }
  for (const o of ordenes) {
    const exceso = (facturado.get(o.id) ?? 0) - num(o.monto);
    if (o.estado !== 'anulada' && exceso >= TOLERANCIA) out.push({ nivel: 'advertencia', texto: `Orden ${o.numero || 'sin número'}${o.proveedor ? ` (${o.proveedor})` : ''}: facturado ${m} ${fmt(exceso)} más que su monto`, partidaId: o.partidaId || undefined, fecha: o.fecha });
    if (o.estado === 'anulada' && (facturado.get(o.id) ?? 0) > TOLERANCIA) out.push({ nivel: 'advertencia', texto: `Orden ${o.numero || 'sin número'} anulada con gastos registrados`, fecha: o.fecha });
  }
  const conocidas = new Set([...r.filas.map((f) => f.partida.id), ...(c.lineaBase?.partidas ?? []).map((b) => b.id)]);
  const orden = new Map(ordenes.map((o) => [o.id, o]));
  const sinPartida = gastos.filter((g) => { const x = orden.get(g.ordenId) ?? g; return x.recurso !== 'GG' && !conocidas.has(x.partidaId); });
  if (sinPartida.length) out.push({ nivel: 'advertencia', texto: `${sinPartida.length} ${sinPartida.length === 1 ? 'gasto' : 'gastos'} a costo directo sin partida ni título: no se sabe a qué rubro del presupuesto van` });
  const sinFecha = gastos.filter((g) => !g.fecha).length;
  if (sinFecha) out.push({ nivel: 'advertencia', texto: `${sinFecha} ${sinFecha === 1 ? 'gasto' : 'gastos'} sin fecha: no entran al costo real de ningún corte` });
  return out;
}

// ------------------------------------------------------------ kanban → órdenes

/** Órdenes que faltan registrar: tarjetas con número de O/C, una por orden y partida, valorizadas al precio del insumo. */
export function ordenesDesdeKanban(r: Resultados, c: Control): OrdenCosto[] {
  const ya = new Set(c.costos.ordenes.flatMap((o) => o.tarjetas));
  // una orden escrita a mano con el mismo número ya cuenta: traerla de nuevo duplicaría lo comprometido
  const aMano = new Set(c.costos.ordenes.filter((o) => !o.tarjetas.length).map((o) => o.numero.trim().toLowerCase()));
  const precio = mapaInsumos(r.proyecto);
  const out = new Map<string, OrdenCosto>();
  for (const t of c.kanban.tarjetas) {
    const numero = t.ordenCompra.trim();
    if (!numero || ya.has(t.id) || aMano.has(numero.toLowerCase())) continue;
    const clave = [numero.toLowerCase(), t.proveedor.trim().toLowerCase(), t.partidaId].join('|');
    const monto = num(t.cantidad) * num(precio.get(t.insumo)?.precio);
    const o = out.get(clave);
    out.set(clave, o
      ? { ...o, monto: redondear(o.monto + monto), descripcion: `${o.descripcion}, ${t.descripcion}`, tarjetas: [...o.tarjetas, t.id] }
      : { id: uid('oc'), numero, fecha: t.historial.find((h) => h.estado === 'pedido')?.fecha ?? t.fechaPedido, proveedor: t.proveedor.trim(), descripcion: t.descripcion, recurso: 'MAT' as RecursoCosto, partidaId: t.partidaId, monto: redondear(monto), estado: 'abierta', tarjetas: [t.id] });
  }
  return [...out.values()];
}
