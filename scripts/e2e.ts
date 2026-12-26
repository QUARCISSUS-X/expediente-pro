// Pruebas de extremo a extremo con Playwright sobre dist/index.html (las corre `npm run verificar`).
// Usa el Chromium de Playwright si está instalado; si no, Edge o Chrome del equipo. Sale con código 1 si algo falla.
//   npm run build && npm run e2e            (todas)
//   npm run e2e -- kanban                   (solo las que tienen ese texto en el nombre)
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { proyectoEjemplo } from '../src/data/proyectos';
import type { Proyecto } from '../src/engine/types';

const raiz = resolve(import.meta.dirname, '..');
const html = join(raiz, 'dist', 'index.html');
if (!existsSync(html)) {
  console.error('Falta dist/index.html: ejecute npm run build');
  process.exit(2);
}
const tmp = join(raiz, 'capturas', 'e2e');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

async function abrirNavegador(): Promise<Browser> {
  for (const canal of [undefined, 'msedge', 'chrome'] as const) {
    try {
      return await chromium.launch(canal ? { channel: canal } : {});
    } catch {
      /* se prueba el siguiente */
    }
  }
  throw new Error('No hay navegador para Playwright: ejecute `npx playwright install chromium` o instale Edge o Chrome.');
}

/** Proyecto con `n` partidas (copias del ejemplo con códigos nuevos), para probar tablas largas. */
function proyectoGrande(n: number): Proyecto {
  const p = proyectoEjemplo();
  const hojas = p.partidas.filter((x) => !x.titulo);
  const partidas: Proyecto['partidas'] = [{ id: 't-g', codigo: '01', descripcion: 'PARTIDAS DE PRUEBA', unidad: '', titulo: true }];
  const apus: Proyecto['apus'] = {};
  const metrados: Proyecto['metrados'] = [];
  for (let i = 0; i < n; i++) {
    const h = hojas[i % hojas.length];
    const id = `g-${i}`;
    partidas.push({ ...h, id, codigo: `01.${String(i + 1).padStart(4, '0')}` });
    apus[id] = p.apus[h.id];
    metrados.push({ id: `mg-${i}`, partidaId: id, descripcion: 'Prueba', cantidad: 1 + (i % 7) });
  }
  return { ...p, partidas, apus, metrados, programa: {}, meta: { ...p.meta, nombre: `Proyecto de prueba con ${n} partidas`, codigo: 'E2E-GRANDE' } };
}

const pruebas: [string, (pg: Page) => Promise<void>][] = [];
const prueba = (nombre: string, f: (pg: Page) => Promise<void>) => pruebas.push([nombre, f]);
const exigir = (c: unknown, msj: string) => { if (!c) throw new Error(msj); };

const ir = async (pg: Page, texto: string) => {
  await pg.locator('nav.nav').getByText(texto, { exact: true }).first().click();
  await pg.waitForTimeout(400);
};
const importar = async (pg: Page, ruta: string) => {
  await ir(pg, 'Panel de proyectos');
  const [selector] = await Promise.all([pg.waitForEvent('filechooser'), pg.getByRole('button', { name: 'Importar expediente' }).click()]);
  await selector.setFiles(ruta);
};

prueba('abre el ejemplo y muestra el presupuesto', async (pg) => {
  await ir(pg, 'Presupuesto, APU y metrados');
  exigir((await pg.locator('table[aria-label="Presupuesto"] tbody tr[data-v]').count()) > 10, 'el presupuesto no tiene filas');
});

