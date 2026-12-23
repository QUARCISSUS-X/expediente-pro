// Gestión del proyecto: tablero de tareas y partidas, calendario, cronograma de tareas, revisión del plan y responsables (RACI y comunicaciones).
import { useMemo, useState } from 'react';
import { auditar } from '../../engine/auditoria';
import { hoyIso } from '../../engine/control';
import { agregarPlantilla, fechaRazonable, nuevaTarea, type Tarea } from '../../engine/gestion';
import { generarXlsxTablas } from '../../export/control';
import { tablasGestion } from '../../export/gestion';
import { fechaAnalisis } from '../../export/metodologias';
import { Campo, Insignia, Pestanas } from '../componentes';
import { MIME_XLSX, pct, useControl } from '../control';
import { descargar, type Contexto } from '../estado';
import { Indicador } from '../graficos';
import { GestionCalendario } from './GestionCalendario';
import { GestionCronograma } from './GestionCronograma';
import { DialogoTarea } from './GestionDialogos';
import { GestionResponsables } from './GestionResponsables';
import { GestionRevision } from './GestionRevision';
import { GestionTablero } from './GestionTablero';

type Pest = 'tablero' | 'calendario' | 'cronograma' | 'revision' | 'responsables';

export function ModGestion({ ctx }: { ctx: Contexto }) {
  const { c, mut } = useControl(ctx);
  const r = ctx.resultados;
  const [pest, setPest] = useState<Pest>('tablero');
  const [fecha, setFecha] = useState(() => fechaAnalisis(c, hoyIso()));
  const [edicion, setEdicion] = useState<Tarea | null>(null);
  const a = useMemo(() => auditar(r, c, fecha), [r, c, fecha]);
  const errores = a.hallazgos.filter((h) => h.nivel === 'error').length;
  const proximo = a.hitos.find((h) => h.estado !== 'cumplido' && h.compromiso >= fecha);

  const plantilla = () => {
    // se cuenta antes: React puede aplicar la edición después del aviso
    const n = agregarPlantilla(r, structuredClone(c.gestion));
    if (n) mut((d) => { agregarPlantilla(r, d.gestion); });
    ctx.avisar(n ? `${n} tareas de arranque y cierre agregadas, con fechas según el cronograma` : 'Las tareas de la plantilla ya están en el tablero');
  };
  const excel = async () => {
    try {
      descargar(`${r.proyecto.meta.codigo || 'proyecto'}_Gestion.xlsx`, await generarXlsxTablas(r, `Gestión del proyecto – ${r.proyecto.meta.nombre}`, tablasGestion(r, c, fecha)), MIME_XLSX);
    } catch (e) {
      ctx.avisar(`No se pudo generar el Excel: ${(e as Error).message}`, true);
    }
  };
  const abrirTarea = (id: string) => setEdicion(c.gestion.tareas.find((t) => t.id === id) ?? null);
  const comun = { ctx, fecha, abrirTarea };

  return (
    <div className="modulo">
      <div className="modulo-cabecera">
        <div>
          <h1>Gestión del proyecto</h1>
          <p className="proposito">Las tareas que no son partidas (permisos, compras, contratos, reuniones, cierre) junto con las partidas del cronograma. El avance de las partidas sale de los cortes y su bloqueo de las restricciones: aquí no se registran de nuevo.</p>
        </div>
        <div className="herramientas">
          <button className="boton" onClick={plantilla}>Agregar tareas de arranque y cierre</button>
          <button className="boton" onClick={() => void excel()}>Exportar a Excel</button>
          <button className="boton primario" onClick={() => setEdicion(nuevaTarea(c.gestion.tareas, { inicio: fecha, fin: fecha }))}>Nueva tarea</button>
        </div>
      </div>
      <div className="fila-flex" style={{ gap: 12, alignItems: 'flex-end', marginBottom: 10 }}>
        <Campo etiqueta="Fecha de análisis" ayuda="Por defecto, el último corte de avance">
          <input type="date" value={fecha} onChange={(e) => { if (!e.target.value) setFecha(hoyIso()); else if (fechaRazonable(e.target.value)) setFecha(e.target.value); }} />
        </Campo>
      </div>
      <div className="indicadores">
        <Indicador titulo="Avance" valor={pct(a.avance)} detalle={`${a.items.length} tareas y partidas, según su duración`} />
        <Indicador titulo="Atrasadas" valor={a.atrasadas} detalle="pasó su fecha de fin" estado={a.atrasadas ? 'error' : 'ok'} />
        <Indicador titulo="Bloqueadas" valor={a.porEstado.bloqueada} detalle="no pueden avanzar" estado={a.porEstado.bloqueada ? 'advertencia' : 'ok'} />
        <Indicador titulo="Próximo hito" valor={proximo ? proximo.compromiso.split('-').reverse().join('/') : '—'} detalle={proximo?.nombre ?? 'sin hitos por cumplir'} estado={proximo?.estado === 'incumple' ? 'error' : proximo?.estado === 'ajustado' ? 'advertencia' : 'neutra'} />
      </div>
      <Pestanas
        valor={pest}
        alCambiar={setPest}
        opciones={[
          { id: 'tablero', texto: 'Tablero' },
          { id: 'calendario', texto: 'Calendario' },
          { id: 'cronograma', texto: 'Cronograma de tareas' },
          { id: 'revision', texto: 'Revisión del plan', extra: errores ? <Insignia estado="error">{errores}</Insignia> : undefined },
          { id: 'responsables', texto: 'Responsables' },
        ]}
      />
      {pest === 'tablero' && <GestionTablero {...comun} items={a.items} />}
      {pest === 'calendario' && <GestionCalendario {...comun} />}
      {pest === 'cronograma' && <GestionCronograma {...comun} />}
      {pest === 'revision' && <GestionRevision {...comun} auditoria={a} />}
      {pest === 'responsables' && <GestionResponsables ctx={ctx} />}
      {edicion && <DialogoTarea ctx={ctx} inicial={edicion} alCerrar={() => setEdicion(null)} />}
    </div>
  );
}
