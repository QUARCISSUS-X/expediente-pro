// Diálogos de la gestión del proyecto: tarea (datos, fechas, predecesoras) y evento del calendario (con repetición).
import { type ReactNode, useState } from 'react';
import {
  conAvance, conEstado, eliminarTarea, ESTADOS_TAREA, type EstadoTarea, type EventoProyecto, FASES_TAREA, fechaRazonable, type Gestion, guardarTarea, type Prioridad, PRIORIDADES,
  type Repeticion, REPETICIONES, type Tarea,
} from '../../engine/gestion';
import { num } from '../../engine/util';
import { Campo, Modal } from '../componentes';
import { opcionesPartidas, useControl } from '../control';
import type { Contexto } from '../estado';

const Opciones = ({ lista }: { lista: readonly { id: string; texto: string }[] }) => <>{lista.map((x) => <option key={x.id} value={x.id}>{x.texto}</option>)}</>;

/** Nombres para sugerir como responsable: el equipo y los que ya se usan en las tareas. */
export const nombresResponsables = (g: Gestion): string[] => [...new Set([...g.equipo.map((p) => p.nombre), ...g.tareas.map((t) => t.responsable)].map((x) => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));

const ListaNombres = ({ g }: { g: Gestion }) => <datalist id="responsables-gestion">{nombresResponsables(g).map((x) => <option key={x} value={x} />)}</datalist>;

function Pie({ error, eliminar, alCerrar, guardar }: { error: string; eliminar?: () => void; alCerrar: () => void; guardar: () => void }): ReactNode {
  return (
    <>
      {eliminar && <button className="boton" onClick={eliminar}>Eliminar</button>}
      <span className="separador" />
      {error && <span className="pequeno" role="alert">{error}</span>}
      <button className="boton" onClick={alCerrar}>Cancelar</button>
      <button className="boton primario" onClick={guardar} disabled={!!error}>Guardar</button>
    </>
  );
}

export function DialogoTarea({ ctx, inicial, alCerrar }: { ctx: Contexto; inicial: Tarea; alCerrar: () => void }) {
  const { c, mut } = useControl(ctx);
  const [t, setT] = useState(inicial);
  const existe = c.gestion.tareas.some((x) => x.id === inicial.id);
  const set = (d: Partial<Tarea>) => setT((x) => ({ ...x, ...d }));
  const otras = c.gestion.tareas.filter((x) => x.id !== t.id);
  const fases = [...new Set([...FASES_TAREA, ...c.gestion.tareas.map((x) => x.fase).filter(Boolean)])];
  const error = !t.nombre.trim() ? 'Escriba el nombre de la tarea' : !t.inicio || (!t.hito && !t.fin) ? 'Complete las fechas' : !fechaRazonable(t.inicio) || (!t.hito && !fechaRazonable(t.fin)) ? 'Revise el año de las fechas' : !t.hito && t.fin < t.inicio ? 'El fin es anterior al inicio' : '';
  const guardar = () => { mut((d) => guardarTarea(d.gestion, { ...t, nombre: t.nombre.trim() })); alCerrar(); };
  const eliminar = () => {
    if (!window.confirm(`¿Eliminar la tarea ${t.codigo} ${t.nombre}?`)) return;
    mut((d) => eliminarTarea(d.gestion, t.id));
    alCerrar();
  };
  return (
    <Modal titulo={existe ? `Tarea ${t.codigo}` : `Nueva tarea ${t.codigo}`} alCerrar={alCerrar} pie={<Pie error={error} eliminar={existe ? eliminar : undefined} alCerrar={alCerrar} guardar={guardar} />}>
      <ListaNombres g={c.gestion} />
      <datalist id="fases-gestion">{fases.map((f) => <option key={f} value={f} />)}</datalist>
      <div className="rejilla">
        <Campo etiqueta="Tarea" className="ancho-total"><input className="entrada" autoFocus value={t.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Campo>
        <Campo etiqueta="Fase"><input className="entrada" list="fases-gestion" value={t.fase} onChange={(e) => set({ fase: e.target.value })} /></Campo>
        <Campo etiqueta="Responsable"><input className="entrada" list="responsables-gestion" value={t.responsable} onChange={(e) => set({ responsable: e.target.value })} /></Campo>
        <Campo etiqueta="Prioridad"><select className="entrada" value={t.prioridad} onChange={(e) => set({ prioridad: e.target.value as Prioridad })}><Opciones lista={PRIORIDADES} /></select></Campo>
        <Campo etiqueta="Estado"><select className="entrada" value={t.estado} onChange={(e) => setT((x) => conEstado(x, e.target.value as EstadoTarea))}><Opciones lista={ESTADOS_TAREA} /></select></Campo>
        <Campo etiqueta="Avance (%)"><input className="entrada" type="number" min={0} max={100} value={t.avance} onChange={(e) => setT((x) => conAvance(x, num(e.target.value)))} /></Campo>
        <Campo etiqueta={t.hito ? 'Fecha del hito' : 'Inicio'}><input className="entrada" type="date" value={t.inicio} onChange={(e) => set({ inicio: e.target.value })} /></Campo>
        {!t.hito && <Campo etiqueta="Fin"><input className="entrada" type="date" value={t.fin} onChange={(e) => set({ fin: e.target.value })} /></Campo>}
        <label className="casilla"><input type="checkbox" checked={t.hito} onChange={(e) => set({ hito: e.target.checked, fin: t.fin || t.inicio })} /> Es un hito (sin duración)</label>
        <Campo etiqueta="Partida relacionada" className="ancho-total">
          <select className="entrada" value={t.partidaId} onChange={(e) => set({ partidaId: e.target.value })}>{opcionesPartidas(ctx.resultados).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}</select>
        </Campo>
        {otras.length > 0 && (
          <fieldset className="ancho-total lista-predecesoras">
            <legend>Empieza después de</legend>
            {otras.map((o) => (
              <label key={o.id} className="casilla">
                <input type="checkbox" checked={t.predecesoras.includes(o.id)} onChange={(e) => set({ predecesoras: e.target.checked ? [...t.predecesoras, o.id] : t.predecesoras.filter((p) => p !== o.id) })} /> {o.codigo} {o.nombre}
              </label>
            ))}
          </fieldset>
        )}
        <Campo etiqueta="Nota" className="ancho-total"><textarea className="entrada" rows={3} value={t.nota} onChange={(e) => set({ nota: e.target.value })} /></Campo>
      </div>
    </Modal>
  );
}

export function DialogoEvento({ ctx, inicial, alCerrar }: { ctx: Contexto; inicial: EventoProyecto; alCerrar: () => void }) {
  const { c, mut } = useControl(ctx);
  const [e, setE] = useState(inicial);
  const existe = c.gestion.eventos.some((x) => x.id === inicial.id);
  const set = (d: Partial<EventoProyecto>) => setE((x) => ({ ...x, ...d }));
  const error = !e.titulo.trim() ? 'Escriba el título' : !e.fecha ? 'Indique la fecha' : !fechaRazonable(e.fecha) ? 'Revise el año de la fecha' : e.repetir !== 'no' && e.hasta && e.hasta < e.fecha ? 'La última fecha es anterior a la primera' : '';
  const guardar = () => {
    mut((d) => {
      const i = d.gestion.eventos.findIndex((x) => x.id === e.id);
      if (i < 0) d.gestion.eventos.push(e);
      else d.gestion.eventos[i] = e;
    });
    alCerrar();
  };
  const eliminar = () => {
    if (!window.confirm(`¿Eliminar «${e.titulo}»${e.repetir === 'no' ? '' : ' y todas sus repeticiones'}?`)) return;
    mut((d) => { d.gestion.eventos = d.gestion.eventos.filter((x) => x.id !== e.id); });
    alCerrar();
  };
  return (
    <Modal titulo={existe ? 'Evento' : 'Nuevo evento'} alCerrar={alCerrar} pie={<Pie error={error} eliminar={existe ? eliminar : undefined} alCerrar={alCerrar} guardar={guardar} />}>
      <ListaNombres g={c.gestion} />
      <div className="rejilla">
        <Campo etiqueta="Título" className="ancho-total"><input className="entrada" autoFocus value={e.titulo} onChange={(x) => set({ titulo: x.target.value })} /></Campo>
        <Campo etiqueta="Fecha"><input className="entrada" type="date" value={e.fecha} onChange={(x) => set({ fecha: x.target.value })} /></Campo>
        <Campo etiqueta="Hora" ayuda="Vacío = todo el día"><input className="entrada" type="time" value={e.hora} onChange={(x) => set({ hora: x.target.value })} /></Campo>
        <Campo etiqueta="Se repite"><select className="entrada" value={e.repetir} onChange={(x) => set({ repetir: x.target.value as Repeticion })}><Opciones lista={REPETICIONES} /></select></Campo>
        {e.repetir !== 'no' && <Campo etiqueta="Hasta" ayuda="Vacío = hasta el fin de obra"><input className="entrada" type="date" value={e.hasta} onChange={(x) => set({ hasta: x.target.value })} /></Campo>}
        <Campo etiqueta="Responsable"><input className="entrada" list="responsables-gestion" value={e.responsable} onChange={(x) => set({ responsable: x.target.value })} /></Campo>
      </div>
    </Modal>
  );
}
