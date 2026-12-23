// Versión 3.1: gestión del proyecto (tareas, proyección, revisión del plan, calendario, RACI, .ics e integración).
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { proyectoEjemplo } from '../src/data/proyectos';
import { accionesUrgentes, auditar, entradasCalendario, itemsGestion, proyectarTareas, textoHito } from '../src/engine/auditoria';
import { type Control, controlDemostracion, controlVacio, normalizarControl } from '../src/engine/control';
import {
  agregarPlantilla, asignarRol, conAvance, conEstado, eliminarPersona, eliminarTarea, errorRaci, fechaRazonable, type EventoProyecto, gestionVacia, guardarTarea, normalizarGestion,
  nuevaTarea, ocurrencias, type Tarea,
} from '../src/engine/gestion';
import { calcularTodo } from '../src/engine/index';
import { datosInforme, documentoInforme, periodoDe } from '../src/engine/informe';
import { centroPendientes } from '../src/engine/integracion';
import type { Resultados } from '../src/engine/types';
import { diaSemana, sumarDias } from '../src/engine/util';
import { tablasControl } from '../src/export/control';
import { generarIcs } from '../src/export/gestion';

// calendario fijo: lunes a sábado, con el feriado del 25/12/2026 (viernes)
function base(tareas: Partial<Tarea>[] = []): { r: Resultados; c: Control } {
  const p = proyectoEjemplo();
  p.meta.diasLaborables = [1, 2, 3, 4, 5, 6];
  p.meta.feriados = ['2026-12-25'];
  const c = controlVacio();
  for (const t of tareas) c.gestion.tareas.push(nuevaTarea(c.gestion.tareas, { responsable: 'Ana', ...t }));
  p.control = c;
  return { r: calcularTodo(p), c };
}
const demo = () => {
  const p = proyectoEjemplo();
  const c = controlDemostracion(calcularTodo(p));
  p.control = c;
  return { r: calcularTodo(p), c, hoy: c.cortes[c.cortes.length - 1].fecha };
};
const tipos = (x: { r: Resultados; c: Control }, hoy: string) => auditar(x.r, x.c, hoy).hallazgos.map((h) => `${h.codigo}:${h.tipo}`);

describe('tareas', () => {
  it('estado y avance quedan coherentes al mover la tarjeta o cambiar el avance', () => {
    const t = nuevaTarea([], { nombre: 'x' });
    expect(t.codigo).toBe('T01');
    expect(conEstado(t, 'completada').avance).toBe(100);
    expect(conEstado(conEstado(t, 'completada'), 'curso')).toMatchObject({ estado: 'curso', avance: 99 });
    expect(conAvance(t, 100).estado).toBe('completada');
    expect(conAvance(t, 35)).toMatchObject({ estado: 'curso', avance: 35 });
    expect(conAvance({ ...t, estado: 'bloqueada' }, 35).estado).toBe('bloqueada');
    expect(conAvance(t, 250).avance).toBe(100);
  });
  it('eliminar una tarea la quita de las predecesoras y guardar un hito iguala sus fechas', () => {
    const g = gestionVacia();
    guardarTarea(g, nuevaTarea([], { id: 'a' }));
    guardarTarea(g, nuevaTarea(g.tareas, { id: 'b', predecesoras: ['a', 'b'], hito: true, inicio: '2026-12-10', fin: '2026-12-20' }));
    expect(g.tareas[1]).toMatchObject({ codigo: 'T02', predecesoras: ['a'], fin: '2026-12-10' });
    eliminarTarea(g, 'a');
    expect(g.tareas).toHaveLength(1);
    expect(g.tareas[0].predecesoras).toEqual([]);
  });
  it('un archivo anterior o dañado abre con la gestión vacía o corregida', () => {
    expect(normalizarControl({ cortes: [] }).gestion).toEqual(gestionVacia());
    const g = normalizarGestion({ tareas: [null, { nombre: 'x', estado: 'raro', avance: 900, inicio: 'ayer' }], eventos: 'no', raci: { f: { p: 'Z' }, h: null } });
    expect(g.tareas).toHaveLength(1);
    expect(g.tareas[0]).toMatchObject({ estado: 'pendiente', avance: 100, inicio: '' });
    expect(g.raci).toEqual({ f: { p: '' } });
  });
  it('la plantilla de arranque no se repite y sus fechas respetan las precedencias', () => {
    const { r, c } = base();
    const n = agregarPlantilla(r, c.gestion);
    expect(n).toBeGreaterThan(10);
    expect(agregarPlantilla(r, c.gestion)).toBe(0);
    const tiposHallazgo = auditar(r, c, sumarDias(r.programa.inicio, -90)).hallazgos.map((h) => h.tipo);
    expect(tiposHallazgo).not.toContain('precedencia');
    expect(tiposHallazgo).not.toContain('datos');
  });
});

