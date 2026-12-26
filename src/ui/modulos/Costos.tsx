// Costos de obra: resumen por rubro (presupuestado, comprometido, ejecutado, disponible y ganado), órdenes y gastos.
import { useMemo, useState } from 'react';
import { ESTADOS_ORDEN, eliminarOrden, type GastoObra, montoGasto, ordenDe, type OrdenCosto, RECURSOS_COSTO, type RecursoCosto, TIPOS_GASTO } from '../../engine/costos';
import { type AgrupacionCosto, alertasCostos, type FilaCosto, ordenesDesdeKanban, resumirCostos } from '../../engine/costosResumen';
import { hoyIso } from '../../engine/control';
import type { Resultados } from '../../engine/types';
import { fmt, num, uid } from '../../engine/util';
import { type Columna, EntradaTexto, Insignia, Pestanas, TablaEditable } from '../componentes';
import { fc, pct, useControl } from '../control';
import type { Contexto } from '../estado';
import { Indicador } from '../graficos';

type Pest = 'resumen' | 'ordenes' | 'gastos';
const LISTA = 'costos-partidas';
const recursos = RECURSOS_COSTO.map((x) => ({ valor: x.id, texto: x.texto }));

/** Partidas y títulos por identificador y por código, para escribir «02.01» y ver el nombre. */
function usePartidas(r: Resultados) {
  return useMemo(() => {
    const filas = r.filas.map((f) => ({ id: f.partida.id, codigo: f.partida.codigo, nombre: `${f.partida.codigo} ${f.partida.descripcion}` }));
    return { filas, porId: new Map(filas.map((f) => [f.id, f])), porCodigo: new Map(filas.map((f) => [f.codigo, f])) };
  }, [r.filas]);
}

export function ModCostos({ ctx }: { ctx: Contexto }) {
  const { c } = useControl(ctx);
  const [pest, setPest] = useState<Pest>('resumen');
  const partidas = usePartidas(ctx.resultados);
  const alertas = useMemo(() => alertasCostos(ctx.resultados, c), [ctx.resultados, c]);
  return (
    <div className="modulo">
      <div className="modulo-cabecera">
        <div>
          <h1>Costos de obra</h1>
          <p className="proposito">Registre las órdenes de compra o servicio y los gastos con su comprobante. El programa compara cada rubro con el presupuesto y llena el costo real de los cortes de avance. Montos sin IGV.</p>
        </div>
      </div>
      <datalist id={LISTA}>{partidas.filas.map((f) => <option key={f.id} value={f.nombre} />)}</datalist>
      <Pestanas
        valor={pest}
        alCambiar={setPest}
        opciones={[
          { id: 'resumen', texto: 'Resumen por rubro', extra: alertas.length ? <Insignia estado={alertas.some((x) => x.nivel === 'error') ? 'error' : 'advertencia'}>{alertas.length}</Insignia> : undefined },
          { id: 'ordenes', texto: 'Órdenes' },
          { id: 'gastos', texto: 'Gastos' },
        ]}
      />
      {pest === 'resumen' && <Resumen ctx={ctx} alertas={alertas} irA={setPest} />}
      {pest === 'ordenes' && <Ordenes ctx={ctx} partidas={partidas} />}
      {pest === 'gastos' && <Gastos ctx={ctx} partidas={partidas} />}
    </div>
  );
}

// ------------------------------------------------------------------ resumen

const signo = (v: number | null) => (v === null ? undefined : v < -0.5 ? 'mal' : undefined);

