// Gestión del proyecto › Revisión del plan: acciones urgentes, hallazgos, hitos con su margen, avance por fase y carga por responsable.
import { useState } from 'react';
import { accionesUrgentes, type Auditoria, type EvaluacionHito, type Hallazgo, MAX_SIMULTANEAS, NOMBRE_HALLAZGO, textoHito } from '../../engine/auditoria';
import { ESTADOS_TAREA } from '../../engine/gestion';
import { Insignia } from '../componentes';
import { fc, pct } from '../control';
import type { Contexto } from '../estado';

const COLOR_HITO = { cumplido: 'ok', cumple: 'ok', ajustado: 'advertencia', incumple: 'error', sin_dato: 'neutra' } as const satisfies Record<EvaluacionHito['estado'], string>;

function Barra({ texto, valor, max, derecha }: { texto: string; valor: number; max: number; derecha: string }) {
  return (
    <div className="barra-gestion">
      <div className="fila-flex"><span>{texto}</span><span className="separador" /><span className="pequeno">{derecha}</span></div>
      <div className="progreso"><div style={{ width: `${max > 0 ? (valor / max) * 100 : 0}%` }} /></div>
    </div>
  );
}

export function GestionRevision({ ctx, auditoria: a, abrirTarea }: { ctx: Contexto; auditoria: Auditoria; abrirTarea: (id: string) => void }) {
  const [tipo, setTipo] = useState('');
  const urgentes = accionesUrgentes(a);
  const visibles = a.hallazgos.filter((h) => !tipo || h.tipo === tipo);
  const tipos = [...new Set(a.hallazgos.map((h) => h.tipo))];
  const maxEstado = Math.max(1, ...Object.values(a.porEstado));
  const abrir = (h: Hallazgo) => (h.tareaId ? abrirTarea(h.tareaId) : h.partidaId ? ctx.abrirFicha(h.partidaId) : undefined);
  return (
    <>
      {urgentes.length > 0 && (
        <section className="urgentes">
          <h2>Lo más urgente</h2>
          <ol>{urgentes.map((h, i) => <li key={i}><strong>{h.codigo} {h.nombre}</strong>{h.responsable && h.responsable !== h.nombre ? ` (${h.responsable})` : ''}. {h.problema} {h.accion}</li>)}</ol>
        </section>
      )}
      <div className="dos-columnas">
        <section>
          <h2>Tareas y partidas por estado</h2>
          {ESTADOS_TAREA.map((e) => <Barra key={e.id} texto={e.texto} valor={a.porEstado[e.id]} max={maxEstado} derecha={String(a.porEstado[e.id])} />)}
        </section>
        <section>
          <h2>Avance por fase</h2>
          <div className="lista-fases">{a.porFase.map((f) => <Barra key={f.fase} texto={f.fase} valor={f.avance} max={100} derecha={pct(f.avance)} />)}</div>
        </section>
      </div>
      <div className="fila-flex" style={{ marginTop: 14 }}>
        <h2>Hallazgos</h2>
        <span className="separador" />
        <select className="entrada" style={{ width: 200 }} value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Filtrar hallazgos">
          <option value="">Todos ({a.hallazgos.length})</option>
          {tipos.map((t) => <option key={t} value={t}>{NOMBRE_HALLAZGO[t]} ({a.hallazgos.filter((h) => h.tipo === t).length})</option>)}
        </select>
      </div>
      {!visibles.length ? <div className="vacio"><p>El plan no tiene observaciones a esta fecha.</p></div> : (
        <div className="tabla-marco" style={{ maxHeight: 420 }}>
          <table className="tabla" aria-label="Hallazgos del plan">
            <thead><tr><th style={{ width: 115 }}>Tipo</th><th style={{ width: 230 }}>Tarea o partida</th><th style={{ width: 130 }}>Responsable</th><th>Problema</th><th>Acción sugerida</th></tr></thead>
            <tbody>
              {visibles.map((h, i) => (
                <tr key={i}>
                  <td><Insignia estado={h.nivel}>{NOMBRE_HALLAZGO[h.tipo]}</Insignia></td>
                  <td className="ajustar">{h.tareaId || h.partidaId ? <button className="enlace-tarjeta" onClick={() => abrir(h)}>{h.codigo} {h.nombre}</button> : h.nombre}</td>
                  <td className="ajustar">{h.responsable}</td>
                  <td className="ajustar">{h.problema}</td>
                  <td className="ajustar">{h.accion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="dos-columnas" style={{ marginTop: 14 }}>
        <section>
          <h2>Hitos</h2>
          {!a.hitos.length ? <p className="pequeno">Marque una tarea como hito o regístrelos en Last Planner.</p> : (
            <table className="tabla" aria-label="Hitos">
              <thead><tr><th>Hito</th><th style={{ width: 90 }}>Compromiso</th><th style={{ width: 90 }}>Prevista</th><th style={{ width: 190 }}>Evaluación</th></tr></thead>
              <tbody>{a.hitos.map((h, i) => <tr key={i}><td className="ajustar">{h.nombre}</td><td>{fc(h.compromiso)}</td><td>{fc(h.prevista)}</td><td className="ajustar"><Insignia estado={COLOR_HITO[h.estado]}>{textoHito(h)}</Insignia></td></tr>)}</tbody>
            </table>
          )}
        </section>
        <section>
          <h2>Carga por responsable</h2>
          {!a.carga.length ? <p className="pequeno">Asigne responsables a las tareas o a los frentes.</p> : (
            <table className="tabla" aria-label="Carga por responsable">
              <thead><tr><th>Responsable</th><th className="num" style={{ width: 80 }}>Abiertas</th><th className="num" style={{ width: 80 }}>Atrasadas</th><th className="num" style={{ width: 110 }}>Tareas a la vez</th></tr></thead>
              <tbody>{a.carga.map((k) => <tr key={k.responsable}><td>{k.responsable}</td><td className="num">{k.abiertas}</td><td className="num">{k.atrasadas}</td><td className="num">{k.simultaneas > MAX_SIMULTANEAS ? <Insignia estado="advertencia">{k.simultaneas}</Insignia> : k.simultaneas}</td></tr>)}</tbody>
            </table>
          )}
          <p className="pequeno">«Tareas a la vez» es el máximo de las próximas cuatro semanas, sin contar partidas. Más de {MAX_SIMULTANEAS} se marca como sobrecarga.</p>
        </section>
      </div>
    </>
  );
}