describe('proyección', () => {
  it('arrastra el atraso por las predecesoras en días laborables, saltando domingo y feriado', () => {
    const x = base([
      { id: 'a', inicio: '2026-12-14', fin: '2026-12-19', avance: 50, estado: 'curso' }, // 6 días, faltan 3
      { id: 'b', inicio: '2026-12-21', fin: '2026-12-22', predecesoras: ['a'] }, // 2 días
      { id: 'h', inicio: '2026-12-23', fin: '2026-12-23', hito: true, predecesoras: ['b'] },
    ]);
    const p = proyectarTareas(x.r, x.c.gestion.tareas, '2026-12-22'); // martes
    expect(p.get('a')).toEqual({ inicio: '2026-12-14', fin: '2026-12-26' }); // mié, jue y sáb
    expect(p.get('b')).toEqual({ inicio: '2026-12-28', fin: '2026-12-29' }); // lunes y martes
    expect(p.get('h')).toEqual({ inicio: '2026-12-29', fin: '2026-12-29' });
    const hito = auditar(x.r, x.c, '2026-12-22').hitos[0];
    expect(hito).toMatchObject({ estado: 'incumple', margen: -4 }); // 24, 26, 28 y 29
  });
  it('lo que va a tiempo conserva sus fechas', () => {
    const x = base([{ id: 'a', inicio: '2026-12-14', fin: '2026-12-19', avance: 90, estado: 'curso' }, { id: 'b', inicio: '2026-12-21', fin: '2026-12-22', predecesoras: ['a'] }]);
    const p = proyectarTareas(x.r, x.c.gestion.tareas, '2026-12-17');
    expect(p.get('a')!.fin).toBe('2026-12-19');
    expect(p.get('b')).toEqual({ inicio: '2026-12-21', fin: '2026-12-22' });
  });
});

describe('casos que encontró la revisión', () => {
  it('una tarea de 10 días al 70 % tiene 3 por delante, no 4', () => {
    const x = base([{ id: 'a', inicio: '2026-12-01', fin: '2026-12-11', avance: 70, estado: 'curso' }]); // 10 días
    expect(proyectarTareas(x.r, x.c.gestion.tareas, '2026-12-11').get('a')!.fin).toBe('2026-12-15'); // 12, 14 y 15
  });
  it('un evento repetido que empieza después del fin de obra sí aparece', () => {
    const { r, c } = base();
    const f = sumarDias(r.programa.fin, 5);
    c.gestion.eventos.push({ id: 'e', titulo: 'Liquidación', fecha: f, hora: '', repetir: 'semanal', hasta: '', responsable: '' });
    expect(entradasCalendario(r, c, f, sumarDias(f, 7), f).filter((e) => e.tipo === 'evento')).toHaveLength(2);
  });
  it('una partida que un deductivo deja en cero sale del tablero', () => {
    const { r, c, hoy } = demo();
    const a = r.programa.actividades[0];
    c.cambios = [{ id: 'd', numero: 'D', tipo: 'deductivo', fecha: hoy, descripcion: '', causa: '', monto: 0, plazoDias: 0, estado: 'aprobado', partidas: [{ partidaId: a.partidaId, metrado: a.metrado }] }];
    expect(itemsGestion(r, c, hoy).some((x) => x.id === a.partidaId)).toBe(false);
  });
  it('no acepta años a medio escribir', () => {
    expect([fechaRazonable('0202-12-22'), fechaRazonable('2026-12-22'), fechaRazonable('')]).toEqual([false, true, false]);
  });
});

