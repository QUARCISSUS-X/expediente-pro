// Estado del proyecto abierto: edición inmutable (immer), deshacer/rehacer y autoguardado en el almacén local.
import type { Draft } from 'immer';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { recalcular } from '../engine/index';
import type { Proyecto, Resultados } from '../engine/types';
import { esSoloLectura } from '../io/migrar';
import { alGuardarEnOtraPestana, avisarGuardado, guardarProyecto, recordarUltimo } from './almacen';
import { deshacer as pasoAtras, editar, type Etiqueta, type Historia, historiaNueva, rehacer as pasoAdelante, sustituir } from './historia';

/** Edita el proyecto abierto. Con `etiqueta` («Metrado de 02.03») el cambio queda en la bitácora. `fn` corre una sola vez y antes de volver. */
export type Actualizar = (fn: (d: Draft<Proyecto>) => void, etiqueta?: Etiqueta) => void;

export function useProyecto(inicial: { id: string; proyecto: Proyecto }) {
  const [h, setH] = useState<Historia>(() => historiaNueva(inicial.id, inicial.proyecto));
  const [guardadoLocal, setGuardadoLocal] = useState<'guardado' | 'pendiente' | 'error'>('guardado');
  const [version, setVersion] = useState(0); // cambia cuando se guarda (para refrescar el panel de proyectos)
  // un proyecto guardado por una versión más nueva del programa se abre solo para leer
  const soloLectura = esSoloLectura(h.actual);
  const [intentoBloqueado, setIntentoBloqueado] = useState(0);

  // La historia vigente vive en una referencia y cada paso se calcula en el momento. Si se calculara dentro de setH, React
  // podría aplazarlo, y quien lee un dato que deja `fn` (cuántas filas creó, qué error hubo) lo leería antes de tiempo.
  const historia = useRef(h);
  const poner = useCallback((n: Historia) => {
    historia.current = n;
    setH(n);
  }, []);

  const actualizar: Actualizar = useCallback((fn, etiqueta) => {
    if (esSoloLectura(historia.current.actual)) return setIntentoBloqueado((x) => x + 1);
    poner(editar(historia.current, fn, etiqueta));
  }, [poner]);

  /** Reemplaza el contenido del proyecto abierto (queda en el historial). */
  const reemplazar = useCallback((p: Proyecto, etiqueta?: string) => {
    poner(sustituir(historia.current, p, etiqueta));
  }, [poner]);

  /** Abre otro proyecto del almacén (historial nuevo). */
  const omitir = useRef(true); // no se vuelve a guardar un proyecto solo por abrirlo
  const abrir = useCallback((id: string, p: Proyecto) => {
    omitir.current = true;
    poner(historiaNueva(id, p));
    recordarUltimo(id);
  }, [poner]);

  const deshacer = useCallback(() => poner(pasoAtras(historia.current)), [poner]);
  const rehacer = useCallback(() => poner(pasoAdelante(historia.current)), [poner]);

  // solo se recalcula lo que cambió (ver recalcular en engine/index.ts)
  const previo = useRef<Resultados | null>(null);
  const resultados: Resultados = useMemo(() => (previo.current = recalcular(h.actual, previo.current)), [h.actual]);

  // autoguardado en el almacén del navegador
  const temporizador = useRef<number | undefined>(undefined);
  const pendiente = useRef<{ id: string; actual: Proyecto; resultados: Resultados } | null>(null);
  const escribir = useCallback(async () => {
    const p = pendiente.current;
    if (!p) return;
    pendiente.current = null;
    window.clearTimeout(temporizador.current);
    try {
      await guardarProyecto(p.id, p.actual, p.resultados);
      avisarGuardado(p.id);
      setGuardadoLocal('guardado');
      setVersion((v) => v + 1);
    } catch {
      setGuardadoLocal('error');
    }
  }, []);
  useEffect(() => {
    if (omitir.current || esSoloLectura(h.actual)) {
      omitir.current = false;
      recordarUltimo(h.id);
      return;
    }
    setGuardadoLocal('pendiente');
    window.clearTimeout(temporizador.current);
    pendiente.current = { id: h.id, actual: h.actual, resultados };
    temporizador.current = window.setTimeout(() => void escribir(), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h.actual, h.id]);
  // al desmontar (o cerrar la pestaña de escritorio) no se pierde el último cambio
  useEffect(() => () => void escribir(), [escribir]);

  // otra pestaña del navegador guardó este mismo proyecto: lo que se ve aquí quedó atrás
  const [editadoFuera, setEditadoFuera] = useState(false);
  useEffect(() => {
    setEditadoFuera(false);
    return alGuardarEnOtraPestana(h.id, () => setEditadoFuera(true));
  }, [h.id]);

  /** Guarda de inmediato el cambio pendiente (sin esperar el autoguardado). */
  const guardarAhora = escribir;

  // atajos Ctrl+Z / Ctrl+Y
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); rehacer(); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [deshacer, rehacer]);

  return {
    id: h.id,
    proyecto: h.actual,
    resultados,
    actualizar,
    reemplazar,
    abrir,
    deshacer,
    rehacer,
    puedeDeshacer: h.pasado.length > 0,
    puedeRehacer: h.futuro.length > 0,
    guardadoLocal,
    guardarAhora,
    version,
    editadoFuera,
    soloLectura,
    intentoBloqueado,
  };
}

