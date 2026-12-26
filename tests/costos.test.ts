// Costos de obra: costo real de los cortes desde los gastos, resumen por rubro, alertas, órdenes del kanban y compatibilidad.
import { beforeAll, describe, expect, it } from 'vitest';
import { proyectoEjemplo } from '../src/data/proyectos';
import { calcularEvm, type Control, controlDemostracion, controlVacio, crearLineaBase, normalizarControl } from '../src/engine/control';
import { costoDeCortes, eliminarOrden, type GastoObra, normalizarCostos, type OrdenCosto } from '../src/engine/costos';
import { alertasCostos, ordenesDesdeKanban, resumirCostos } from '../src/engine/costosResumen';
import { calcularTodo } from '../src/engine/index';
import { centroPendientes } from '../src/engine/integracion';
import { controlAlCierre } from '../src/engine/informe';
import type { Resultados } from '../src/engine/types';
import { sumarDias } from '../src/engine/util';

let r: Resultados;
beforeAll(() => { r = calcularTodo(proyectoEjemplo()); });

const gasto = (d: Partial<GastoObra>): GastoObra => ({ id: `g${Math.random()}`, tipo: 'factura', numero: '', fecha: '2026-01-10', proveedor: '', descripcion: '', recurso: 'MAT', partidaId: '', monto: 100, ordenId: '', ...d });
const orden = (d: Partial<OrdenCosto>): OrdenCosto => ({ id: 'o1', numero: 'OC-1', fecha: '2026-01-05', proveedor: '', descripcion: '', recurso: 'MAT', partidaId: '', monto: 1000, estado: 'abierta', tarjetas: [], ...d });
const corte = (id: string, fecha: string, costoReal: number | null = null, metrados: Record<string, number> = {}) => ({ id, fecha, nombre: id, metrados, costoReal, nota: '' });
const conBase = (): Control => ({ ...controlVacio(), lineaBase: crearLineaBase(r, '') });

describe('costo real de los cortes', () => {
  it('suma los gastos a costo directo desde el corte anterior; lo escrito a mano manda y sin gastos queda sin dato', () => {
    const c: Control = { ...controlVacio(),
      cortes: [corte('k2', '2026-01-14'), corte('k1', '2026-01-07'), corte('k3', '2026-01-21', 500), corte('k4', '2026-01-28')],
      costos: { ordenes: [orden({ id: 'gg', recurso: 'GG' })], gastos: [
        gasto({ fecha: '2026-01-07', monto: 10 }), gasto({ fecha: '2026-01-08', monto: 20 }), gasto({ fecha: '2026-01-14', monto: 5, tipo: 'nota_credito' }),
        gasto({ fecha: '2026-01-10', monto: 999, recurso: 'GG' }), gasto({ fecha: '2026-01-10', monto: 999, ordenId: 'gg' }), gasto({ fecha: '2026-01-20', monto: 7 })] } };
    const k = costoDeCortes(c);
    expect(k.get('k1')).toEqual({ monto: 10, origen: 'gastos', documentos: 1 });
    expect(k.get('k2')).toEqual({ monto: 15, origen: 'gastos', documentos: 2 });
    expect(k.get('k3')).toEqual({ monto: 500, origen: 'manual', documentos: 1 });
    expect(k.get('k4')).toEqual({ monto: null, origen: null, documentos: 0 });
  });

  it('el valor ganado usa ese costo como AC', () => {
    const c = conBase();
    const b = c.lineaBase!.partidas[0];
    c.cortes = [corte('k1', b.fin, null, { [b.id]: b.metrado })];
    expect(calcularEvm(r, c)!.ultimo!.ac).toBeNull();
    c.costos.gastos = [gasto({ fecha: b.fin, monto: b.parcial * 2, partidaId: b.id })];
    expect(calcularEvm(r, c)!.ultimo!.cpi).toBeCloseTo(0.5, 4);
  });
});

