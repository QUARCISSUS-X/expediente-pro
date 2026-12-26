// Costos de obra: órdenes de compra o servicio (comprometido) y gastos con comprobante o planilla (ejecutado), por recurso y partida.
// De aquí sale el costo real de los cortes que no tienen uno escrito a mano. El resumen por rubro está en costosResumen.ts.
import type { Control, Corte } from './control';
import { num, redondear } from './util';

export type RecursoCosto = 'MO' | 'MAT' | 'EQ' | 'SC' | 'GG';
export const RECURSOS_COSTO: { id: RecursoCosto; texto: string }[] = [
  { id: 'MO', texto: 'Mano de obra' },
  { id: 'MAT', texto: 'Materiales' },
  { id: 'EQ', texto: 'Equipos' },
  { id: 'SC', texto: 'Subcontratos' },
  { id: 'GG', texto: 'Gastos generales' },
];

export type EstadoOrden = 'abierta' | 'cerrada' | 'anulada';
export const ESTADOS_ORDEN: { id: EstadoOrden; texto: string }[] = [
  { id: 'abierta', texto: 'Abierta' },
  { id: 'cerrada', texto: 'Cerrada' },
  { id: 'anulada', texto: 'Anulada' },
];

export type TipoGasto = 'factura' | 'boleta' | 'planilla' | 'nota_credito' | 'otro';
export const TIPOS_GASTO: { id: TipoGasto; texto: string }[] = [
  { id: 'factura', texto: 'Factura' },
  { id: 'boleta', texto: 'Boleta o recibo' },
  { id: 'planilla', texto: 'Planilla' },
  { id: 'nota_credito', texto: 'Nota de crédito' },
  { id: 'otro', texto: 'Otro' },
];

/** A qué se carga un monto. `partidaId` es una partida o un título; vacío = sin asignar. */
export interface Imputacion {
  recurso: RecursoCosto;
  partidaId: string;
}

export interface OrdenCosto extends Imputacion {
  id: string;
  numero: string;
  fecha: string;
  proveedor: string;
  descripcion: string;
  monto: number; // sin IGV
  estado: EstadoOrden;
  tarjetas: string[]; // tarjetas del kanban de las que salió (para no registrarlas dos veces)
}

export interface GastoObra extends Imputacion {
  id: string;
  tipo: TipoGasto;
  numero: string;
  fecha: string; // día en que se incurrió: decide a qué corte pertenece
  proveedor: string;
  descripcion: string;
  monto: number; // sin IGV; la nota de crédito resta aunque se escriba en positivo
  ordenId: string; // con orden, el recurso y la partida son los de la orden
}

export interface CostosObra {
  ordenes: OrdenCosto[];
  gastos: GastoObra[];
}

export const costosVacios = (): CostosObra => ({ ordenes: [], gastos: [] });

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const uno = <T extends string>(lista: { id: T }[], v: unknown, def: T): T => (lista.some((x) => x.id === v) ? (v as T) : def);
const conId = <T extends { id: string }>(a: unknown): Partial<T>[] => (Array.isArray(a) ? a.filter((x) => x && typeof x === 'object' && typeof x.id === 'string') : []);

export function normalizarCostos(x: unknown): CostosObra {
  const c = (x && typeof x === 'object' ? x : {}) as Partial<CostosObra>;
  return {
    ordenes: conId<OrdenCosto>(c.ordenes).map((o) => ({
      id: o.id!, numero: texto(o.numero), fecha: texto(o.fecha), proveedor: texto(o.proveedor), descripcion: texto(o.descripcion),
      recurso: uno(RECURSOS_COSTO, o.recurso, 'MAT'), partidaId: texto(o.partidaId), monto: num(o.monto), estado: uno(ESTADOS_ORDEN, o.estado, 'abierta'),
      tarjetas: Array.isArray(o.tarjetas) ? o.tarjetas.filter((t) => typeof t === 'string') : [],
    })),
    gastos: conId<GastoObra>(c.gastos).map((g) => ({
      id: g.id!, tipo: uno(TIPOS_GASTO, g.tipo, 'factura'), numero: texto(g.numero), fecha: texto(g.fecha), proveedor: texto(g.proveedor), descripcion: texto(g.descripcion),
      recurso: uno(RECURSOS_COSTO, g.recurso, 'MAT'), partidaId: texto(g.partidaId), monto: num(g.monto), ordenId: texto(g.ordenId),
    })),
  };
}

/** Monto con signo: la nota de crédito siempre resta. */
export const montoGasto = (g: Pick<GastoObra, 'tipo' | 'monto'>): number => (g.tipo === 'nota_credito' ? -Math.abs(num(g.monto)) : num(g.monto));

export const ordenDe = (c: CostosObra, g: Pick<GastoObra, 'ordenId'>): OrdenCosto | undefined => (g.ordenId ? c.ordenes.find((o) => o.id === g.ordenId) : undefined);

/** Quita la orden; sus gastos quedan sueltos con el recurso y la partida que tenía (modifica el borrador). */
export function eliminarOrden(c: CostosObra, id: string): void {
  const o = c.ordenes.find((x) => x.id === id);
  if (!o) return;
  for (const g of c.gastos) if (g.ordenId === id) Object.assign(g, { ordenId: '', recurso: o.recurso, partidaId: o.partidaId });
  c.ordenes = c.ordenes.filter((x) => x.id !== id);
}

export interface CostoCorte {
  monto: number | null; // null = sin dato
  origen: 'manual' | 'gastos' | null;
  documentos: number; // gastos a costo directo del periodo
}

/** Costo real de cada corte: el escrito a mano o, si está vacío, los gastos a costo directo desde el corte anterior.
 * Los gastos generales no entran: el valor ganado se mide contra el costo directo. */
export function costoDeCortes(c: Pick<Control, 'cortes' | 'costos'>): Map<string, CostoCorte> {
  const orden = new Map((c.costos?.ordenes ?? []).map((o) => [o.id, o]));
  const directos = (c.costos?.gastos ?? []).filter((g) => g.fecha && (orden.get(g.ordenId)?.recurso ?? g.recurso) !== 'GG');
  const out = new Map<string, CostoCorte>();
  let desde = '';
  let previo: CostoCorte['origen'] = null;
  for (const k of [...c.cortes].sort((a: Corte, b: Corte) => a.fecha.localeCompare(b.fecha))) {
    const delPeriodo = directos.filter((g) => g.fecha > desde && g.fecha <= k.fecha);
    const escrito = k.costoReal !== null && k.costoReal !== undefined && (k.costoReal as unknown) !== '';
    const monto = escrito ? num(k.costoReal) : delPeriodo.length ? redondear(delPeriodo.reduce((s, g) => s + montoGasto(g), 0)) : null;
    // otro corte del mismo día: sus gastos ya se contaron en el anterior
    const repetido: boolean = !escrito && k.fecha === desde && previo === 'gastos';
    const origen: CostoCorte['origen'] = escrito ? 'manual' : delPeriodo.length || repetido ? 'gastos' : null;
    out.set(k.id, { monto: repetido ? 0 : monto, origen, documentos: delPeriodo.length });
    desde = k.fecha;
    previo = origen;
  }
  return out;
}