function Resumen({ ctx, alertas, irA }: { ctx: Contexto; alertas: ReturnType<typeof alertasCostos>; irA: (p: Pest) => void }) {
  const { c } = useControl(ctx);
  const r = ctx.resultados;
  const [por, setPor] = useState<AgrupacionCosto>('recurso');
  const s = useMemo(() => resumirCostos(r, c, por), [r, c, por]);
  const m = r.proyecto.meta.moneda;
  const vacio = !c.costos.ordenes.length && !c.costos.gastos.length;
  const columnas: Columna<FilaCosto>[] = [
    { clave: 'c', titulo: 'Ítem', ancho: 80, valor: (f) => f.codigo },
    { clave: 'n', titulo: 'Rubro', valor: (f) => f.nombre },
    { clave: 'p', titulo: 'Presupuestado', num: true, ancho: 120, valor: (f) => f.presupuestado },
    { clave: 'co', titulo: 'Comprometido', num: true, ancho: 120, valor: (f) => f.comprometido },
    { clave: 'e', titulo: 'Ejecutado', num: true, ancho: 120, valor: (f) => f.ejecutado },
    { clave: 'd', titulo: 'Disponible', num: true, ancho: 120, valor: (f) => f.disponible, clase: (f) => signo(f.disponible) },
    { clave: 'u', titulo: '% usado', num: true, ancho: 80, valor: (f) => pct(f.usoPct), clase: (f) => ((f.usoPct ?? 0) > 100 ? 'mal' : undefined) },
    { clave: 'g', titulo: 'Ganado', num: true, ancho: 120, valor: (f) => f.ganado ?? '—' },
    { clave: 'v', titulo: 'Variación', num: true, ancho: 120, valor: (f) => f.variacion ?? '—', clase: (f) => signo(f.variacion) },
  ];
  const pie = [s.directo, s.gastosGenerales, s.total].map((f) => (
    <tr key={f.clave} className="total">{columnas.map((k, i) => { const v = k.valor(f, 0); return <td key={k.clave} className={i > 1 ? `num ${k.clase?.(f) ?? ''}` : undefined}>{typeof v === 'number' ? fmt(v) : (v as string)}</td>; })}</tr>
  ));
  return (
    <>
      <div className="indicadores">
        <Indicador titulo={`Presupuestado (${m})`} valor={fmt(s.directo.presupuestado, 0)} detalle={c.lineaBase ? 'costo directo: línea base y cambios aprobados' : 'costo directo del presupuesto actual'} />
        <Indicador titulo="Comprometido" valor={fmt(s.directo.comprometido, 0)} detalle={pct(s.directo.usoPct)} />
        <Indicador titulo="Ejecutado" valor={fmt(s.directo.ejecutado, 0)} detalle={`falta facturar ${fmt(s.directo.comprometido - s.directo.ejecutado, 0)}`} />
        <Indicador titulo="Disponible" valor={fmt(s.directo.disponible, 0)} estado={s.directo.disponible < 0 ? 'error' : 'ok'} />
        <Indicador titulo="Variación de costo" valor={s.directo.variacion === null ? '—' : fmt(s.directo.variacion, 0)} detalle={s.sinVariacion || `ganado − ejecutado al ${fc(s.fechaCorte)}`} estado={s.directo.variacion === null ? 'neutra' : s.directo.variacion < 0 ? 'error' : 'ok'} />
      </div>
      {vacio && (
        <div className="vacio">
          <p><strong>Todavía no hay órdenes ni gastos.</strong></p>
          <p>Empiece por los gastos que ya tiene (facturas y planillas), o por las órdenes si quiere ver también lo comprometido.</p>
          <button className="boton primario" onClick={() => irA('gastos')}>Registrar gastos</button>{' '}
          <button className="boton" onClick={() => irA('ordenes')}>Registrar órdenes</button>
        </div>
      )}
      {alertas.length > 0 && (
        <ul className="lista-alertas" aria-label="Alertas de costos">
          {alertas.map((a, i) => <li key={i}><Insignia estado={a.nivel}>{a.nivel === 'error' ? 'Sobregiro' : 'Revisar'}</Insignia> {a.texto}</li>)}
        </ul>
      )}
      <div className="fila-flex" style={{ margin: '12px 0 8px' }}>
        <div className="segmentado" role="group" aria-label="Agrupar por">
          {([['recurso', 'Por recurso'], ['titulo', 'Por título'], ['partida', 'Por partida']] as const).map(([id, t]) => <button key={id} className="si" aria-pressed={por === id} onClick={() => setPor(id)}>{t}</button>)}
        </div>
        <span className="pequeno">Disponible = presupuestado − comprometido. Variación negativa: el rubro cuesta más de lo que vale lo avanzado.</span>
      </div>
      <TablaEditable filas={s.filas} columnas={columnas} clave={(f) => f.clave} pie={pie} etiqueta="Costos por rubro" />
    </>
  );
}