prueba('banco: importar una lista con revisión de fusión y actualizar los precios del proyecto', async (pg) => {
  const ruta = join(tmp, 'lista-precios.csv');
  writeFileSync(ruta, ['Código;Descripción;Und;Precio;Fecha', 'MA01;Cemento portland tipo I (42.5 kg);bls;31.40;2026-11-05', 'MA02;Arena gruesa;m3;61.00;2026-11-05', ''].join('\n'));
  await ir(pg, 'Banco de datos');
  await pg.getByRole('tab', { name: /^Insumos \(\d+\)/ }).waitFor();
  await pg.getByRole('button', { name: 'Importar…' }).click();
  const [selector] = await Promise.all([pg.waitForEvent('filechooser'), pg.getByRole('button', { name: 'Elegir archivos' }).click()]);
  await selector.setFiles(ruta);
  await pg.getByText('2 nuevos').waitFor({ timeout: 8000 });
  await pg.getByRole('button', { name: 'Escribir en el banco' }).click();
  await pg.getByText(/Banco actualizado: 2 registro/).waitFor({ timeout: 8000 });
  await ir(pg, 'Relación de insumos');
  await pg.getByRole('button', { name: 'Actualizar precios desde el banco' }).click();
  await pg.locator('.modal input[type="date"]').fill('2026-12-31');
  await pg.locator('.modal select').selectOption('');
  await pg.getByRole('button', { name: 'Aplicar 2 precio(s)' }).click({ timeout: 8000 });
  await pg.getByText(/Se actualizaron 2 precio/).waitFor({ timeout: 5000 });
});

prueba('versiones: guardar la oferta, cambiar un metrado con fórmula y comparar', async (pg) => {
  await ir(pg, 'Versiones del presupuesto');
  await pg.getByPlaceholder('Por ejemplo: Oferta técnica-económica').fill('Oferta de prueba');
  await pg.getByRole('button', { name: 'Guardar el presupuesto actual como versión' }).click();
  await pg.getByText('Versión guardada: Oferta de prueba').waitFor({ timeout: 5000 });
  await ir(pg, 'Presupuesto, APU y metrados');
  await pg.locator('table[aria-label="Presupuesto"] tbody tr[data-v]:not(.titulo):not(.titulo-2)').nth(2).click();
  await pg.getByRole('tab', { name: 'Metrados' }).click();
  const largo = pg.locator('table[aria-label="Metrados"] input[aria-label="Largo"]').first();
  await largo.click();
  await pg.waitForTimeout(150);
  await largo.press('Control+a');
  await largo.pressSequentially('2*(3.5+4.2)');
  await largo.press('Tab');
  await pg.waitForTimeout(300);
  exigir((await largo.getAttribute('class'))?.includes('con-formula'), 'la casilla no quedó con fórmula');
  exigir((await largo.inputValue()) === '15.40', `valor inesperado: ${await largo.inputValue()}`);
  await ir(pg, 'Versiones del presupuesto');
  await pg.getByRole('tab', { name: /^Partidas \(\d+\)/ }).click();
  const filas = await pg.locator('table[aria-label="Comparación por partida"] tbody tr[data-v]').count();
  exigir(filas >= 1, 'la comparación no muestra la partida cambiada');
});

prueba('búsqueda global (Ctrl+K) abre la ficha de una partida y el centro de pendientes', async (pg) => {
  await ir(pg, 'Presupuesto, APU y metrados');
  await pg.keyboard.press('Control+k');
  const caja = pg.getByLabel('Buscar en todo el programa');
  await caja.waitFor({ timeout: 3000 });
  await caja.fill('01.02');
  await caja.press('Enter');
  await pg.getByRole('dialog', { name: /Ficha de partida 01\.02/ }).waitFor({ timeout: 3000 });
  await pg.locator('.modal-pie').getByRole('button', { name: 'Cerrar', exact: true }).click();
  await pg.keyboard.press('Control+k');
  await pg.getByLabel('Buscar en todo el programa').fill('pendientes');
  await pg.getByLabel('Buscar en todo el programa').press('Enter');
  await pg.getByRole('heading', { name: 'Centro de pendientes' }).waitFor({ timeout: 3000 });
});

