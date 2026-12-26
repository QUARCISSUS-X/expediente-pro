// Versión 3.1.1: la edición se aplica en el momento y los cambios del control de obra tienen nombre en la bitácora.
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { proyectoEjemplo } from '../src/data/proyectos';
import { type Control, controlVacio, describirCambioControl } from '../src/engine/control';
import { deshacer, editar, historiaNueva, rehacer, sustituir } from '../src/ui/historia';

const cambio = (fn: (c: Control) => void, base: Control = controlVacio()) => describirCambioControl(base, produce(base, (d) => fn(d as Control)));
const restriccion = (id: string) => ({ id, descripcion: '' }) as unknown as Control['restricciones'][number];

describe('nombre de los cambios del control de obra', () => {
  it('distingue registro nuevo, edición y eliminación', () => {
    const base: Control = { ...controlVacio(), restricciones: [restriccion('a')] };
    expect(cambio((c) => void c.restricciones.push(restriccion('b')), base)).toBe('Restricciones: registro nuevo');
    expect(cambio((c) => { c.restricciones[0].descripcion = 'Falta acero'; }, base)).toBe('Restricciones: edición');
    expect(cambio((c) => { c.restricciones = c.restricciones.filter((x) => x.id !== 'a'); }, base)).toBe('Restricciones: eliminación');
  });

  it('nombra la parte en calidad y gestión, y el apartado en los demás', () => {
    expect(cambio((c) => void c.calidad.pnc.push({} as never))).toBe('Producto no conforme: registro nuevo');
    expect(cambio((c) => { c.gestion.raci = { f1: { p1: 'A' } }; })).toBe('Matriz RACI: edición');
    expect(cambio((c) => { c.kanban.diasSeguridad = 5; })).toBe('Kanban de materiales: edición');
    expect(cambio((c) => { c.lineaBase = {} as never; })).toBe('Línea base: registro nuevo');
  });

  it('actualizar la línea base es una edición aunque queden menos partidas; quitarla es una eliminación', () => {
    const base = { ...controlVacio(), lineaBase: { partidas: [{ id: 'a' }, { id: 'b' }] } } as unknown as Control;
    expect(cambio((c) => { c.lineaBase = { partidas: [{ id: 'a' }] } as never; }, base)).toBe('Línea base: edición');
    expect(cambio((c) => { c.lineaBase = null; }, base)).toBe('Línea base: eliminación');
  });

  it('une dos apartados tocados a la vez y no anota lo que no cambió', () => {
    expect(cambio((c) => { c.restricciones.push(restriccion('a')); c.kanban.tarjetas.push({} as never); })).toBe('Restricciones: registro nuevo · Kanban de materiales: registro nuevo');
    expect(describirCambioControl(controlVacio(), controlVacio())).toBe('');
    const base: Control = { ...controlVacio(), restricciones: [restriccion('a')] };
    expect(cambio((c) => { c.restricciones = c.restricciones.filter(() => true); }, base)).toBe('');
  });
});

describe('historial de edición', () => {
  const inicio = () => historiaNueva('p', proyectoEjemplo());

  it('editar corre la función una vez, anota la etiqueta y permite deshacer y rehacer', () => {
    let veces = 0;
    const h0 = inicio();
    const h1 = editar(h0, (d) => { veces++; d.meta.nombre = 'Otro'; }, 'Nombre del proyecto');
    expect(veces).toBe(1);
    expect(h1.actual.bitacora!.at(-1)!.texto).toBe('Nombre del proyecto');
    expect(deshacer(h1).actual).toBe(h0.actual);
    expect(rehacer(deshacer(h1)).actual).toBe(h1.actual);
  });

  it('una edición sin efecto no deja paso, y la etiqueta puede salir de comparar antes y después', () => {
    const h0 = inicio();
    expect(editar(h0, () => undefined, 'Nada')).toBe(h0);
    const h1 = editar(h0, (d) => { d.meta.nombre = 'Nuevo'; }, (a, b) => `${a === h0.actual} ${b.meta.nombre}`);
    expect(h1.actual.bitacora!.at(-1)!.texto).toBe('true Nuevo');
  });

  it('guarda 80 pasos como máximo y sustituir borra lo rehecho', () => {
    let h = inicio();
    for (let i = 0; i < 90; i++) h = editar(h, (d) => { d.meta.nombre = `v${i}`; });
    expect(h.pasado).toHaveLength(80);
    const s = sustituir(deshacer(h), proyectoEjemplo());
    expect(s.futuro).toEqual([]);
  });
});