describe('revisión del plan', () => {
  it('detecta atraso, riesgo, precedencia, falta de responsable y fechas dañadas', () => {
    const x = base([
      { inicio: '2026-12-01', fin: '2026-12-10', avance: 60, estado: 'curso' }, // T01 atrasada
      { inicio: '2026-12-09', fin: '2026-12-18', avance: 50, estado: 'curso' }, // T02 vence en 3 días
      { inicio: '2026-12-10', fin: '2027-01-30', responsable: '' }, // T03 sin responsable
      { inicio: '', fin: '' }, // T04 sin fechas
      { inicio: '2026-12-01', fin: '2026-12-05', estado: 'completada', avance: 100 }, // T05 bien
      { inicio: '2026-12-01', fin: '2027-02-27', avance: 5, estado: 'curso' }, // T06 recién empieza: bien
    ]);
    x.c.gestion.tareas[2].predecesoras = [x.c.gestion.tareas[1].id]; // empieza antes de que termine T02
    const t = tipos(x, '2026-12-15');
    expect([...t].sort()).toEqual(['T01:atrasada', 'T02:riesgo', 'T03:precedencia', 'T03:responsable', 'T04:datos'].sort());
    expect(t[0]).toBe('T01:atrasada'); // lo más urgente primero
    const a = auditar(x.r, x.c, '2026-12-15');
    expect(accionesUrgentes(a)).toHaveLength(3);
    expect(a.hallazgos[0].problema).toContain('4 días laborables'); // 11, 12, 14 y 15
  });
  it('avisa los ciclos y la sobrecarga de una persona', () => {
    const x = base([1, 2, 3, 4].map((k) => ({ id: `t${k}`, inicio: '2026-12-16', fin: '2026-12-23' })));
    x.c.gestion.tareas[0].predecesoras = ['t2'];
    x.c.gestion.tareas[1].predecesoras = ['t1'];
    const a = auditar(x.r, x.c, '2026-12-15');
    expect(a.hallazgos.some((h) => h.tipo === 'datos' && h.problema.includes('ciclo'))).toBe(true);
    expect(a.hallazgos.find((h) => h.tipo === 'sobrecarga')?.nombre).toBe('Ana');
    expect(a.carga[0]).toMatchObject({ responsable: 'Ana', abiertas: 4, simultaneas: 4 });
  });
  it('sin línea base ni cortes las partidas no se marcan como atrasadas', () => {
    const { r, c } = base();
    const a = auditar(r, c, sumarDias(r.programa.fin, 30));
    expect(a.atrasadas).toBe(0);
    expect(a.hallazgos).toEqual([]);
  });
});

describe('partidas en el tablero', () => {
  it('su avance sale de los cortes y una restricción vencida las bloquea', () => {
    const { r, c, hoy } = demo();
    const items = itemsGestion(r, c, hoy).filter((x) => x.origen === 'partida');
    expect(items).toHaveLength(r.programa.actividades.length);
    const conAv = items.find((x) => x.avance > 0 && x.avance < 100)!;
    const vig = r.hojas.find((h) => h.partida.id === conAv.id)!.metrado;
    const hecho = c.cortes.reduce((s, k) => s + (k.metrados[conAv.id] ?? 0), 0);
    if (!c.cambios.some((k) => k.partidas?.length)) expect(conAv.avance).toBeCloseTo((hecho / vig) * 100, 0);
    const libre = items.find((x) => x.estado === 'pendiente')!;
    const c2 = produce(c, (d) => { d.restricciones.push({ id: 'z', partidaId: libre.id, tipo: 'Permisos', descripcion: 'Falta permiso', responsable: '', fechaRequerida: hoy, fechaLiberacion: '', liberada: false }); });
    expect(itemsGestion(r, c2, hoy).find((x) => x.id === libre.id)).toMatchObject({ estado: 'bloqueada', motivo: 'Permisos: Falta permiso' });
  });
});