export type Dialogo = 'biblioteca' | 'buscar' | 'calculadoraHH' | 'cuadrilla' | 'nuevo' | 'atajos' | 'copias' | 'global' | null;

export type Contexto = ReturnType<typeof useProyecto> & {
  ir: (modulo: ModuloId, partidaId?: string) => void;
  avisar: (texto: string, error?: boolean) => void;
  partidaSel: string | null;
  setPartidaSel: (id: string | null) => void;
  dialogo: Dialogo;
  abrirDialogo: (d: Dialogo) => void;
  consultaInsumo: string;
  setConsultaInsumo: (q: string) => void;
  exportar: (tipo: import('./acciones').TipoExport, secciones?: import('../engine/types').DocKey[]) => void;
  ocupado: string | null;
  abrirArchivo: () => void;
  guardarArchivo: () => void;
  abrirProyectoId: (id: string) => Promise<void>;
  nuevoProyecto: (tipo: 'blanco' | 'ejemplo' | 'demostracion' | 'importar') => void;
  /** Abre la ficha de una partida (metrado, análisis, actividad, avance, cambios, restricciones, calidad y materiales). */
  abrirFicha: (partidaId: string) => void;
  /** Llamar después de eliminar el proyecto abierto: abre otro o crea uno en blanco. */
  trasEliminar: (id: string) => Promise<void>;
};

export type ModuloId =
  | 'proyectos'
  | 'resumen'
  | 'pendientes'
  | 'proyecto'
  | 'tdr'
  | 'banco'
  | 'presupuesto'
  | 'versiones'
  | 'insumos'
  | 'gg'
  | 'programa'
  | 'cronogramas'
  | 'polinomica'
  | 'documentos'
  | 'validacion'
  | 'exportar'
  | 'control'
  | 'costos'
  | 'gestion'
  | 'lps'
  | 'ejecucion'
  | 'sigma'
  | 'riesgo'
  | 'ccpm'
  | 'logistica'
  | 'calidad'
  | 'valor'
  | 'informes'
  | 'portafolio';

export function descargar(nombre: string, datos: Uint8Array | string, tipo: string) {
  const blob = new Blob([typeof datos === 'string' ? datos : (datos as BlobPart)], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function elegirArchivos(aceptar: string): Promise<File[]> {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = aceptar;
    i.multiple = true;
    i.onchange = () => resolve(i.files ? [...i.files] : []);
    i.click();
  });
}

export function elegirArchivo(aceptar: string): Promise<File | null> {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = aceptar;
    i.onchange = () => resolve(i.files?.[0] ?? null);
    i.click();
  });
}

/** Lee una imagen (png, jpg o svg), la reduce si es muy grande y la devuelve como logo (PNG o JPG en base64). */
export async function leerLogo(f: File, maxAncho = 900): Promise<{ dataUrl: string; ancho: number; alto: number }> {
  const url = await new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(f);
  });
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('La imagen no se pudo leer.'));
    i.src = url;
  });
  const w0 = img.naturalWidth || 300;
  const h0 = img.naturalHeight || 120;
  const esSvg = /svg/i.test(f.type) || /\.svg$/i.test(f.name);
  const k = Math.min(1, maxAncho / w0);
  if (!esSvg && k === 1 && /^data:image\/(png|jpe?g)/i.test(url) && f.size < 400_000) return { dataUrl: url, ancho: w0, alto: h0 };
  const w = Math.round(esSvg ? Math.min(maxAncho, w0 * 2) : w0 * k);
  const h = Math.round((h0 / w0) * w);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, w, h);
  const foto = /jpe?g/i.test(f.type);
  return { dataUrl: c.toDataURL(foto ? 'image/jpeg' : 'image/png', 0.88), ancho: w, alto: h };
}