// ------------------------------------------------------------------ órdenes y gastos

type Partidas = ReturnType<typeof usePartidas>;

/** Columna de partida o título: se escribe el código y el navegador sugiere. */
function columnaPartida<T>(ctx: Contexto, partidas: Partidas, leer: (x: T) => string, cambiar: (x: T, id: string) => void): Columna<T> {
  return {
    clave: 'pt', titulo: 'Partida o título', ancho: 230, tipo: 'texto', lista: LISTA, placeholder: 'código, p. ej. 02.01',
    valor: (x) => { const id = leer(x); return id ? partidas.porId.get(id)?.nombre ?? '(ya no existe)' : ''; },
    cambiar: (x, v) => {
      const escrito = String(v ?? '').trim();
      const f = partidas.porCodigo.get(escrito.split(/\s+/)[0]);
      if (escrito && !f) return ctx.avisar(`No hay una partida ni un título con el código «${escrito.split(/\s+/)[0]}».`, true);
      cambiar(x, f?.id ?? '');
    },
  };
}

const contiene = (q: string, ...campos: string[]) => !q || campos.join(' ').toLowerCase().includes(q);

function Filtro({ valor, alCambiar, cuantos }: { valor: string; alCambiar: (v: string) => void; cuantos: string }) {
  return <><div style={{ width: 300 }}><EntradaTexto className="entrada" valor={valor} alCambiar={alCambiar} placeholder="Filtrar por proveedor, número o partida…" ariaLabel="Filtrar" /></div><span className="pequeno">{cuantos}</span></>;
}

