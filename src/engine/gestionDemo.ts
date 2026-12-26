// Datos de demostración de la gestión del proyecto: equipo, tareas con un atraso y un bloqueo, reuniones, matriz RACI y comunicaciones.
import { agregarPlantilla, asignarRol, conAvance, conEstado, fasesRaci, type Gestion, gestionVacia, nuevaTarea, type RolRaci, type Tarea } from './gestion';
import type { Resultados } from './types';
import { diaSemana, sumarDias, uid } from './util';

const EQUIPO: [string, string][] = [
  ['Ana Torres', 'Jefa de proyecto'],
  ['Luis Rojas', 'Residente de obra'],
  ['María Quispe', 'Logística'],
  ['Jorge Salas', 'Seguridad y calidad'],
  ['Supervisión', 'Cliente'],
];
const RESPONSABLE: Record<string, number> = { 'Permisos y contrato': 0, Preparación: 1, Compras: 2, 'Calidad y seguridad': 3, Ejecución: 1, Cierre: 0 };

export function demostracionGestion(r: Resultados, hoy: string): Gestion {
  const g = gestionVacia();
  g.equipo = EQUIPO.map(([nombre, cargo]) => ({ id: uid('per'), nombre, cargo }));
  agregarPlantilla(r, g);
  const asignada = (t: Tarea): Tarea => ({ ...t, responsable: EQUIPO[RESPONSABLE[t.fase] ?? 0][0] });
  g.tareas = g.tareas.map((t) => (t.fin < hoy ? conEstado(asignada(t), 'completada') : asignada(t)));
  const poner = (datos: Partial<Tarea>, ajustar: (t: Tarea) => Tarea = (t) => t) => {
    const t = ajustar(nuevaTarea(g.tareas, datos));
    g.tareas.push(t);
    return t.id;
  };
  const cotizar = poner({ nombre: 'Cotizar la segunda compra de materiales', fase: 'Compras', responsable: 'María Quispe', prioridad: 'alta', inicio: sumarDias(hoy, -12), fin: sumarDias(hoy, -3) }, (t) => conAvance(t, 70));
  poner({ nombre: 'Orden de compra de la segunda etapa', fase: 'Compras', responsable: 'María Quispe', prioridad: 'alta', inicio: sumarDias(hoy, 1), fin: sumarDias(hoy, 6), predecesoras: [cotizar] });
  poner({ nombre: 'Renovar los seguros del personal', fase: 'Permisos y contrato', responsable: 'Ana Torres', inicio: sumarDias(hoy, -5), fin: sumarDias(hoy, 3) }, (t) => conAvance(t, 40));
  poner({ nombre: 'Aprobación del expediente del adicional', fase: 'Permisos y contrato', responsable: 'Ana Torres', prioridad: 'alta', inicio: sumarDias(hoy, -8), fin: sumarDias(hoy, 10), nota: 'Espera la respuesta de la supervisión.' }, (t) => conEstado(conAvance(t, 30), 'bloqueada'));
  poner({ nombre: 'Charla de seguridad para la cuadrilla nueva', fase: 'Calidad y seguridad', inicio: sumarDias(hoy, 4), fin: sumarDias(hoy, 5) });
  const lunes = sumarDias(hoy, -((diaSemana(hoy) + 6) % 7));
  g.eventos = [
    { id: uid('eve'), titulo: 'Reunión semanal de obra', fecha: sumarDias(lunes, -28), hora: '08:00', repetir: 'semanal', hasta: '', responsable: 'Luis Rojas' },
    { id: uid('eve'), titulo: 'Reunión con el cliente', fecha: sumarDias(lunes, -11), hora: '16:00', repetir: 'quincenal', hasta: '', responsable: 'Ana Torres' },
  ];
  const roles: RolRaci[] = ['A', 'R', 'C', 'C', 'I'];
  for (const f of fasesRaci(r, g)) g.equipo.forEach((p, i) => asignarRol(g, f.clave, p.id, roles[i]));
  g.comunicaciones = [
    { id: uid('com'), informacion: 'Informe semanal de obra', audiencia: 'Supervisión', medio: 'Correo', frecuencia: 'Semanal', responsable: 'Luis Rojas' },
    { id: uid('com'), informacion: 'Avance, costo y plazo', audiencia: 'Gerencia', medio: 'Reunión', frecuencia: 'Mensual', responsable: 'Ana Torres' },
    { id: uid('com'), informacion: 'Plan semanal y restricciones', audiencia: 'Capataces y subcontratistas', medio: 'Reunión en obra', frecuencia: 'Semanal', responsable: 'Luis Rojas' },
  ];
  return g;
}
