// Hojas de costos del Excel de control: costo por recurso, por título, órdenes y gastos.
import type { Control } from '../engine/control';
import { ESTADOS_ORDEN, montoGasto, ordenDe, RECURSOS_COSTO, TIPOS_GASTO } from '../engine/costos';
import { type FilaCosto, resumirCostos } from '../engine/costosResumen';
import type { Resultados } from '../engine/types';
import { fechaCorta } from '../engine/util';
import type { Fila, Tabla } from './tablas';

const nombres = (lista: { id: string; texto: string }[]) => new Map(lista.map((x) => [x.id, x.texto]));
const fc = (s: string) => (s ? fechaCorta(s) : '');

function tabla(clave: string, titulo: string, cabecera: string[], filas: Fila[], anchos: number[], montos: number[]): Tabla {
  return { clave, titulo, cabecera, filas, anchos, alinear: cabecera.map((_, i) => (montos.includes(i) ? 'r' : 'l')), decimales: cabecera.map((_, i) => (montos.includes(i) ? 2 : null)), horizontal: true };
}

function tablaRubros(r: Resultados, c: Control, por: 'recurso' | 'titulo'): Tabla {
  const s = resumirCostos(r, c, por);
  const f = (x: FilaCosto, estilo?: Fila['estilo']): Fila => ({ celdas: [x.codigo, x.nombre, x.presupuestado, x.comprometido, x.ejecutado, x.disponible, x.usoPct, x.ganado, x.variacion], ...(estilo ? { estilo } : {}) });
  return tabla(`ctl_costos_${por}`, `COSTOS DE OBRA POR ${por === 'recurso' ? 'RECURSO' : 'TÍTULO'}`,
    ['Ítem', 'Rubro', 'Presupuestado', 'Comprometido', 'Ejecutado', 'Disponible', '% usado', 'Ganado', 'Variación'],
    [...s.filas.map((x) => f(x)), f(s.directo, 'total'), f(s.gastosGenerales), f(s.total, 'total')], [8, 40, 16, 16, 16, 16, 10, 16, 16], [2, 3, 4, 5, 6, 7, 8]);
}

export function tablasCostos(r: Resultados, c: Control): { hoja: string; tabla: Tabla }[] {
  const partida = new Map(r.filas.map((f) => [f.partida.id, `${f.partida.codigo} ${f.partida.descripcion}`]));
  const recurso = nombres(RECURSOS_COSTO);
  const estado = nombres(ESTADOS_ORDEN);
  const tipo = nombres(TIPOS_GASTO);
  const { ordenes, gastos } = c.costos;
  const facturado = (id: string) => gastos.filter((g) => g.ordenId === id).reduce((s, g) => s + montoGasto(g), 0);
  const porFecha = <T extends { fecha: string }>(a: T[]) => [...a].sort((x, y) => x.fecha.localeCompare(y.fecha));
  return [
    { hoja: 'Costos por recurso', tabla: tablaRubros(r, c, 'recurso') },
    { hoja: 'Costos por título', tabla: tablaRubros(r, c, 'titulo') },
    { hoja: 'Órdenes', tabla: tabla('ctl_ordenes', 'ÓRDENES DE COMPRA Y SERVICIO', ['Número', 'Fecha', 'Proveedor', 'Descripción', 'Recurso', 'Partida o título', 'Monto', 'Facturado', 'Estado'],
      porFecha(ordenes).map((o) => ({ celdas: [o.numero, fc(o.fecha), o.proveedor, o.descripcion, recurso.get(o.recurso) ?? '', partida.get(o.partidaId) ?? '', o.monto, facturado(o.id), estado.get(o.estado) ?? ''] })), [12, 12, 28, 34, 16, 34, 14, 14, 11], [6, 7]) },
    { hoja: 'Gastos', tabla: tabla('ctl_gastos', 'GASTOS DE OBRA', ['Tipo', 'Número', 'Fecha', 'Proveedor', 'Descripción', 'Orden', 'Recurso', 'Partida o título', 'Monto'],
      porFecha(gastos).map((g) => { const o = ordenDe(c.costos, g); const i = o ?? g; return { celdas: [tipo.get(g.tipo) ?? '', g.numero, fc(g.fecha), g.proveedor, g.descripcion, o?.numero ?? '', recurso.get(i.recurso) ?? '', partida.get(i.partidaId) ?? '', montoGasto(g)] }; }), [16, 14, 12, 28, 30, 12, 16, 34, 14], [8]) },
  ];
}
