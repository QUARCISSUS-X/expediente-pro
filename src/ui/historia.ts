// Historial de edición del proyecto abierto (deshacer y rehacer), sin React: cada paso devuelve una historia nueva.
import { produce, type Draft } from 'immer';
import { anotarBitacora } from '../engine/bitacora';
import type { Proyecto } from '../engine/types';

export interface Historia {
  id: string;
  actual: Proyecto;
  pasado: Proyecto[];
  futuro: Proyecto[];
}

/** Texto de la bitácora: fijo, o calculado al comparar el proyecto antes y después del cambio. */
export type Etiqueta = string | ((antes: Proyecto, despues: Proyecto) => string);

const PASOS_ANTERIORES = 79; // más el actual: 80 pasos para deshacer

export const historiaNueva = (id: string, actual: Proyecto): Historia => ({ id, actual, pasado: [], futuro: [] });

const avanzar = (h: Historia, actual: Proyecto): Historia => ({ ...h, actual, pasado: [...h.pasado.slice(-PASOS_ANTERIORES), h.actual], futuro: [] });

const anotar = (p: Proyecto, texto: string) => (texto ? produce(p, (d) => anotarBitacora(d, texto)) : p);

export function editar(h: Historia, fn: (d: Draft<Proyecto>) => void, etiqueta?: Etiqueta): Historia {
  const n = produce(h.actual, fn);
  if (n === h.actual) return h;
  return avanzar(h, anotar(n, typeof etiqueta === 'function' ? etiqueta(h.actual, n) : etiqueta ?? ''));
}

export const sustituir = (h: Historia, p: Proyecto, etiqueta = ''): Historia => avanzar(h, anotar(p, etiqueta));

export function deshacer(h: Historia): Historia {
  if (!h.pasado.length) return h;
  return { ...h, actual: h.pasado[h.pasado.length - 1], pasado: h.pasado.slice(0, -1), futuro: [h.actual, ...h.futuro] };
}

export function rehacer(h: Historia): Historia {
  if (!h.futuro.length) return h;
  return { ...h, actual: h.futuro[0], pasado: [...h.pasado, h.actual], futuro: h.futuro.slice(1) };
}
