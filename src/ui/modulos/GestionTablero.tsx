// Gestión del proyecto › Tablero: tareas y partidas por estado, con filtros; las tareas se arrastran, las partidas abren su ficha.
import { useState } from 'react';
import type { ItemGestion } from '../../engine/auditoria';
import { conEstado, ESTADOS_TAREA, type EstadoTarea, PRIORIDADES } from '../../engine/gestion';
import { Insignia } from '../componentes';
import { fc, useControl } from '../control';
import type { Contexto } from '../estado';

const MAX_TARJETAS = 60; // por columna: un presupuesto grande no debe frenar la pantalla
type Origen = 'tarea' | 'partida' | '';

const iniciales = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');

function Filtro({ valor, alCambiar, todos, lista }: { valor: string; alCambiar: (v: string) => void; todos: string; lista: { id: string; texto: string }[] }) {
  return (
    <select className="entrada" style={{ width: 190 }} value={valor} onChange={(e) => alCambiar(e.target.value)} aria-label={todos}>
      <option value="">{todos}</option>
      {lista.map((x) => <option key={x.id} value={x.id}>{x.texto}</option>)}
    </select>
  );
}

const unicos = (xs: string[]) => [...new Set(xs.filter(Boolean))].map((x) => ({ id: x, texto: x }));

export function GestionTablero({ ctx, items, abrirTarea }: { ctx: Contexto; items: ItemGestion[]; abrirTarea: (id: string) => void }) {
  const { mut } = useControl(ctx);
  const [origen, setOrigen] = useState<Origen>('');
  const [resp, setResp] = useState('');
  const [fase, setFase] = useState('');
  const [prio, setPrio] = useState('');
  const [texto, setTexto] = useState('');
  const [sobre, setSobre] = useState<EstadoTarea | null>(null);
  const q = texto.trim().toLowerCase();
  const visibles = items.filter((x) => (!origen || x.origen === origen) && (!resp || x.responsable === resp) && (!fase || x.fase === fase) && (!prio || x.prioridad === prio) && (!q || `${x.codigo} ${x.nombre} ${x.responsable}`.toLowerCase().includes(q)));
  const mover = (id: string, estado: EstadoTarea) => mut((d) => { d.gestion.tareas = d.gestion.tareas.map((t) => (t.id === id ? conEstado(t, estado) : t)); });
  const abrir = (x: ItemGestion) => (x.origen === 'tarea' ? abrirTarea(x.id) : ctx.abrirFicha(x.partidaId));
  return (
    <>
      <div className="fila-flex" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
        <select className="entrada" style={{ width: 170 }} value={origen} onChange={(e) => setOrigen(e.target.value as Origen)} aria-label="Tareas o partidas">
          <option value="">Tareas y partidas</option>
          <option value="tarea">Solo tareas</option>
          <option value="partida">Solo partidas</option>
        </select>
        <Filtro valor={resp} alCambiar={setResp} todos="Todos los responsables" lista={unicos(items.map((x) => x.responsable))} />
        <Filtro valor={fase} alCambiar={setFase} todos="Todas las fases" lista={unicos(items.map((x) => x.fase))} />
        <Filtro valor={prio} alCambiar={setPrio} todos="Todas las prioridades" lista={PRIORIDADES} />
        <input className="entrada" style={{ width: 200 }} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar…" aria-label="Buscar en el tablero" />
        <span className="pequeno">{visibles.length} de {items.length}</span>
      </div>
      <div className="kanban kanban-4">
        {ESTADOS_TAREA.map((col) => {
          const xs = visibles.filter((x) => x.estado === col.id).sort((a, b) => Number(a.origen === 'partida') - Number(b.origen === 'partida') || (a.fin || '9999').localeCompare(b.fin || '9999'));
          return (
            <div
              key={col.id}
              className={`kanban-col${sobre === col.id ? ' sobre' : ''}`}
              data-estado={col.id}
              onDragOver={(e) => { e.preventDefault(); setSobre(col.id); }}
              onDragLeave={() => setSobre((s) => (s === col.id ? null : s))}
              onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (id) mover(id, col.id); setSobre(null); }}
            >
              <h3><span>{col.texto}</span><span className="pequeno">{xs.length}</span></h3>
              {xs.slice(0, MAX_TARJETAS).map((x) => <Tarjeta key={x.id} x={x} abrir={() => abrir(x)} mover={(e) => mover(x.id, e)} />)}
              {xs.length > MAX_TARJETAS && <p className="pequeno">y {xs.length - MAX_TARJETAS} más: use los filtros para verlas.</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Tarjeta({ x, abrir, mover }: { x: ItemGestion; abrir: () => void; mover: (e: EstadoTarea) => void }) {
  const esTarea = x.origen === 'tarea';
  return (
    <div
      className={`kanban-tarjeta tarjeta-gestion${x.atrasada ? ' quiebre' : x.estado === 'bloqueada' ? ' pedir' : ''}${esTarea ? '' : ' de-partida'}`}
      draggable={esTarea}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', x.id)}
      data-tarjeta={x.id}
    >
      <div className="meta tarjeta-cab"><span>{x.codigo}{x.hito ? ' ◆ hito' : ''}{esTarea ? '' : ' · partida'}</span>{x.prioridad === 'alta' && <span>{x.critica ? 'Ruta crítica' : 'Alta'}</span>}</div>
      <button className="enlace-tarjeta" onClick={abrir}>{x.nombre}</button>
      {x.motivo && <div className="meta">{x.motivo}</div>}
      <div className="meta tarjeta-cab">
        <span>{x.responsable ? <><span className="avatar" aria-hidden="true">{iniciales(x.responsable)}</span> {x.responsable}</> : 'Sin responsable'}</span>
        <span>{x.fin ? `Fin ${fc(x.fin)}` : 'Sin fecha'}</span>
      </div>
      {!x.hito && <div className="progreso" role="progressbar" aria-label={`Avance de ${x.codigo}`} aria-valuenow={x.avance} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${x.avance}%` }} /></div>}
      <div className="acciones">
        <span className="meta">{x.hito ? '' : `${x.avance} %`} {x.atrasada && <Insignia estado="error">Atrasada</Insignia>}</span>
        {esTarea && (
          <select className="entrada chica" value={x.estado} onChange={(e) => mover(e.target.value as EstadoTarea)} aria-label={`Estado de ${x.codigo}`}>
            {ESTADOS_TAREA.map((e) => <option key={e.id} value={e.id}>{e.texto}</option>)}
          </select>
        )}
      </div>
    </div>
  );
}
