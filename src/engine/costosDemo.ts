// Costos de demostración: planillas, facturas y órdenes que suman el costo de cada corte, repartidas según el avance y los análisis de precios.
import type { Control } from './control';
import { type CostosObra, type GastoObra, type OrdenCosto, type RecursoCosto } from './costos';
import type { Resultados, TipoInsumo } from './types';
import { num, redondear, sumarDias, uid } from './util';

const TIPOS: TipoInsumo[] = ['MO', 'MAT', 'EQ', 'SC'];
const PROVEEDOR: Record<TipoInsumo, string> = { MO: 'Planilla de obra', MAT: 'Ferretería El Constructor (ficticio)', EQ: 'Alquileres Andinos (ficticio)', SC: 'Servicios Especializados (ficticio)' };
/** Desvío por recurso, para que el resumen muestre un rubro caro y otro barato. */
const DESVIO: Record<TipoInsumo, number> = { MO: 1.12, MAT: 0.98, EQ: 1.02, SC: 1 };

/** Pasa el costo escrito de cada corte a gastos registrados (el corte queda vacío y su costo sale de ellos). */
export function demostracionCostos(r: Resultados, c: Control): void {
  const lb = c.lineaBase;
  if (!lb) return;
  const costos: CostosObra = { ordenes: [], gastos: [] };
  const titulo = new Map(r.filas.filter((f) => f.esTitulo && f.nivel === 1).map((f) => [f.partida.codigo, f.partida]));
  const ordenes = new Map<string, OrdenCosto>();
  c.cortes.forEach((k, i) => {
    const pesos = new Map<string, { tipo: TipoInsumo; partidaId: string; peso: number }>();
    for (const b of lb.partidas) {
      const sub = r.apus[b.id]?.subtotales;
      const t = titulo.get(b.codigo.split('.')[0]);
      if (!sub || !t || !k.metrados[b.id]) continue;
      for (const tipo of TIPOS) {
        const peso = num(k.metrados[b.id]) * num(sub[tipo]) * DESVIO[tipo];
        if (peso <= 0) continue;
        const clave = `${tipo}|${t.id}`;
        pesos.set(clave, { tipo, partidaId: t.id, peso: (pesos.get(clave)?.peso ?? 0) + peso });
      }
    }
    const lista = [...pesos.values()];
    const suma = lista.reduce((s, x) => s + x.peso, 0);
    if (!suma || !k.costoReal) return;
    let resto = k.costoReal;
    lista.forEach((x, j) => {
      const monto = j === lista.length - 1 ? redondear(resto) : redondear((k.costoReal! * x.peso) / suma);
      resto -= monto;
      const gasto: GastoObra = {
        id: uid('gto'), tipo: x.tipo === 'MO' ? 'planilla' : 'factura', numero: x.tipo === 'MO' ? `PL-${String(i + 1).padStart(2, '0')}` : `F001-${String(100 * (i + 1) + j)}`,
        fecha: x.tipo === 'MO' ? k.fecha : sumarDias(k.fecha, -2), proveedor: PROVEEDOR[x.tipo], descripcion: k.nombre, recurso: x.tipo as RecursoCosto, partidaId: x.partidaId, monto, ordenId: '',
      };
      if (x.tipo !== 'MO') {
        const clave = `${x.tipo}|${x.partidaId}`;
        let o = ordenes.get(clave);
        if (!o) {
          o = { id: uid('oc'), numero: `OC-${String(ordenes.size + 1).padStart(3, '0')}`, fecha: sumarDias(k.fecha, -6), proveedor: PROVEEDOR[x.tipo], descripcion: 'Suministro según avance', recurso: x.tipo, partidaId: x.partidaId, monto: 0, estado: 'abierta', tarjetas: [] };
          ordenes.set(clave, o);
        }
        // la orden cubre lo facturado y algo más que falta entregar
        o.monto = redondear(o.monto + monto * 1.15);
        gasto.ordenId = o.id;
      }
      costos.gastos.push(gasto);
    });
    k.costoReal = null;
  });
  costos.ordenes = [...ordenes.values()];
  c.costos = costos;
}