function Ordenes({ ctx, partidas }: { ctx: Contexto; partidas: Partidas }) {
  const { c, mut } = useControl(ctx);
  const [filtro, setFiltro] = useState('');
  const { ordenes, gastos } = c.costos;
  const facturado = useMemo(() => {
    const f = new Map<string, number>();
    for (const g of gastos) if (g.ordenId) f.set(g.ordenId, (f.get(g.ordenId) ?? 0) + montoGasto(g));
    return f;
  }, [gastos]);
  const set = (id: string, d: Partial<OrdenCosto>) => mut((x) => { const o = x.costos.ordenes.find((y) => y.id === id); if (o) Object.assign(o, d); });
  const nueva = () => {
    setFiltro(''); // con un filtro puesto la fila nueva no se vería
    mut((x) => void x.costos.ordenes.push({ id: uid('oc'), numero: '', fecha: hoyIso(), proveedor: '', descripcion: '', recurso: 'MAT', partidaId: '', monto: 0, estado: 'abierta', tarjetas: [] }));
  };
  const delKanban = useMemo(() => ordenesDesdeKanban(ctx.resultados, c), [ctx.resultados, c]);
  const traer = () => {
    mut((x) => void x.costos.ordenes.push(...delKanban));
    ctx.avisar(`${delKanban.length} ${delKanban.length === 1 ? 'orden agregada' : 'órdenes agregadas'} al precio del presupuesto: revise los montos pactados.`);
  };
  const quitar = (o: OrdenCosto) => {
    const n = gastos.filter((g) => g.ordenId === o.id).length;
    if (window.confirm(`¿Eliminar la orden ${o.numero || 'sin número'}?${n ? ` Sus ${n} gastos se conservan sin orden.` : ''}`)) mut((x) => eliminarOrden(x.costos, o.id));
  };
  const q = filtro.trim().toLowerCase();
  const filas = [...ordenes].reverse().filter((o) => contiene(q, o.numero, o.proveedor, o.descripcion, partidas.porId.get(o.partidaId)?.nombre ?? ''));
  return (
    <>
      <div className="fila-flex" style={{ marginBottom: 8 }}>
        <button className="boton primario" onClick={nueva}>Nueva orden</button>
        <button className="boton" onClick={traer} disabled={!delKanban.length} title="Tarjetas del Kanban de materiales con número de O/C que todavía no están aquí">Traer del kanban{delKanban.length ? ` (${delKanban.length})` : ''}</button>
        <Filtro valor={filtro} alCambiar={setFiltro} cuantos={`${filas.length} de ${ordenes.length}`} />
      </div>
      <TablaEditable<OrdenCosto>
        etiqueta="Órdenes de compra y servicio"
        filas={filas}
        clave={(o) => o.id}
        alEliminar={quitar}
        vacio={<div className="vacio"><p>Una orden aparta presupuesto desde que se firma, aunque la factura llegue después.</p></div>}
        columnas={[
          { clave: 'n', titulo: 'Número', ancho: 100, tipo: 'texto', valor: (o) => o.numero, cambiar: (o, v) => set(o.id, { numero: String(v ?? '') }) },
          { clave: 'f', titulo: 'Fecha', ancho: 125, tipo: 'fecha', valor: (o) => o.fecha, cambiar: (o, v) => set(o.id, { fecha: String(v ?? '') }) },
          { clave: 'p', titulo: 'Proveedor', ancho: 180, tipo: 'texto', valor: (o) => o.proveedor, cambiar: (o, v) => set(o.id, { proveedor: String(v ?? '') }) },
          { clave: 'd', titulo: 'Descripción', tipo: 'texto', valor: (o) => o.descripcion, cambiar: (o, v) => set(o.id, { descripcion: String(v ?? '') }) },
          { clave: 'r', titulo: 'Recurso', ancho: 130, tipo: 'select', opciones: recursos, valor: (o) => o.recurso, cambiar: (o, v) => set(o.id, { recurso: v as RecursoCosto }) },
          columnaPartida(ctx, partidas, (o) => o.partidaId, (o, id) => set(o.id, { partidaId: id })),
          { clave: 'm', titulo: 'Monto', ancho: 110, tipo: 'numero', valor: (o) => o.monto, cambiar: (o, v) => set(o.id, { monto: num(v) }) },
          { clave: 'fa', titulo: 'Facturado', ancho: 110, num: true, valor: (o) => facturado.get(o.id) ?? 0, clase: (o) => ((facturado.get(o.id) ?? 0) >= o.monto + 1 ? 'mal' : undefined) },
          { clave: 'e', titulo: 'Estado', ancho: 100, tipo: 'select', opciones: ESTADOS_ORDEN.map((x) => ({ valor: x.id, texto: x.texto })), valor: (o) => o.estado, cambiar: (o, v) => set(o.id, { estado: v as OrdenCosto['estado'] }) },
        ]}
      />
    </>
  );
}

