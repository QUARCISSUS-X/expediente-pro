// Gestión del proyecto › Calendario: mes con todo lo que tiene fecha (tareas, hitos, reuniones, feriados, cortes, consultas, materiales) y exportación .ics.
import { useMemo, useState } from 'react';
import { type EntradaCalendario, entradasCalendario, type TipoEntrada, TIPOS_ENTRADA } from '../../engine/auditoria';
import { hoyIso, lunesDe } from '../../engine/control';
import type { EventoProyecto } from '../../engine/gestion';
import { mesAnioLargo, sumarDias, uid } from '../../engine/util';
import { generarIcs } from '../../export/gestion';
import { useControl } from '../control';
import { descargar, type Contexto } from '../estado';
import { DialogoEvento } from './GestionDialogos';

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAX_POR_DIA = 4;
/** Se ven al abrir; las partidas y los materiales pueden ser muchos y se activan con su casilla. */
const VISIBLES: TipoEntrada[] = ['feriado', 'evento', 'hito', 'tarea', 'corte', 'consulta', 'restriccion'];

const moverMes = (iso: string, n: number) => {
  const [a, m] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 10);
};
const eventoNuevo = (fecha: string): EventoProyecto => ({ id: uid('eve'), titulo: '', fecha, hora: '', repetir: 'no', hasta: '', responsable: '' });

export function GestionCalendario({ ctx, fecha, abrirTarea }: { ctx: Contexto; fecha: string; abrirTarea: (id: string) => void }) {
  const { c } = useControl(ctx);
  const r = ctx.resultados;
  const [mes, setMes] = useState(`${fecha.slice(0, 7)}-01`);
  const [tipos, setTipos] = useState<TipoEntrada[]>(VISIBLES);
  const [evento, setEvento] = useState<EventoProyecto | null>(null);
  const [abierto, setAbierto] = useState('');
  const desde = lunesDe(mes);
  const ultimo = sumarDias(moverMes(mes, 1), -1);
  const hasta = sumarDias(lunesDe(ultimo), 6);
  const porDia = useMemo(() => {
    const m = new Map<string, EntradaCalendario[]>();
    for (const e of entradasCalendario(r, c, desde, hasta, fecha)) if (tipos.includes(e.tipo)) m.set(e.fecha, [...(m.get(e.fecha) ?? []), e]);
    return m;
  }, [r, c, desde, hasta, fecha, tipos]);
  const dias: string[] = [];
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) dias.push(d);

  const abrir = (e: EntradaCalendario) => {
    if (e.tareaId) abrirTarea(e.tareaId);
    else if (e.eventoId) setEvento(c.gestion.eventos.find((x) => x.id === e.eventoId) ?? null);
    else if (e.partidaId) ctx.abrirFicha(e.partidaId);
  };
  const exportar = () => {
    // todo el proyecto: desde la primera tarea o el inicio de obra hasta un año después del fin
    const inicio = [r.programa.inicio, ...c.gestion.tareas.map((t) => t.inicio), ...c.gestion.eventos.map((e) => e.fecha)].filter(Boolean).sort()[0] ?? fecha;
    const entradas = entradasCalendario(r, c, inicio, sumarDias(r.programa.fin || fecha, 365), fecha).filter((e) => tipos.includes(e.tipo));
    if (!entradas.length) { ctx.avisar('No hay nada que exportar con los tipos marcados', true); return; }
    descargar(`${r.proyecto.meta.codigo || 'proyecto'}_Calendario.ics`, generarIcs(r.proyecto.meta.nombre, entradas), 'text/calendar;charset=utf-8');
    ctx.avisar(`Calendario con ${entradas.length} fechas descargado: ábralo con Google Calendar, Outlook o el teléfono`);
  };
  const hoy = hoyIso();
  return (
    <>
      <div className="fila-flex" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
        <button className="boton" onClick={() => setMes(moverMes(mes, -1))} aria-label="Mes anterior">◀</button>
        <strong className="mes-titulo" aria-live="polite">{mesAnioLargo(mes)}</strong>
        <button className="boton" onClick={() => setMes(moverMes(mes, 1))} aria-label="Mes siguiente">▶</button>
        <span className="separador" />
        <button className="boton" onClick={exportar}>Exportar calendario (.ics)</button>
        <button className="boton primario" onClick={() => setEvento(eventoNuevo(fecha.startsWith(mes.slice(0, 7)) ? fecha : mes))}>Nuevo evento</button>
      </div>
      <div className="leyenda-calendario">
        {TIPOS_ENTRADA.map((t) => (
          <label key={t.id} className="casilla">
            <input type="checkbox" checked={tipos.includes(t.id)} onChange={(e) => setTipos((x) => (e.target.checked ? [...x, t.id] : x.filter((y) => y !== t.id)))} />
            <i className={`marca-cal ${t.id}`} />{t.texto}
          </label>
        ))}
      </div>
      <div className="calendario" role="grid" aria-label={`Calendario de ${mesAnioLargo(mes)}`}>
        <div role="row" className="cal-fila">{DIAS.map((d) => <div key={d} role="columnheader" className="cal-cab">{d}</div>)}</div>
        {Array.from({ length: dias.length / 7 }, (_, s) => (
          <div role="row" className="cal-fila" key={dias[s * 7]}>
            {dias.slice(s * 7, s * 7 + 7).map((d) => {
              const xs = porDia.get(d) ?? [];
              const todo = abierto === d;
              return (
                <div key={d} role="gridcell" className={`cal-dia${d < mes || d > ultimo ? ' fuera' : ''}${xs.some((x) => x.tipo === 'feriado') ? ' feriado' : ''}${d === hoy ? ' hoy' : ''}${d === fecha ? ' corte' : ''}`}>
                  <button className="cal-num" onClick={() => setEvento(eventoNuevo(d))} title="Agregar un evento" aria-label={`Agregar un evento el ${d.split('-').reverse().join('/')}`}>{Number(d.slice(8))}</button>
                  {(todo ? xs : xs.slice(0, MAX_POR_DIA)).map((e) => {
                    const cuerpo = <>{e.hora && <b>{e.hora} </b>}{e.texto}</>;
                    const clase = `cal-entrada ${e.tipo}${e.alerta ? ' alerta' : ''}`;
                    const titulo = [e.texto, e.detalle, e.alerta ? 'Vencido' : ''].filter(Boolean).join(' · ');
                    return e.tareaId || e.eventoId || e.partidaId
                      ? <button key={e.id} className={clase} title={titulo} onClick={() => abrir(e)}>{cuerpo}</button>
                      : <span key={e.id} className={clase} title={titulo}>{cuerpo}</span>;
                  })}
                  {xs.length > MAX_POR_DIA && <button className="cal-mas" onClick={() => setAbierto(todo ? '' : d)}>{todo ? 'ver menos' : `${xs.length - MAX_POR_DIA} más`}</button>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {evento && <DialogoEvento ctx={ctx} inicial={evento} alCerrar={() => setEvento(null)} />}
    </>
  );
}
