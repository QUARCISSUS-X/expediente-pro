// Gestión del proyecto › Cronograma de tareas: Gantt por fase con avance, predecesoras, fecha de análisis y fin proyectado.
import { useMemo } from 'react';
import { proyectarTareas } from '../../engine/auditoria';
import { atrasada, type Tarea } from '../../engine/gestion';
import { difDias, mesAnio, sumarDias } from '../../engine/util';
import { fc, useControl } from '../control';
import type { Contexto } from '../estado';

const ETIQUETA = 330;
const FILA = 24;
const CAB = 34;
const recortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

type FilaGantt = { fase: string } | { tarea: Tarea };

export function GestionCronograma({ ctx, fecha, abrirTarea }: { ctx: Contexto; fecha: string; abrirTarea: (id: string) => void }) {
  const { c } = useControl(ctx);
  const r = ctx.resultados;
  const proy = useMemo(() => proyectarTareas(r, c.gestion.tareas, fecha), [r, c.gestion.tareas, fecha]);
  const tareas = c.gestion.tareas.filter((t) => proy.has(t.id));
  const sinFecha = c.gestion.tareas.length - tareas.length;
  if (!tareas.length) return <div className="vacio"><p>No hay tareas con fechas. Agregue una con «Nueva tarea» o cargue las de arranque y cierre.</p></div>;

  const inicio = sumarDias([fecha, ...tareas.map((t) => t.inicio)].sort()[0], -3);
  const fin = sumarDias([fecha, ...tareas.map((t) => t.fin), ...[...proy.values()].map((p) => p.fin)].sort().pop()!, 4);
  const total = difDias(inicio, fin) + 1;
  const px = Math.max(3, Math.min(16, 900 / total));
  const x = (iso: string) => ETIQUETA + difDias(inicio, iso) * px;
  const filas: FilaGantt[] = [...new Set(tareas.map((t) => t.fase))].flatMap((fase) => [{ fase: fase || 'Sin fase' }, ...tareas.filter((t) => t.fase === fase).sort((a, b) => a.inicio.localeCompare(b.inicio)).map((tarea) => ({ tarea }))]);
  const filaDe = new Map(filas.flatMap((f, i) => ('tarea' in f ? [[f.tarea.id, i] as const] : [])));
  const W = ETIQUETA + total * px + 20;
  const H = CAB + filas.length * FILA + 8;
  const meses: string[] = [];
  for (let d = inicio; d <= fin; d = sumarDias(d, 1)) if (d === inicio || d.endsWith('-01')) meses.push(d);
  const movidas = tareas.filter((t) => t.estado !== 'completada' && (proy.get(t.id)?.fin ?? '') > t.fin).length;

  return (
    <>
      <div className="leyenda" style={{ marginBottom: 6 }}>
        <span><i style={{ background: 'var(--patina)' }} />Avance</span>
        <span><i style={{ background: 'var(--azul-barra)', opacity: 0.45 }} />Por hacer</span>
        <span><i style={{ background: 'var(--sello)', opacity: 0.6 }} />Atrasada</span>
        <span><i style={{ borderTop: '2px dashed var(--ocre)', height: 0 }} />Fin proyectado</span>
        <span>◆ Hito</span>
      </div>
      {movidas > 0 && <p className="pequeno">{movidas} {movidas === 1 ? 'tarea terminaría' : 'tareas terminarían'} después de lo previsto según el avance y las predecesoras.</p>}
      <div className="gantt-marco">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Cronograma de tareas de gestión" style={{ display: 'block', fontFamily: 'var(--fuente)' }}>
          {meses.map((m, i) => (
            <g key={m}>
              <line x1={x(m)} x2={x(m)} y1={0} y2={H} stroke="var(--linea)" />
              {(meses[i + 1] ? x(meses[i + 1]) : W) - x(m) > 50 && <text x={x(m) + 5} y={18} fontSize="11.5" fontWeight="600" fill="var(--texto-2)">{mesAnio(m)}</text>}
            </g>
          ))}
          {filas.map((f, i) => {
            const y = CAB + i * FILA;
            if ('fase' in f) return <g key={`f-${f.fase}`}><rect x={0} y={y} width={W} height={FILA} fill="var(--fila-titulo)" /><text x={8} y={y + 16} fontSize="12" fontWeight="600" fill="var(--texto)">{f.fase}</text></g>;
            const t = f.tarea;
            const p = proy.get(t.id)!;
            const tarde = atrasada(t, fecha);
            const ancho = Math.max(3, (difDias(t.inicio, t.fin) + 1) * px);
            const corrida = t.estado !== 'completada' && p.fin > t.fin;
            return (
              <g key={t.id} onClick={() => abrirTarea(t.id)} style={{ cursor: 'pointer' }}>
                <title>{`${t.codigo} ${t.nombre}\n${fc(t.inicio)} a ${fc(t.fin)} · ${t.avance} %${corrida ? `\nFin proyectado ${fc(p.fin)}` : ''}\n${t.responsable || 'Sin responsable'}`}</title>
                <rect x={0} y={y} width={W} height={FILA} fill="transparent" />
                <text x={8} y={y + 16} fontSize="11.5" fill="var(--texto-2)">{t.codigo}</text>
                <text x={42} y={y + 16} fontSize="11.5" fill="var(--texto)">{recortar(t.nombre, 46)}</text>
                {corrida && <line x1={x(t.fin) + px} x2={x(p.fin) + px} y1={y + 12} y2={y + 12} stroke="var(--ocre)" strokeWidth={2} strokeDasharray="4 3" />}
                {t.hito
                  ? <path d={`M${x(t.inicio) + px / 2} ${y + 5} l7 7 l-7 7 l-7 -7 z`} fill={tarde ? 'var(--sello)' : t.estado === 'completada' ? 'var(--patina)' : 'var(--azul-barra)'} />
                  : <>
                      <rect x={x(t.inicio)} y={y + 6} width={ancho} height={12} rx={2} fill={tarde ? 'var(--sello)' : 'var(--azul-barra)'} opacity={0.45} />
                      <rect x={x(t.inicio)} y={y + 6} width={(ancho * t.avance) / 100} height={12} rx={2} fill="var(--patina)" />
                    </>}
              </g>
            );
          })}
          {tareas.flatMap((t) => t.predecesoras.filter((id) => filaDe.has(id)).map((id) => {
            const p = tareas.find((k) => k.id === id)!;
            const x1 = p.hito ? x(p.fin) + px / 2 + 7 : x(p.fin) + px;
            const y1 = CAB + filaDe.get(id)! * FILA + 12;
            const x2 = t.hito ? x(t.inicio) + px / 2 - 7 : x(t.inicio);
            const y2 = CAB + filaDe.get(t.id)! * FILA + 12;
            const mal = t.estado !== 'completada' && (p.hito || t.hito ? t.inicio < p.fin : t.inicio <= p.fin);
            return <path key={`${id}-${t.id}`} d={`M${x1} ${y1} H${x1 + 4} V${y2} H${x2}`} fill="none" stroke={mal ? 'var(--sello)' : 'var(--texto-3)'} strokeWidth={mal ? 1.6 : 0.8} pointerEvents="none" />;
          }))}
          <line x1={x(fecha) + px} x2={x(fecha) + px} y1={0} y2={H} stroke="var(--sello)" strokeWidth={1.5} />
          <text x={x(fecha) + px + 4} y={30} fontSize="10.5" fill="var(--sello)">{fc(fecha)}</text>
        </svg>
      </div>
      {sinFecha > 0 && <p className="pequeno">{sinFecha} {sinFecha === 1 ? 'tarea no aparece' : 'tareas no aparecen'} porque sus fechas están incompletas o invertidas.</p>}
    </>
  );
}