function Gastos({ ctx, partidas }: { ctx: Contexto; partidas: Partidas }) {
  const { c, mut } = useControl(ctx);
  const [filtro, setFiltro] = useState('');
  const { ordenes, gastos } = c.costos;
  const set = (id: string, d: Partial<GastoObra>) => mut((x) => { const g = x.costos.gastos.find((y) => y.id === id); if (g) Object.assign(g, d); });
  const nuevo = () => {
    setFiltro('');
    mut((x) => void x.costos.gastos.push({ id: uid('gto'), tipo: 'factura', numero: '', fecha: hoyIso(), proveedor: '', descripcion: '', recurso: 'MAT', partidaId: '', monto: 0, ordenId: '' }));
  };
  const opOrdenes = useMemo(() => [{ valor: '', texto: '— Sin orden —' }, ...ordenes.map((o) => ({ valor: o.id, texto: [o.numero || 'Sin número', o.proveedor].filter(Boolean).join(' · ') }))], [ordenes]);
  // con orden, el recurso y la partida son los de la orden: así lo facturado siempre descuenta del mismo rubro
  const imputar = (g: GastoObra, d: Partial<GastoObra>) => (ordenDe(c.costos, g) ? ctx.avisar('El recurso y la partida de este gasto son los de su orden: cámbielos en la orden o quite el enlace.', true) : set(g.id, d));
  const enlazar = (g: GastoObra, ordenId: string) => {
    const o = ordenes.find((x) => x.id === ordenId);
    set(g.id, { ordenId, ...(o && !g.proveedor ? { proveedor: o.proveedor } : {}) });
  };
  const q = filtro.trim().toLowerCase();
  const filas = [...gastos].reverse().filter((g) => contiene(q, g.numero, g.proveedor, g.descripcion, ordenDe(c.costos, g)?.numero ?? '', partidas.porId.get((ordenDe(c.costos, g) ?? g).partidaId)?.nombre ?? ''));
  const m = ctx.resultados.proyecto.meta.moneda;
  return (
    <>
      <div className="fila-flex" style={{ marginBottom: 8 }}>
        <button className="boton primario" onClick={nuevo}>Nuevo gasto</button>
        <Filtro valor={filtro} alCambiar={setFiltro} cuantos={`${filas.length} de ${gastos.length} · ${m} ${fmt(filas.reduce((s, g) => s + montoGasto(g), 0))}`} />
        <span className="separador" />
        <span className="pequeno">La fecha es la del trabajo o la entrega: decide a qué corte pertenece.</span>
      </div>
      <TablaEditable<GastoObra>
        etiqueta="Gastos de obra"
        filas={filas}
        clave={(g) => g.id}
        alEliminar={(g) => { if (window.confirm(`¿Eliminar el gasto ${g.numero || 'sin número'}?`)) mut((x) => { x.costos.gastos = x.costos.gastos.filter((y) => y.id !== g.id); }); }}
        vacio={<div className="vacio"><p>Registre facturas, boletas y planillas. Las notas de crédito restan.</p></div>}
        columnas={[
          { clave: 't', titulo: 'Tipo', ancho: 125, tipo: 'select', opciones: TIPOS_GASTO.map((x) => ({ valor: x.id, texto: x.texto })), valor: (g) => g.tipo, cambiar: (g, v) => set(g.id, { tipo: v as GastoObra['tipo'], ...(v === 'planilla' && !g.ordenId ? { recurso: 'MO' as const } : {}) }) },
          { clave: 'n', titulo: 'Número', ancho: 100, tipo: 'texto', valor: (g) => g.numero, cambiar: (g, v) => set(g.id, { numero: String(v ?? '') }) },
          { clave: 'f', titulo: 'Fecha', ancho: 125, tipo: 'fecha', valor: (g) => g.fecha, cambiar: (g, v) => set(g.id, { fecha: String(v ?? '') }) },
          { clave: 'p', titulo: 'Proveedor', ancho: 160, tipo: 'texto', valor: (g) => g.proveedor, cambiar: (g, v) => set(g.id, { proveedor: String(v ?? '') }) },
          { clave: 'd', titulo: 'Descripción', tipo: 'texto', valor: (g) => g.descripcion, cambiar: (g, v) => set(g.id, { descripcion: String(v ?? '') }) },
          { clave: 'o', titulo: 'Orden', ancho: 150, tipo: 'select', opciones: opOrdenes, valor: (g) => ordenDe(c.costos, g)?.id ?? '', cambiar: (g, v) => enlazar(g, String(v ?? '')) },
          { clave: 'r', titulo: 'Recurso', ancho: 130, tipo: 'select', opciones: recursos, valor: (g) => (ordenDe(c.costos, g) ?? g).recurso, cambiar: (g, v) => imputar(g, { recurso: v as RecursoCosto }) },
          columnaPartida(ctx, partidas, (g) => (ordenDe(c.costos, g) ?? g).partidaId, (g, id) => imputar(g, { partidaId: id })),
          { clave: 'm', titulo: 'Monto', ancho: 110, tipo: 'numero', valor: (g) => g.monto, cambiar: (g, v) => set(g.id, { monto: num(v) }) },
        ]}
      />
    </>
  );
}