prueba('gestión del proyecto: crear una tarea, moverla de estado y verla en el calendario', async (pg) => {
  await ir(pg, 'Gestión del proyecto');
  await pg.getByRole('button', { name: 'Nueva tarea' }).click();
  const dlg = pg.getByRole('dialog', { name: /Nueva tarea/ });
  await dlg.getByLabel('Tarea', { exact: true }).fill('Trámite de prueba');
  await dlg.getByRole('button', { name: 'Guardar' }).click();
  const tarjeta = pg.locator('.tarjeta-gestion', { hasText: 'Trámite de prueba' });
  await tarjeta.waitFor({ timeout: 3000 });
  await tarjeta.locator('select').selectOption('completada');
  await pg.locator('.kanban-col[data-estado="completada"] .tarjeta-gestion', { hasText: 'Trámite de prueba' }).waitFor({ timeout: 3000 });
  await pg.getByRole('tab', { name: 'Calendario' }).click();
  await pg.locator('.cal-entrada', { hasText: 'Trámite de prueba' }).waitFor({ timeout: 3000 });
  const [ics] = await Promise.all([pg.waitForEvent('download', { timeout: 10_000 }), pg.getByRole('button', { name: 'Exportar calendario (.ics)' }).click()]);
  exigir(ics.suggestedFilename().endsWith('.ics'), ics.suggestedFilename());
});

prueba('kanban: el aviso cuenta las tarjetas creadas y el cambio queda en la bitácora', async (pg) => {
  await ir(pg, 'Kanban de materiales');
  const generar = pg.getByRole('button', { name: 'Generar tarjetas' }).first();
  // justo después de otra edición es cuando el aviso podía salir con el conteo en cero
  for (let i = 0; i < 3; i++) {
    await generar.click();
    const aviso = await pg.locator('.toast').last().innerText();
    exigir(/^[1-9]\d* tarjetas agregadas/.test(aviso), `vuelta ${i + 1}: «${aviso}»`);
    await pg.keyboard.press('Control+z');
    await pg.waitForTimeout(200);
  }
  await generar.click();
  await pg.locator('.barra').getByRole('button', { name: 'Versiones', exact: true }).click();
  await pg.locator('table[aria-label="Bitácora de cambios"] tr', { hasText: 'Kanban de materiales: registro nuevo' }).first().waitFor({ timeout: 3000 });
  await pg.keyboard.press('Escape');
});

prueba('costos: un gasto con su orden descuenta del rubro y llena el costo real del corte', async (pg) => {
  await ir(pg, 'Control y valor ganado');
  const congelar = pg.getByRole('button', { name: /congelar/i }).first();
  if (await congelar.count()) await congelar.click();
  await pg.getByRole('tab', { name: /avance/i }).first().click();
  await pg.getByRole('button', { name: 'Nuevo corte' }).click();
  const fecha = await pg.getByRole('textbox', { name: 'Fecha de corte' }).inputValue();
  await ir(pg, 'Costos de obra');
  const escribir = async (campo: string, valor: string) => {
    const x = pg.locator('.tabla tbody tr').first().getByLabel(campo, { exact: true });
    await x.fill(valor);
    await x.press('Tab');
  };
  await pg.getByRole('tab', { name: 'Órdenes' }).click();
  await pg.getByRole('button', { name: 'Nueva orden' }).click();
  await escribir('Número', 'OC-E2E');
  await escribir('Partida o título', '01.01');
  await escribir('Monto', '1000');
  await pg.getByRole('tab', { name: 'Gastos' }).click();
  await pg.getByRole('button', { name: 'Nuevo gasto' }).click();
  await escribir('Fecha', fecha);
  await pg.locator('.tabla tbody tr').first().getByLabel('Orden', { exact: true }).selectOption({ label: 'OC-E2E' });
  await escribir('Monto', '400');
  await pg.getByRole('tab', { name: /Resumen por rubro/ }).click();
  const fila = await pg.locator('table[aria-label="Costos por rubro"] tr', { hasText: 'Materiales' }).innerText();
  exigir(/1,000\.00/.test(fila) && /400\.00/.test(fila), fila);
  await ir(pg, 'Control y valor ganado');
  await pg.getByRole('tab', { name: /avance/i }).first().click();
  exigir((await pg.getByLabel(/Costo real del periodo/).getAttribute('placeholder')) === '400.00', 'el corte no tomó el gasto');
});