describe('resumen por rubro', () => {
  it('sin documentos, cada agrupación suma el presupuesto y nada está comprometido', () => {
    for (const por of ['recurso', 'titulo', 'partida'] as const) {
      const x = resumirCostos(r, controlVacio(), por);
      expect(x.directo.presupuestado).toBeCloseTo(r.pie.costoDirecto, 1);
      expect(x.filas.reduce((s, f) => s + f.presupuestado, 0)).toBeCloseTo(r.pie.costoDirecto, 0);
      expect(x.gastosGenerales.presupuestado).toBeCloseTo(r.pie.gg, 2);
      expect(x.directo.comprometido).toBe(0);
      expect(x.directo.ganado).toBeNull();
    }
  });

  it('una orden compromete su monto o lo facturado si es más; cerrada o anulada, solo lo facturado', () => {
    const b = r.hojas[0].partida.id;
    const ver = (o: Partial<OrdenCosto>, montos: number[]) => {
      const c = controlVacio();
      c.costos = { ordenes: [orden({ partidaId: b, ...o })], gastos: montos.map((monto) => gasto({ monto, ordenId: 'o1', recurso: 'EQ' })) };
      const f = resumirCostos(r, c, 'recurso').filas.find((x) => x.clave === 'MAT')!;
      return [f.comprometido, f.ejecutado];
    };
    expect(ver({}, [300])).toEqual([1000, 300]);
    expect(ver({}, [700, 500])).toEqual([1200, 1200]);
    expect(ver({ estado: 'cerrada' }, [300])).toEqual([300, 300]);
    expect(ver({ estado: 'anulada' }, [])).toEqual([0, 0]);
  });

  it('el gasto de un título cuenta en ese título y el de una partida que no existe queda sin asignar', () => {
    const t = r.filas.find((f) => f.esTitulo && f.nivel === 1)!;
    const c = controlVacio();
    c.costos.gastos = [gasto({ partidaId: t.partida.id, monto: 50 }), gasto({ partidaId: 'no-existe', monto: 30 })];
    const x = resumirCostos(r, c, 'titulo');
    expect(x.filas.find((f) => f.codigo === t.partida.codigo)!.ejecutado).toBe(50);
    expect(x.filas.find((f) => f.clave === 'sin-asignar')!.ejecutado).toBe(30);
    expect(x.directo.ejecutado).toBe(80);
  });

  it('la variación compara lo ganado con lo gastado hasta el último corte', () => {
    const c = conBase();
    const b = c.lineaBase!.partidas[0];
    c.cortes = [corte('k1', b.fin, null, { [b.id]: b.metrado / 2 })];
    c.costos.gastos = [gasto({ fecha: b.fin, partidaId: b.id, monto: 100 }), gasto({ fecha: sumarDias(b.fin, 3), partidaId: b.id, monto: 900 })];
    const f = resumirCostos(r, c, 'partida').filas.find((x) => x.clave === b.id)!;
    expect(f.ejecutado).toBe(1000);
    expect(f.variacion).toBeCloseTo((b.metrado / 2) * b.pu - 100, 1);
  });

  it('el presupuesto vigente coincide con el del valor ganado cuando hay cambios aprobados', () => {
    const c = conBase();
    const b = c.lineaBase!.partidas[0];
    const cambio = { id: 'x', numero: '1', tipo: 'adicional' as const, fecha: b.inicio, descripcion: '', causa: '', monto: 5000, plazoDias: 0, estado: 'aprobado' as const };
    c.cambios = [cambio, { ...cambio, id: 'y', partidas: [{ partidaId: b.id, metrado: 1 }] }];
    c.cortes = [corte('k1', b.fin)];
    for (const por of ['recurso', 'titulo', 'partida'] as const) expect(resumirCostos(r, c, por).directo.presupuestado).toBeCloseTo(calcularEvm(r, c)!.bacVigente, 0);
  });
});

