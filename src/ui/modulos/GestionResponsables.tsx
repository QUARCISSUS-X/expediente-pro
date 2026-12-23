// Gestión del proyecto › Responsables: equipo, matriz RACI por fase (con su regla de un solo aprobador) y plan de comunicaciones.
import { asignarRol, type Comunicacion, eliminarPersona, errorRaci, fasesRaci, type PersonaEquipo, type RolRaci, ROLES_RACI } from '../../engine/gestion';
import { uid } from '../../engine/util';
import { Insignia, TablaEditable } from '../componentes';
import { useControl } from '../control';
import type { Contexto } from '../estado';

export function GestionResponsables({ ctx }: { ctx: Contexto }) {
  const { c, mut } = useControl(ctx);
  const g = c.gestion;
  const fases = fasesRaci(ctx.resultados, g);
  const setPersona = (id: string, d: Partial<PersonaEquipo>) => mut((x) => { x.gestion.equipo = x.gestion.equipo.map((p) => (p.id === id ? { ...p, ...d } : p)); });
  const setCom = (id: string, d: Partial<Comunicacion>) => mut((x) => { x.gestion.comunicaciones = x.gestion.comunicaciones.map((k) => (k.id === id ? { ...k, ...d } : k)); });
  const quitar = (p: PersonaEquipo) => { if (window.confirm(`¿Quitar a ${p.nombre || 'esta persona'} del equipo y de la matriz?`)) mut((x) => eliminarPersona(x.gestion, p.id)); };
  const columnaCom = (clave: keyof Comunicacion, titulo: string, ancho?: number) => ({ clave, titulo, ancho, tipo: 'texto' as const, valor: (k: Comunicacion) => k[clave], cambiar: (k: Comunicacion, v: unknown) => setCom(k.id, { [clave]: String(v ?? '') }) });
  return (
    <>
      <h2>Equipo</h2>
      <TablaEditable<PersonaEquipo>
        etiqueta="Equipo del proyecto"
        filas={g.equipo}
        clave={(p) => p.id}
        vacio="Agregue a las personas o áreas que participan."
        alEliminar={quitar}
        columnas={[
          { clave: 'n', titulo: 'Nombre o área', tipo: 'texto', valor: (p) => p.nombre, cambiar: (p, v) => setPersona(p.id, { nombre: String(v ?? '') }) },
          { clave: 'c', titulo: 'Cargo', tipo: 'texto', valor: (p) => p.cargo, cambiar: (p, v) => setPersona(p.id, { cargo: String(v ?? '') }) },
        ]}
      />
      <button className="boton" style={{ marginTop: 6 }} onClick={() => mut((x) => { x.gestion.equipo.push({ id: uid('per'), nombre: '', cargo: '' }); })}>Agregar persona</button>
      <h2>Matriz de responsabilidades (RACI)</h2>
      <p className="pequeno">R ejecuta · A aprueba y responde por el resultado · C se le consulta · I se le informa. Cada fase lleva un solo A y al menos un R.</p>
      {!g.equipo.length || !fases.length ? <div className="vacio"><p>{g.equipo.length ? 'Las fases salen de los títulos del presupuesto y de las tareas: todavía no hay ninguna.' : 'Agregue primero al equipo.'}</p></div> : (
        <div className="tabla-marco">
          <table className="tabla" aria-label="Matriz RACI">
            <thead><tr><th style={{ minWidth: 220 }}>Fase</th>{g.equipo.map((p) => <th key={p.id} style={{ minWidth: 96 }}>{p.nombre || 'Sin nombre'}{p.cargo && <div className="pequeno">{p.cargo}</div>}</th>)}<th style={{ width: 200 }} /></tr></thead>
            <tbody>
              {fases.map((f) => {
                const error = errorRaci(g, f.clave);
                return (
                  <tr key={f.clave}>
                    <td className="ajustar">{f.nombre}</td>
                    {g.equipo.map((p) => (
                      <td key={p.id}>
                        <select className="entrada" value={g.raci[f.clave]?.[p.id] ?? ''} onChange={(e) => mut((x) => asignarRol(x.gestion, f.clave, p.id, e.target.value as RolRaci))} aria-label={`Rol de ${p.nombre || 'sin nombre'} en ${f.nombre}`}>
                          {ROLES_RACI.map((x) => <option key={x.id} value={x.id}>{x.texto}</option>)}
                        </select>
                      </td>
                    ))}
                    <td><Insignia estado={error ? 'advertencia' : 'ok'}>{error || 'Completa'}</Insignia></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <h2>Plan de comunicaciones</h2>
      <TablaEditable<Comunicacion>
        etiqueta="Plan de comunicaciones"
        filas={g.comunicaciones}
        clave={(k) => k.id}
        vacio="Registre qué se informa, a quién, por qué medio y cada cuánto."
        alEliminar={(k) => mut((x) => { x.gestion.comunicaciones = x.gestion.comunicaciones.filter((y) => y.id !== k.id); })}
        columnas={[columnaCom('informacion', 'Qué se informa'), columnaCom('audiencia', 'A quién', 200), columnaCom('medio', 'Medio', 150), columnaCom('frecuencia', 'Frecuencia', 120), columnaCom('responsable', 'Responsable', 170)]}
      />
      <button className="boton" style={{ marginTop: 6 }} onClick={() => mut((x) => { x.gestion.comunicaciones.push({ id: uid('com'), informacion: '', audiencia: '', medio: '', frecuencia: '', responsable: '' }); })}>Agregar comunicación</button>
    </>
  );
}