prueba('tema oscuro: los textos de la barra de herramientas se leen (contraste 4.5 o más)', async (pg) => {
  await ir(pg, 'Presupuesto, APU y metrados');
  for (const tema of ['oscuro', 'claro']) {
    await pg.evaluate((t) => document.documentElement.setAttribute('data-tema', t), tema);
    await pg.waitForTimeout(300);
    // como texto: el compilador de las pruebas agrega ayudas que la página no conoce
    const peor = await pg.evaluate<number>(`(() => {
      const rgb = (c) => (c.match(/[\\d.]+/g) || []).map(Number);
      const canal = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      const lum = (c) => 0.2126 * canal(c[0]) + 0.7152 * canal(c[1]) + 0.0722 * canal(c[2]);
      const fondo = (e) => {
        for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] === 1) return c; }
        return [255, 255, 255];
      };
      return Math.min(...[...document.querySelectorAll('.cinta-boton:not(:disabled)')].map((b) => {
        const [x, y] = [lum(rgb(getComputedStyle(b).color)), lum(fondo(b))].sort((m, n) => n - m);
        return (x + 0.05) / (y + 0.05);
      }));
    })()`);
    exigir(peor >= 4.5 && isFinite(peor), `tema ${tema}: contraste ${peor.toFixed(2)}`);
  }
  await pg.evaluate(() => document.documentElement.removeAttribute('data-tema'));
});

prueba('exportar el ZIP no congela la pantalla', async (pg) => {
  await ir(pg, 'Exportar');
  // latido cada 50 ms: mide el mayor tiempo que la página quedó sin responder
  await pg.evaluate(() => {
    const w = window as unknown as { __bloqueo: number };
    w.__bloqueo = 0;
    let t = performance.now();
    window.setInterval(() => { const n = performance.now(); w.__bloqueo = Math.max(w.__bloqueo, n - t - 50); t = n; }, 50);
  });
  const [descarga] = await Promise.all([pg.waitForEvent('download', { timeout: 180_000 }), pg.getByRole('button', { name: 'Descargar todo (ZIP)' }).click()]);
  const ruta = join(tmp, descarga.suggestedFilename());
  await descarga.saveAs(ruta);
  const bloqueo = await pg.evaluate(() => (window as unknown as { __bloqueo: number }).__bloqueo);
  console.log(`    ZIP ${descarga.suggestedFilename()} · mayor bloqueo de la pantalla: ${Math.round(bloqueo)} ms`);
  exigir(/_Entregables\.zip$/.test(descarga.suggestedFilename()), 'no se descargó el ZIP');
  exigir(bloqueo < 1500, `la pantalla quedó bloqueada ${Math.round(bloqueo)} ms`);
});

prueba('eliminar manda a la papelera y se puede restaurar', async (pg) => {
  await ir(pg, 'Panel de proyectos');
  await pg.getByRole('button', { name: 'Desde el ejemplo' }).click();
  await pg.waitForTimeout(800);
  await ir(pg, 'Panel de proyectos');
  const filas = pg.locator('table[aria-label="Proyectos"] tbody tr');
  const antes = await filas.count();
  await pg.locator('table[aria-label="Proyectos"] tbody tr:not(.seleccionada) button[title="Eliminar"]').first().click();
  await pg.getByRole('button', { name: 'Enviar a la papelera' }).click();
  await pg.waitForTimeout(500);
  exigir((await filas.count()) === antes - 1, 'el proyecto sigue en la lista');
  await pg.getByRole('tab', { name: /Papelera/ }).click();
  await pg.getByRole('button', { name: 'Restaurar', exact: true }).first().click();
  await pg.waitForTimeout(500);
  await pg.getByRole('tab', { name: 'Activos' }).click();
  exigir((await filas.count()) === antes, 'el proyecto no volvió de la papelera');
});