describe('calendario', () => {
  const ev = (d: Partial<EventoProyecto>): EventoProyecto => ({ id: 'e', titulo: 'Reunión', fecha: '2026-01-31', hora: '', repetir: 'no', hasta: '', responsable: '', ...d });
  it('repite los eventos y ajusta el fin de mes', () => {
    expect(ocurrencias(ev({ repetir: 'mensual' }), '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(ocurrencias(ev({ repetir: 'semanal', hasta: '2026-02-14' }), '2026-02-01', '2026-03-01')).toEqual(['2026-02-07', '2026-02-14']);
    expect(ocurrencias(ev({}), '2026-02-01', '2026-03-01')).toEqual([]);
  });
  it('reúne tareas, hitos, feriados y cortes, y todo cae dentro del rango', () => {
    const { r, c, hoy } = demo();
    const desde = sumarDias(hoy, -40);
    const xs = entradasCalendario(r, c, desde, sumarDias(hoy, 40), hoy);
    for (const t of ['tarea', 'evento', 'corte', 'partida'] as const) expect(xs.some((x) => x.tipo === t), t).toBe(true);
    expect(xs.every((x) => x.fecha >= desde && x.fecha <= sumarDias(hoy, 40))).toBe(true);
  });
  it('el .ics escapa el texto, pliega líneas largas y usa día completo o una hora', () => {
    const e = { tipo: 'evento' as const, alerta: false, detalle: '' };
    const ics = generarIcs('Obra', [
      { ...e, id: '1', fecha: '2026-12-31', hora: '', texto: 'Compra; acero, cemento' },
      { ...e, id: '2', fecha: '2026-12-11', hora: '08:30', texto: 'ñ'.repeat(120) },
    ], new Date('2026-12-01T10:00:00Z'));
    expect(ics).toContain('SUMMARY:Compra\\; acero\\, cemento');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101');
    expect(ics).toContain('DTSTART:20261211T083000');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(ics.replace(/\r\n /g, '')).toContain('ñ'.repeat(120));
  });
});

describe('responsables', () => {
  it('la matriz exige un aprobador y al menos un ejecutor', () => {
    const g = gestionVacia();
    g.equipo = [{ id: 'a', nombre: 'Ana', cargo: '' }, { id: 'b', nombre: 'Luis', cargo: '' }];
    expect(errorRaci(g, 'f')).toMatch(/aprueba/);
    asignarRol(g, 'f', 'a', 'A');
    expect(errorRaci(g, 'f')).toMatch(/ejecuta/);
    asignarRol(g, 'f', 'b', 'R');
    expect(errorRaci(g, 'f')).toBe('');
    asignarRol(g, 'f', 'b', 'AR');
    expect(errorRaci(g, 'f')).toMatch(/más de un/);
    eliminarPersona(g, 'a');
    expect(errorRaci(g, 'f')).toBe('');
  });
});

describe('integración', () => {
  it('las tareas atrasadas llegan al centro de pendientes, al informe de obra y al Excel de control', () => {
    const { r, c, hoy } = demo();
    const pend = centroPendientes(r, hoy).filter((x) => x.modulo === 'gestion');
    expect(pend.some((x) => x.nivel === 'error' && x.texto.includes('atrasada'))).toBe(true);
    const d = datosInforme(r, periodoDe('semanal', hoy, r.programa.inicio));
    expect(d.gestion.tareas.some((t) => t.situacion === 'Atrasada')).toBe(true);
    expect(documentoInforme(r, d).bloques.some((b) => b.t === 'h1' && b.texto === 'Tareas de gestión e hitos')).toBe(true);
    const hojas = tablasControl(r, c);
    for (const h of ['Tareas', 'Revisión del plan', 'Hitos', 'Matriz RACI', 'Comunicaciones']) {
      const t = hojas.find((x) => x.hoja === h)!.tabla;
      expect(t.filas.length, h).toBeGreaterThan(0);
      expect(t.filas.every((f) => f.celdas.length === t.cabecera.length), h).toBe(true);
    }
  });
  it('la demostración no trae errores de datos y su reunión semanal es los lunes', () => {
    const { r, c, hoy } = demo();
    expect(auditar(r, c, hoy).hallazgos.filter((h) => h.tipo === 'datos')).toEqual([]);
    expect(diaSemana(c.gestion.eventos[0].fecha)).toBe(1);
    expect(textoHito({ nombre: '', compromiso: '', prevista: '', margen: -1, estado: 'incumple' })).toBe('No llega: 1 día laborable tarde');
  });
});