describe('casos límite de la revisión', () => {
  it('dos cortes del mismo día: el segundo cuesta 0 y no borra el AC', () => {
    const c: Control = { ...controlVacio(), cortes: [corte('a', '2026-01-07'), corte('b', '2026-01-07')], costos: { ordenes: [], gastos: [gasto({ fecha: '2026-01-07', monto: 10 })] } };
    expect([...costoDeCortes(c).values()].map((k) => k.monto)).toEqual([10, 0]);
    // sin gastos no cambia nada en los proyectos anteriores
    expect([...costoDeCortes({ ...c, cortes: [corte('a', '2026-01-07', 5), corte('b', '2026-01-07')], costos: { ordenes: [], gastos: [] } }).values()].map((k) => k.monto)).toEqual([5, null]);
  });

  it('no compara lo ganado con lo gastado si hay costos a mano, si no hay gastos o si no tienen fecha', () => {
    const c = conBase();
    const b = c.lineaBase!.partidas[0];
    c.cortes = [corte('k', b.fin, 500, { [b.id]: b.metrado })];
    expect(resumirCostos(r, c, 'recurso').sinVariacion).toMatch(/a mano/);
    expect(resumirCostos(r, c, 'recurso').directo.variacion).toBeNull();
    c.cortes[0].costoReal = null;
    c.costos.gastos = [gasto({ fecha: '', monto: 99 })];
    expect(resumirCostos(r, c, 'recurso').directo.variacion).toBeNull();
    c.costos.gastos.push(gasto({ fecha: b.fin, monto: 40 }));
    expect(resumirCostos(r, c, 'recurso').directo.variacion).toBeCloseTo(b.metrado * b.pu - 40, 1);
  });

  it('el cierre del informe conserva la orden posterior de un gasto del periodo, sin comprometer su saldo', () => {
    const c: Control = { ...controlVacio(), costos: { ordenes: [orden({ recurso: 'GG', fecha: '2026-03-01' }), orden({ id: 'o2', fecha: '2026-03-01' })], gastos: [gasto({ ordenId: 'o1', monto: 100 }), gasto({ fecha: '2026-02-20' }), gasto({ fecha: '' })] } };
    const x = controlAlCierre(c, '2026-01-31');
    expect(x.costos.ordenes.map((o) => o.id)).toEqual(['o1']);
    expect(x.costos.gastos).toHaveLength(1);
    const s = resumirCostos(r, x, 'recurso');
    expect([s.gastosGenerales.comprometido, s.directo.ejecutado]).toEqual([100, 0]);
  });

  it('no trae del kanban una orden que ya se escribió a mano', () => {
    const c = controlVacio();
    c.kanban.tarjetas = [{ id: 'a', insumo: '', descripcion: '', unidad: '', cantidad: 1, partidaId: '', fechaNecesaria: '', fechaPedido: '', estado: 'pedido', proveedor: '', ordenCompra: 'oc-1 ', nota: '', restriccionId: '', historial: [] }];
    expect(ordenesDesdeKanban(r, c)).toHaveLength(1);
    c.costos.ordenes = [orden({})];
    expect(ordenesDesdeKanban(r, c)).toEqual([]);
  });

  it('un exceso que cabe en un adicional sin partidas es aviso, no sobregiro', () => {
    const c = conBase();
    const sc = resumirCostos(r, c, 'recurso').filas.find((f) => f.clave === 'SC')!;
    c.costos.gastos = [gasto({ recurso: 'SC', monto: sc.presupuestado + 500 })];
    const nivel = () => alertasCostos(r, c).find((x) => x.texto.startsWith('SC '))!.nivel;
    expect(nivel()).toBe('error');
    c.cambios = [{ id: 'x', numero: '1', tipo: 'adicional', fecha: '2026-01-01', descripcion: '', causa: '', monto: 5000, plazoDias: 0, estado: 'aprobado' }];
    expect(nivel()).toBe('advertencia');
  });
});