prueba('un archivo truncado da un mensaje claro', async (pg) => {
  const ruta = join(tmp, 'truncado.expediente.json');
  writeFileSync(ruta, JSON.stringify(proyectoEjemplo()).slice(0, 5000));
  await importar(pg, ruta);
  await pg.locator('.toast.error').waitFor({ timeout: 5000 });
  const t = await pg.locator('.toast.error').innerText();
  exigir(/incompleto/.test(t), `mensaje inesperado: ${t}`);
});

prueba('un proyecto de un esquema más nuevo se abre solo para leer', async (pg) => {
  const ruta = join(tmp, 'futuro.expediente.json');
  writeFileSync(ruta, JSON.stringify({ ...proyectoEjemplo(), esquema: 99 }));
  await importar(pg, ruta);
  await pg.getByText(/Solo lectura: este proyecto lo guardó una versión más nueva/).waitFor({ timeout: 8000 });
});

prueba('un presupuesto de 2 000 partidas dibuja solo las filas visibles', async (pg) => {
  const ruta = join(tmp, 'grande.expediente.json');
  writeFileSync(ruta, JSON.stringify(proyectoGrande(2000)));
  await importar(pg, ruta);
  await pg.waitForTimeout(1500);
  await ir(pg, 'Presupuesto, APU y metrados');
  const tabla = pg.locator('table[aria-label="Presupuesto"]');
  const dibujadas = await tabla.locator('tbody tr[data-v]').count();
  exigir(dibujadas > 20 && dibujadas < 250, `se dibujaron ${dibujadas} filas`);
  // la lista virtual estima el alto de las filas: al llegar al final puede crecer, así que se baja hasta que no cambie
  for (let i = 0; i < 6; i++) {
    const fin = await pg.locator('.tabla-marco').first().evaluate((el) => { el.scrollTop = el.scrollHeight; return el.scrollHeight; });
    await pg.waitForTimeout(300);
    if ((await pg.locator('.tabla-marco').first().evaluate((el) => el.scrollHeight)) === fin) break;
  }
  await tabla.locator('td.arbol-codigo', { hasText: '01.2000' }).waitFor({ timeout: 5000 }).catch(() => { throw new Error('la última partida no aparece al bajar'); });
});

(async () => {
  const b = await abrirNavegador();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errores: string[] = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('dialog', (d) => void d.accept());
  await pg.goto('file:///' + html.replaceAll('\\', '/'));
  await pg.locator('.app').waitFor({ timeout: 30_000 });
  let fallas = 0;
  const filtro = (process.argv[2] ?? '').toLowerCase();
  const elegidas = pruebas.filter(([nombre]) => nombre.toLowerCase().includes(filtro));
  if (!elegidas.length) throw new Error(`Ninguna prueba contiene «${filtro}»`);
  for (const [nombre, f] of elegidas) {
    try {
      await f(pg);
      console.log(`✓ ${nombre}`);
    } catch (e) {
      fallas++;
      console.log(`✗ ${nombre}\n    ${(e as Error).message}`);
      await pg.screenshot({ path: join(tmp, `falla-${fallas}.png`), fullPage: true }).catch(() => undefined);
    }
  }
  await b.close();
  if (errores.length) console.log(`\nErrores en la página:\n${errores.join('\n')}`);
  if (fallas || errores.length) process.exit(1);
  console.log(`\n${elegidas.length} pruebas de extremo a extremo sin fallas.`);
})().catch((e) => { console.error(e); process.exit(1); });