describe('alertas y enlaces', () => {
  it('avisa sobregiros, órdenes pasadas, repetidos y gastos sin partida, también en el centro de pendientes', () => {
    const p = proyectoEjemplo();
    const id = r.hojas[0].partida.id;
    const c = controlVacio();
    c.costos = { ordenes: [orden({ partidaId: id, monto: 100 })], gastos: [
      gasto({ ordenId: 'o1', monto: 150 }), gasto({ recurso: 'GG', monto: r.pie.gg + 1000 }), gasto({ numero: 'F1', proveedor: 'A', monto: 5 }), gasto({ numero: 'f1', proveedor: 'a', monto: 5 })] };
    const textos = alertasCostos(r, c).map((x) => x.texto).join('\n');
    expect(textos).toMatch(/Gastos generales: comprometido .* 1,000\.00 por encima/);
    expect(textos).toMatch(/Orden OC-1: facturado .* 50\.00 más/);
    expect(textos).toMatch(/Posible documento repetido: f1/);
    expect(textos).toMatch(/2 gastos a costo directo sin partida/);
    expect(centroPendientes(calcularTodo({ ...p, control: c }), '2026-01-01').some((x) => x.modulo === 'costos' && x.nivel === 'error')).toBe(true);
    expect(alertasCostos(r, controlVacio())).toEqual([]);
  });

  it('las tarjetas con O/C pasan a órdenes una sola vez, agrupadas por número y partida', () => {
    const ins = r.proyecto.insumos.find((i) => i.tipo === 'MAT' && !i.moneda)!;
    const t = { insumo: ins.codigo, descripcion: 'Material', unidad: 'und', cantidad: 2, partidaId: r.hojas[0].partida.id, fechaNecesaria: '2026-02-01', fechaPedido: '2026-01-20', estado: 'pedido' as const, proveedor: 'P', ordenCompra: '77', nota: '', restriccionId: '', historial: [] };
    const c = controlVacio();
    c.kanban.tarjetas = [{ ...t, id: 'a' }, { ...t, id: 'b' }, { ...t, id: 'c', partidaId: r.hojas[1].partida.id }, { ...t, id: 'd', ordenCompra: '' }];
    const os = ordenesDesdeKanban(r, c);
    expect(os.map((o) => o.tarjetas)).toEqual([['a', 'b'], ['c']]);
    expect(os[0].monto).toBeCloseTo(4 * ins.precio, 1);
    c.costos.ordenes = os;
    expect(ordenesDesdeKanban(r, c)).toEqual([]);
  });

  it('al eliminar una orden sus gastos conservan el recurso y la partida', () => {
    const c = { ordenes: [orden({ recurso: 'SC', partidaId: 'p' })], gastos: [gasto({ ordenId: 'o1' })] };
    eliminarOrden(c, 'o1');
    expect(c.ordenes).toEqual([]);
    expect(c.gastos[0]).toMatchObject({ ordenId: '', recurso: 'SC', partidaId: 'p' });
  });

  it('un control anterior abre sin costos y los datos dañados se corrigen', () => {
    const viejo = { ...controlVacio() } as Partial<Control>;
    delete viejo.costos;
    expect(normalizarControl(viejo).costos).toEqual({ ordenes: [], gastos: [] });
    expect(centroPendientes(calcularTodo({ ...proyectoEjemplo(), control: viejo as Control }), '2026-01-01')).toBeDefined();
    const x = normalizarCostos({ ordenes: [null, { id: 'a', recurso: 'ZZ', monto: 'x' }], gastos: 'no' });
    expect(x.ordenes[0]).toMatchObject({ recurso: 'MAT', monto: 0, estado: 'abierta', tarjetas: [] });
    expect(x.gastos).toEqual([]);
  });

  it('la demostración reparte el costo de los cortes en gastos y no cambia el CPI de conjunto', () => {
    const c = controlDemostracion(r);
    const k = [...costoDeCortes(c).values()];
    expect(k.every((x) => x.origen === 'gastos' && x.monto! > 0)).toBe(true);
    const u = calcularEvm(r, c)!.ultimo!;
    expect(u.ac).toBeCloseTo(resumirCostos(r, c, 'recurso').directo.ejecutado, 1);
    expect(u.cpi).toBeGreaterThan(0.85);
    expect(u.cpi).toBeLessThan(1.1);
  });
});
