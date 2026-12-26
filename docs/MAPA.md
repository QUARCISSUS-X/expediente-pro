# Mapa del código

Generado con `npm run mapa` (no editar a mano). Cada símbolo indica su línea: abra solo ese tramo del archivo.

## Motor de cálculo — `src/engine/`

### `src/engine/analisis.ts` · 158 líneas
Análisis gerencial del expediente: costo por título, composición, clasificación ABC, curva S, índices y alertas.
ClaseAbcᵗ:6 · ItemAbcᵗ:8 · Abcᵗ:21 · ParteCostoᵗ:27 · Analisisᵗ:34 · clasificarAbc:66 · analizar:88

### `src/engine/auditoria.ts` · 352 líneas
Lectura conjunta de tareas y partidas para la gestión del proyecto: tablero, proyección de fechas, revisión del plan
DIAS_AVISO:11 · AVANCE_MINIMO:12 · MARGEN_JUSTO:14 · MAX_SIMULTANEAS:15 · ItemGestionᵗ:21 · itemsGestion:44 · Proyeccionᵗ:84 · proyectarTareas:94 · TipoHallazgoᵗ:121 · NOMBRE_HALLAZGO:122 · Hallazgoᵗ:126 · EvaluacionHitoᵗ:139 · textoHito:147 · CargaPersonaᵗ:154 · Auditoriaᵗ:156 · auditar:169 · accionesUrgentes:201 · TipoEntradaᵗ:301 · TIPOS_ENTRADA:302 · EntradaCalendarioᵗ:314 · entradasCalendario:328

### `src/engine/banco.ts` · 410 líneas
Banco de datos propio (fuera de los proyectos): insumos, precios con fecha y fuente, análisis, cuadrillas, plantillas y
FuentePrecioᵗ:12 · FUENTES_PRECIO:13 · InsumoBancoᵗ:21 · PrecioBancoᵗ:33 · AnalisisBancoᵗ:45 · CuadrillaBancoᵗ:57 · TipoPlantillaᵗ:64 · PlantillaBancoᵗ:65 · ProveedorBancoᵗ:73 · Bancoᵗ:84 · Tablaᵗ:93 · TABLAS:94 · bancoVacio:103 · claveFila:106 · normalizarBanco:124 · resumenBanco:148 · canonico:153 · sumaComprobacion:163 · ordenarBanco:173 · bancoInicial:184 · EstadoFilaᵗ:203 · Decisionᵗ:204 · FilaComparadaᵗ:206 · Comparacionᵗ:215 · compararBancos:224 · fusionarBancos:257 · historialPrecio:278 · precioVigente:284 · DiferenciaPrecioᵗ:289 · compararPrecios:302 · aplicarPrecios:317 · clavePartida:335 · OpcionesEnvioᵗ:340 · bancoDesdeProyecto:349 · insumoDesdeBanco:371 · completarInsumos:386 · partidaTipoDe:398 · nuevoCodigoBanco:403

### `src/engine/bitacora.ts` · 26 líneas
Bitácora de cambios del proyecto: cada edición con etiqueta queda con su fecha (se guardan las últimas 500).
MAX_BITACORA:4 · anotarBitacora:8 · bitacoraEntre:23

### `src/engine/cabecera.ts` · 119 líneas
Datos generales que se repiten en carátulas, encabezados y pies de todos los entregables.
Cabeceraᵗ:5 · nombreEntidad:31 · ubicacionCorta:35 · ubicacionLarga:40 · datosCabecera:51 · variablesProyecto:89 · textoProyecto:101 · logoBytes:106 · encajar:115

### `src/engine/calidad.ts` · 230 líneas
Plan de calidad (ISO 9001): plan de puntos de inspección por partida, protocolos con firma de liberación,
TipoPuntoᵗ:8 · TIPOS_PUNTO:9 · PuntoInspeccionᵗ:16 · ResultadoProtocoloᵗ:30 · RESULTADOS_PROTOCOLO:31 · FirmaProtocoloᵗ:38 · Protocoloᵗ:45 · DisposicionPncᵗ:59 · DISPOSICIONES_PNC:60 · EstadoPncᵗ:68 · Pncᵗ:71 · Calidadᵗ:91 · calidadVacia:97 · normalizarCalidad:99 · firmasPorDefecto:109 · protocoloLiberado:116 · puntosSugeridos:124 · LiberacionFrenteᵗ:147 · liberacionPorFrente:159 · resumenCalidad:183 · dmaicDesdePnc:203 · siguienteNumero:226

### `src/engine/ccpm.ts` · 227 líneas
Cadena crítica (CCPM, Goldratt): duraciones agresivas, colchón del proyecto, colchones de alimentación y gráfico de fiebre.
MetodoColchonᵗ:8 · ConfigCcpmᵗ:10 · configCcpmVacia:16 · normalizarConfigCcpm:17 · NodoCcpmᵗ:22 · ActividadCcpmᵗ:30 · ColchonAlimentacionᵗ:43 · Ccpmᵗ:52 · tamanoColchon:63 · duracionAgresiva:68 · calcularCcpm:80 · ccpmDePrograma:150 · ZonaFiebreᵗ:160 · limiteAmarillo:162 · limiteRojo:163 · zonaFiebre:164 · PuntoFiebreᵗ:170 · avancePlanCadena:182 · diaPlanParaAvance:191 · puntosFiebre:205

### `src/engine/compute.ts` · 238 líneas
Núcleo de costos: metrados, APU, presupuesto, gastos generales, pie e insumos.
CAMPOS_METRADO:10 · parcialMetrado:14 · metradosPorPartida:20 · tipoCambio:28 · mapaInsumos:36 · insumosSinTipoCambio:46 · ResolverSubpartidaᵗ:51 · calcularApu:55 · ordenarPartidas:127 · construirPresupuesto:131 · costoDirecto:162 · calcularGG:166 · calcularPie:181 · relacionInsumos:199

### `src/engine/control.ts` · 18 líneas
Control de proyectos durante la ejecución. Cada fase vive en su archivo de src/engine/control/;

### `src/engine/costos.ts` · 125 líneas
Costos de obra: órdenes de compra o servicio (comprometido) y gastos con comprobante o planilla (ejecutado), por recurso y partida.
RecursoCostoᵗ:6 · RECURSOS_COSTO:7 · EstadoOrdenᵗ:15 · ESTADOS_ORDEN:16 · TipoGastoᵗ:22 · TIPOS_GASTO:23 · Imputacionᵗ:32 · OrdenCostoᵗ:37 · GastoObraᵗ:48 · CostosObraᵗ:59 · costosVacios:64 · normalizarCostos:70 · montoGasto:86 · ordenDe:88 · eliminarOrden:91 · CostoCorteᵗ:98 · costoDeCortes:106

### `src/engine/costosDemo.ts` · 61 líneas
Costos de demostración: planillas, facturas y órdenes que suman el costo de cada corte, repartidas según el avance y los análisis de precios.
demostracionCostos:13

### `src/engine/costosResumen.ts` · 240 líneas
Resumen de costos de obra por recurso, título o partida: presupuestado, comprometido, ejecutado, disponible y ganado; alertas y órdenes desde el kanban.
AgrupacionCostoᵗ:9 · FilaCostoᵗ:11 · ResumenCostosᵗ:24 · resumirCostos:91 · AlertaCostoᵗ:173 · alertasCostos:183 · ordenesDesdeKanban:222

### `src/engine/documentos.ts` · 363 líneas
Documentos de texto (sin IA): memoria descriptiva, carta, EETT, matriz de cumplimiento y reporte de consistencia.
Bloqueᵗ:9 · Documentoᵗ:22 · NOMBRE_DOC:30 · parrafos:54 · firmasProyecto:69 · filasPie:83 · memoriaDescriptiva:96 · cartaPresentacion:166 · especificacionesTecnicas:218 · matrizCumplimiento:256 · reporteConsistencia:272 · informeObservaciones:292

### `src/engine/eett.ts` · 102 líneas
Especificaciones técnicas por plantilla (sin IA): detección por palabras clave y relleno con datos del APU.
MANO_OBRA_DEFECTO:5 · SECCIONES_EETT:8 · normalizar:19 · detectarPlantilla:35 · generarEett:59

### `src/engine/escenarios.ts` · 140 líneas
Versiones del presupuesto (oferta, negociado, contractual…): copia con nombre de lo que entra al cálculo,
TIPOS_ESCENARIO:7 · crearEscenario:17 · proyectoDeEscenario:30 · restaurarEscenario:35 · resultadosDeEscenario:49 · escenarioContractual:52 · FilaComparacionPartidaᵗ:57 · FilaComparacionInsumoᵗ:72 · ComparacionPresupuestosᵗ:85 · compararPresupuestos:95

### `src/engine/expresion.ts` · 92 líneas
Evaluador propio de fórmulas aritméticas para metrados («2*(3.5+4.2)», «12,5/2»), sin eval ni new Function
ErrorExpresion:4 · evaluarExpresion:28 · esFormula:82 · formulaExcel:88

### `src/engine/gestion.ts` · 266 líneas
Gestión del proyecto: tareas de gestión (las que no son partidas), eventos con repetición, equipo, matriz RACI y plan de comunicaciones.
EstadoTareaᵗ:8 · Prioridadᵗ:9 · Repeticionᵗ:10 · RolRaciᵗ:12 · Tareaᵗ:14 · EventoProyectoᵗ:31 · PersonaEquipoᵗ:41 · Comunicacionᵗ:47 · Gestionᵗ:56 · ESTADOS_TAREA:65 · PRIORIDADES:71 · REPETICIONES:76 · ROLES_RACI:82 · FASES_TAREA:90 · gestionVacia:92 · fechaRazonable:95 · normalizarGestion:106 · codigoSiguiente:141 · nuevaTarea:146 · conEstado:154 · conAvance:159 · guardarTarea:166 · eliminarTarea:173 · eliminarPersona:177 · asignarRol:182 · abierta:188 · atrasada:189 · ocurrencias:192 · FaseRaciᵗ:208 · fasesRaci:211 · errorRaci:220 · agregarPlantilla:251

### `src/engine/gestionDemo.ts` · 45 líneas
Datos de demostración de la gestión del proyecto: equipo, tareas con un atraso y un bloqueo, reuniones, matriz RACI y comunicaciones.
demostracionGestion:15

### `src/engine/index.ts` · 189 líneas
Punto de entrada del motor: calcula todos los entregables a partir del Proyecto.
calcularFlete:12 · piesSubpresupuestos:73 · mismoCalculo:111 · recalcular:120 · calcularTodo:125

### `src/engine/informe.ts` · 464 líneas
Informe semanal y mensual de obra: arma del periodo elegido el avance, la curva S, el valor ganado, el PPC, las restricciones,
TipoInformeᵗ:16 · SECCIONES_INFORME:18 · NOMBRE_SECCION:36 · plantillaInicial:39 · Periodoᵗ:52 · periodoDe:69 · periodosConAvance:83 · controlAlCierre:99 · FilaAvanceInformeᵗ:107 · DatosInformeᵗ:119 · datosInforme:163 · OpcionesInformeᵗ:250 · documentoInforme:256 · MARCADORES_INFORME:416 · variablesInforme:426

### `src/engine/integracion.ts` · 197 líneas
Integración de apartados: un dato se registra una vez y los demás módulos lo leen. Metrado vigente (con los cambios
metradosVigentes:16 · montoDeCambio:28 · RequerimientoMaterialᵗ:37 · requerimientoMateriales:49 · RestriccionAutoᵗ:83 · restriccionesAutomaticas:90 · todasLasRestricciones:122 · metradoLiberado:132 · contingenciaRiesgo:147 · Pendienteᵗ:156 · centroPendientes:166

### `src/engine/integridad.ts` · 192 líneas
Integridad de los datos del proyecto: referencias rotas, identificadores repetidos y números no válidos.
ProblemaIntegridadᵗ:7 · revisarIntegridad:171 · repararIntegridad:179 · resumenIntegridad:187

### `src/engine/kanban.ts` · 249 líneas
Kanban de materiales: tarjetas desde la relación de insumos y el cronograma, stock mínimo, punto de pedido,
EstadoKanbanᵗ:8 · ESTADOS_KANBAN:10 · recibido:18 · TarjetaKanbanᵗ:20 · ParametroMaterialᵗ:38 · Kanbanᵗ:43 · kanbanVacio:49 · normalizarKanban:51 · tarjetasDesdeCronograma:73 · generarTarjetas:118 · enlazarRestriccion:130 · moverTarjeta:138 · eliminarTarjeta:150 · AlertaTarjetaᵗ:156 · alertaTarjeta:159 · AnalisisMaterialᵗ:167 · analisisMateriales:184 · resumenKanban:236

### `src/engine/polinomica.ts` · 89 líneas
Fórmula polinómica según D.S. 011-79-VC:
calcularPolinomica:15

### `src/engine/portafolio.ts` · 101 líneas
Portafolio: todos los proyectos en una tabla (monto, vigente, avance, CPI, SPI, alertas) y su resumen consolidado.
Semaforoᵗ:6 · FilaPortafolioᵗ:8 · filaPortafolio:28 · ResumenPortafolioᵗ:64 · resumenPortafolio:75

### `src/engine/riesgo.ts` · 411 líneas
Riesgo de plazo y costo: simulación Monte Carlo sobre la red CPM del cronograma (PERT-Beta o triangular).
Distribucionᵗ:9 · ModoCostoᵗ:10 · EstimacionActividadᵗ:13 · ResumenRiesgoᵗ:22 · ConfigRiesgoᵗ:39 · configRiesgoVacia:54 · normalizarConfigRiesgo:71 · generador:93 · muestraTriangular:128 · muestraPert:136 · mediaPert:145 · mediaTriangular:146 · Estadisticaᵗ:150 · percentil:165 · estadistica:174 · EntradaActividadᵗ:200 · EntradaSimulacionᵗ:215 · entradaSimulacion:235 · ResultadoRiesgoᵗ:283 · Simulacion:297 · simularRiesgo:387 · resumirRiesgo:393

### `src/engine/schedule.ts` · 405 líneas
Programación: calendario, CPM, periodos y cronogramas derivados.
Calendario:9 · RedCpmᵗ:62 · construirRed:69 · redDePrograma:93 · PasadasCpmᵗ:97 · pasadasCpm:106 · calcularPrograma:155 · periodoDeFecha:278 · calcularValorizado:298 · distribuirInsumos:337 · calcularDesembolsos:386

### `src/engine/types.ts` · 530 líneas
Modelo de datos del expediente. Todo el programa se alimenta de un único objeto Proyecto.
TipoInsumoᵗ:3 · Modoᵗ:4 · TipoPredᵗ:5 · Severidadᵗ:6 · Insumoᵗ:8 · Partidaᵗ:23 · Subpresupuestoᵗ:35 · Subpartidaᵗ:41 · prefijoSubpartida:46 · TipoCambioMonedaᵗ:49 · TipoEscenarioᵗ:55 · Escenarioᵗ:58 · MetradoFilaᵗ:68 · ApuItemᵗ:85 · Apuᵗ:92 · GGItemᵗ:98 · GrupoGGᵗ:111 · Predᵗ:113 · Actividadᵗ:119 · DocKeyᵗ:125 · EntregableTdRᵗ:148 · SeccionesEettᵗ:156 · PlantillaEettᵗ:167 · Logoᵗ:173 · Entidadᵗ:179 · Responsableᵗ:190 · ConfigDocumentoᵗ:197 · TextosEettᵗ:208 · Metaᵗ:216 · TextosMemoriaᵗ:252 · ObservacionOrigenᵗ:261 · OrigenImportacionᵗ:269 · EntradaBitacoraᵗ:278 · Proyectoᵗ:284 · ApuItemCalcᵗ:311 · ApuCalcᵗ:322 · FilaPresupuestoᵗ:332 · Pieᵗ:342 · InsumoTotalᵗ:355 · RelacionInsumosᵗ:362 · GGCalcᵗ:370 · Monomioᵗ:378 · Polinomicaᵗ:385 · ActividadCalcᵗ:393 · Periodoᵗ:414 · Programaᵗ:422 · FilaCronogramaᵗ:434 · Valorizadoᵗ:444 · Desembolsoᵗ:457 · FleteCalcᵗ:467 · Hallazgoᵗ:474 · ReglaResultadoᵗ:482 · EettPartidaᵗ:490 · Resultadosᵗ:497 · PieSubpresupuestoᵗ:524

### `src/engine/util.ts` · 224 líneas
Utilidades: redondeo, formato, fechas, número a letras.
redondear:3 · redondearMilesimo:11 · num:15 · fmt:21 · fmtMoneda:26 · uid:31 · isoAFecha:39 · fechaAIso:44 · sumarDias:48 · difDias:54 · diaSemana:58 · fechaLarga:65 · fechaCorta:71 · mesAnio:77 · mesAnioLargo:82 · montoEnLetras:134 · normalizarUnidad:180 · unidadTexto:189 · unidadConocida:195 · nivelDeCodigo:200 · codigoPadre:204 · compararCodigos:210 · rellenarPlantilla:221

### `src/engine/validate.ts` · 198 líneas
Las 15 reglas de consistencia del expediente.
validar:25

### `src/engine/valor.ts` · 276 líneas
Ingeniería de valor y Target Value Design: costo meta por título, alternativas con índice de valor y matriz
MetaTituloᵗ:6 · CriterioDecisionᵗ:11 · AplicacionAlternativaᵗ:18 · RespaldoAlternativaᵗ:26 · EstadoAlternativaᵗ:35 · Alternativaᵗ:37 · SeguimientoBrechaᵗ:53 · Valorᵗ:61 · CRITERIOS_POR_DEFECTO:72 · valorVacio:80 · normalizarValor:82 · esPartida:99 · costoActual:100 · nombreAmbito:103 · costoAlternativa:109 · indiceValor:120 · puntajePonderado:128 · tituloDe:143 · FilaMetaᵗ:150 · ResumenMetasᵗ:163 · calcularMetas:173 · aplicarAlternativa:223 · deshacerAlternativa:262

### `src/engine/valorDemo.ts` · 49 líneas
Datos de demostración de ingeniería de valor (separados para no inflar control.ts).
demostracionValor:6

## Motor: control de obra — `src/engine/control/`

### `src/engine/control/cambios.ts` · 62 líneas
Adicionales, deductivos, ampliaciones y matriz de riesgos.
ResumenCambiosᵗ:10 · resumirCambios:29 · nivelRiesgo:55 · claseRiesgo:56

### `src/engine/control/demo.ts` · 307 líneas
Datos de demostración (controlDemostracion) para todas las funciones de control.
controlDemostracion:20

### `src/engine/control/evm.ts` · 199 líneas
Valor ganado (PMBOK) y Earned Schedule: PV, EV, AC, SPI, CPI, EAC, ES, SPI(t), IEAC(t).
PuntoEvmᵗ:13 · AvancePartidaᵗ:40 · Evmᵗ:50 · pvPartida:62 · pvALaFecha:69 · cronogramaGanado:76 · curvaPvDiaria:87 · cortesOrdenados:95 · cambiosACostoDirecto:98 · calcularEvm:103 · ejecutadoHasta:194

### `src/engine/control/fechas.ts` · 39 líneas
Utilidades de fechas y días laborables del control.
hoyIso:9 · lunesDe:12 · mesDe:17 · calendarioDe:19 · laborables:22 · retrocederLaborables:28

### `src/engine/control/lean.ts` · 94 líneas
Lean Construction en ejecución: rendimientos, frentes, carta balance, pérdidas, 5S.
RendimientoMedicionᵗ:9 · RendimientoPartidaᵗ:18 · rendimientoMedicion:42 · rendimientosPorPartida:50 · resumenCarta:82 · puntajeInspeccion:90

### `src/engine/control/lineaBase.ts` · 49 líneas
Línea base congelada y cortes de avance.
crearLineaBase:10

### `src/engine/control/lps.ts` · 169 líneas
Last Planner System: plan maestro, fases, lookahead, restricciones, plan semanal, PPC.
FilaLookaheadᵗ:11 · lookahead:26 · compromisosSugeridos:62 · PpcSemanaᵗ:79 · calcularPpc:88 · ItemParetoᵗ:102 · pareto:109 · causasNoCumplimiento:121 · resumenRestricciones:127 · programarFase:139 · hitosDesdeCronograma:156

### `src/engine/control/modelo.ts` · 462 líneas
Modelo de datos de Proyecto.control (línea base, cortes, cambios, riesgos, cuaderno, Last Planner, Lean, Six Sigma y v2.5), controlVacio y normalizarControl.
PartidaBaseᵗ:14 · LineaBaseᵗ:29 · Corteᵗ:44 · TipoCambioᵗ:53 · EstadoCambioᵗ:54 · Cambioᵗ:55 · RespuestaRiesgoᵗ:68 · Riesgoᵗ:69 · TipoRegistroᵗ:82 · RegistroObraᵗ:83 · Hitoᵗ:101 · CompromisoFaseᵗ:111 · TIPOS_RESTRICCION:121 · Restriccionᵗ:122 · CAUSAS_NO_CUMPLIMIENTO:133 · Compromisoᵗ:148 · SemanaLpsᵗ:160 · Frenteᵗ:168 · Medicionᵗ:179 · GrupoTrabajoᵗ:190 · CATEGORIAS_CARTA:191 · CartaBalanceᵗ:207 · TIPOS_PERDIDA:218 · Perdidaᵗ:219 · ItemInspeccionᵗ:230 · Inspeccionᵗ:235 · PLANTILLAS_INSPECCION:245 · CATEGORIAS_6M:280 · Ishikawaᵗ:281 · FaseDmaicᵗ:288 · AccionDmaicᵗ:289 · ProyectoDmaicᵗ:296 · SerieCalidadᵗ:318 · Controlᵗ:328 · SeccionInformeᵗ:368 · PlantillaInformeᵗ:371 · Adjuntoᵗ:380 · controlVacio:394 · normalizarControl:427

### `src/engine/control/recursos.ts` · 63 líneas
Histograma semanal de horas-hombre y horas-máquina, plan vs. real.
SemanaRecursosᵗ:10 · recursosSemanales:20

### `src/engine/control/registroCambios.ts` · 80 líneas
Nombre de cada cambio del control de obra para la bitácora: qué apartado cambió y si fue registro nuevo, edición o eliminación.
describirCambioControl:66

### `src/engine/control/sigma.ts` · 136 líneas
Six Sigma: cartas I-MR, capacidad de proceso, Pareto, Ishikawa, DMAIC.
CartaIMRᵗ:7 · cartaIMR:21 · normalAcumulada:58 · Capacidadᵗ:65 · capacidadProceso:80 · leerValores:122 · mejoraDmaic:131

### `src/engine/control/tablero.ts` · 118 líneas
Tablero de indicadores clave de todas las fases.
Tableroᵗ:19 · calcularTablero:60

### `src/engine/control/valorizaciones.ts` · 128 líneas
Valorizaciones mensuales con reajuste por fórmula polinómica, adelantos e IGV.
Valorizacionᵗ:11 · coeficienteK:34 · calcularValorizaciones:52

## Exportadores — `src/export/`

### `src/export/comparacion.ts` · 16 líneas
Comparación de dos presupuestos en Excel (totales, partidas e insumos): la usan Versiones y el comando «comparar».
tablasComparacion:5

### `src/export/control.ts` · 324 líneas
Informe de control de obra: las mismas tablas se ven en pantalla y se exportan a Excel (una hoja por tabla).
tablaTablero:35 · tablaEvm:92 · tablaAvancePartidas:111 · tablaValorizaciones:127 · tablaCambios:145 · tablaRiesgos:152 · tablaRegistros:159 · tablaRecursos:165 · tablaRestricciones:170 · tablaPlanSemanal:177 · tablaPpc:186 · tablaRendimientos:195 · tablaCartas:200 · tablaPerdidas:208 · tablaInspecciones:216 · tablaCalidad:221 · tablaDmaic:229 · tablaCartaBalanceDetalle:235 · tablasControl:240 · generarXlsxControl:268 · generarXlsxTablas:273

### `src/export/costos.ts` · 41 líneas
Hojas de costos del Excel de control: costo por recurso, por título, órdenes y gastos.
tablasCostos:24

### `src/export/docx.ts` · 437 líneas
Exportación a Word (.docx) de los documentos de texto: memoria, EETT, carta, matriz y reporte.
OpcionesWordᵗ:385 · documentoWord:389 · generarDocx:432

### `src/export/gerencial.ts` · 175 líneas
Reportes gerenciales: informe ejecutivo en PDF (con gráficos) y reporte gerencial en Excel.
tablaResumenEjecutivo:17 · tablaCostoPorTitulo:49 · tablaComposicion:56 · tablaAbcPartidas:75 · tablaAbcInsumos:76 · tablaCurva:78 · tablaConfiabilidad:88 · tablasGerenciales:99 · generarXlsxGerencial:114 · definicionPdfEjecutivo:162

### `src/export/gestion.ts` · 74 líneas
Salidas de la gestión del proyecto: hojas de Excel (tareas, revisión del plan, hitos, RACI, comunicaciones) y calendario .ics
tablasGestion:16 · generarIcs:59

### `src/export/informeObra.ts` · 69 líneas
Informe semanal y mensual de obra en Word y PDF (con los logos que elija el constructor) y llenado de plantillas de Word propias.
nombreInforme:19 · informeWord:24 · informePdf:29 · llenarPlantillaWord:57

### `src/export/metodologias.ts` · 195 líneas
Hojas de la versión 2.5 para el informe de control (y su vista en pantalla): riesgo Monte Carlo, cadena crítica,
riesgoActual:26 · tablaRiesgo:33 · tablaCriticidad:74 · tablaCcpm:85 · tablaKanban:103 · tablaPuntosInspeccion:115 · tablaProtocolos:120 · tablaPnc:135 · tablaLiberacion:142 · tablaMetas:147 · tablaAlternativas:158 · tablasMetodologias:168 · fechaAnalisis:186 · tablasDossier:189

### `src/export/msproject.ts` · 92 líneas
Exportación del programa de obra a MS Project (formato XML MSPDI).
generarMsProject:7

### `src/export/paquete.ts` · 88 líneas
Funciones que generan cada archivo del expediente y el ZIP. El render del PDF se inyecta (navegador o Node).
RenderPdfᵗ:13 · Archivoᵗ:15 · MIME:21 · nombreBase:32 · archivoExcel:36 · archivoEett:39 · archivoMemoria:43 · archivoCarta:47 · archivoMatriz:51 · archivoConsistencia:55 · archivoObservaciones:59 · archivoMsProject:65 · archivoPdf:68 · archivoEjecutivo:71 · archivoGerencial:74 · archivoProyecto:77 · empaquetarZip:82

### `src/export/pdfdoc.ts` · 664 líneas
Definición del PDF consolidado (pdfmake): carátula, control del documento, aviso, índice,
SECCIONES_PDF:24 · definicionPdfDocumento:349 · curvaS:364 · OpcionesPdfᵗ:529 · definicionPdf:533 · definicionPdfTablas:648

### `src/export/portafolio.ts` · 81 líneas
Reporte consolidado del portafolio: Excel (una hoja con todos los proyectos y otra con sus alertas) y PDF horizontal.
tablaPortafolio:10 · tablaAlertasPortafolio:23 · xlsxPortafolio:35 · pdfPortafolio:44

### `src/export/registro.ts` · 138 líneas
Registro único de entregables: cada archivo de salida se declara una sola vez aquí y de esta lista salen el ZIP,
OpcionesExportᵗ:12 · Exportadorᵗ:18 · EXPORTADORES:35 · TipoExportᵗ:112 · exportador:114 · NOMBRE_EXPORT:116 · generarExport:119 · generarTodos:128

### `src/export/render-browser.ts` · 16 líneas
Render del PDF en el navegador.
renderPdfBrowser:8

### `src/export/render-node.ts` · 26 líneas
Render del PDF en Node (línea de comandos).
renderPdfNode:21

### `src/export/tablas.ts` · 509 líneas
Tablas de reportes con el formato estándar de expediente técnico (S10 / PowerCost).
Celdaᵗ:8 · EstiloFilaᵗ:9 · Filaᵗ:10 · Tablaᵗ:17 · TIPOS_INSUMO:35 · subtituloProyecto:42 · lineaSon:46 · tablaResumen:80 · tablaDetallado:109 · tablaApu:130 · tablaInsumos:183 · tablaGG:212 · tablaMetrados:275 · tablaPolinomica:321 · tablaFlete:353 · textoPredecesoras:371 · tablaPrograma:376 · tablaValorizado:402 · tablaAdquisiciones:456 · tablaEquipos:462 · tablaPersonal:469 · tablaDesembolsos:477 · todasLasTablas:491

### `src/export/trabajador.ts` · 47 líneas
Trabajo en segundo plano (web worker): genera entregables y corre la simulación Monte Carlo sin congelar la pantalla.
MensajeTrabajoᵗ:10 · RespuestaTrabajoᵗ:14

### `src/export/xlsx.ts` · 3 líneas
Exportación a Excel (.xlsx) del expediente, con hojas vinculadas por fórmulas. El código está dividido por hoja en src/export/xlsx/.

## Exportador: Excel del expediente (una hoja o grupo de hojas por archivo) — `src/export/xlsx/`

### `src/export/xlsx/comun.ts` · 263 líneas
Excel del expediente: estilos, la clase Hoja, el contexto compartido, fórmulas de días laborables y membretes.
AZUL:9 · AZUL_INPUT:10 · VERDE_LINK:11 · GRIS:12 · GRIS2:13 · BORDE_FINO:14 · BORDE_HAIR:15 · FUENTE:16 · F_MONEDA:18 · F_CANT:19 · F_MET:20 · F_PCT:21 · F_FECHA:22 · Valorᵗ:24 · Estiloᵗ:25 · COL:39 · Hoja:49 · Ctxᵗ:118 · NDL:145 · WDL:147 · DIAS:149 · hojaCalendarioLaboral:151 · CRON:173 · serieCuadrada:176 · cron:183 · diasEnVentana:186 · tituloHoja:196 · finMembrete:218 · membrete:222 · configurarImpresion:244

### `src/export/xlsx/controles.ts` · 99 líneas
Excel del expediente: flete, controles de consistencia y cumplimiento del TdR.
hojaFlete:7 · hojaControles:33 · hojaCumplimiento:82

### `src/export/xlsx/costos.ts` · 413 líneas
Excel del expediente: insumos, metrados, resumen de metrados, APU, presupuesto y resumen de costos.
TIPOS:7 · insumosUsados:14 · planInsumos:22 · hojaInsumos:33 · hojaMetrados:92 · hojaResumenMetrados:143 · hojaApu:164 · filaUltimoDescendiente:266 · hojaPresupuesto:273 · completarGGPresupuesto:349 · hojaResumen:356

### `src/export/xlsx/datos.ts` · 95 líneas
Excel del expediente: hoja Datos (parámetros con nombre que usan las fórmulas de las demás hojas).
hojaDatos:7

### `src/export/xlsx/gg.ts` · 172 líneas
Excel del expediente: gastos generales y fórmula polinómica.
hojaGG:6 · hojaPolinomica:89

### `src/export/xlsx/index.ts` · 155 líneas
Exportación a Excel (.xlsx) totalmente editable: arma el libro con las hojas vinculadas por fórmulas (ver comun.ts).
generarXlsx:14

### `src/export/xlsx/programa.ts` · 384 líneas
Excel del expediente: cronograma, distribución por periodos, valorizado, calendarios y desembolsos.
hojaPrograma:7 · Bloqueᵗ:147 · planPeriodos:156 · apuPeriodos:165 · insumosAnticipacion:193 · hojaDistribucion:204 · filasValorizado:253 · hojaValorizado:259 · hojaCalendario:311 · hojaDesembolsos:348

### `src/export/xlsx/subpresupuestos.ts` · 108 líneas
Excel del expediente: una hoja por subpresupuesto (sus partidas vinculadas al Presupuesto y su propio pie) y el consolidado.
crearHojasSubpresupuestos:16 · hojasSubpresupuestos:27

## Importación y formatos — `src/io/`

### `src/io/banco.ts` · 389 líneas
Formatos del banco de datos: .epdb (ZIP con un JSON por tabla y un manifiesto con suma de comprobación), Excel editable y
FORMATO_EPDB:16 · Manifiestoᵗ:18 · ContenidoEpdbᵗ:30 · escribirEpdb:38 · leerEpdb:56 · textoRenglones:95 · leerRenglones:98 · COLUMNAS:116 · exportarBancoXlsx:149 · textoCelda:171 · filasHoja:184 · exportarBancoCsv:226 · leerCsv:235 · OpcionesImportacionᵗ:269 · bancoDeListaPrecios:292 · ArchivoBancoᵗ:325 · ResultadoBancoᵗ:330 · leerArchivoBanco:345

### `src/io/compacto.ts` · 455 líneas
Formato de carga compacto (.exp.txt): un archivo de texto corto, legible y fácil de escribir a mano
ResultadoCompactoᵗ:21 · leerCompacto:107 · escribirCompacto:369 · catalogoCompacto:446

### `src/io/estructura.ts` · 59 líneas
Revisión de la forma mínima de un archivo de proyecto antes de migrarlo: un archivo ajeno, truncado o
ErrorEstructura:4 · revisarEstructura:21 · exigirEstructura:43 · leerJson:49

### `src/io/importarEett.ts` · 183 líneas
Lee las especificaciones técnicas de un expediente en Word (.docx) para conservar su redacción:
EspecificacionLeidaᵗ:10 · EettLeidasᵗ:11 · leerEettDocx:61 · aplicarEett:126

### `src/io/importarExpediente.ts` · 907 líneas
Importa un expediente existente hecho en S10, Delphin, PowerCost o Excel:
Observacionᵗ:18 · ControlImportacionᵗ:20 · ResultadoImportacionᵗ:28 · ArchivoEntradaᵗ:36 · codigoItem:100 · leerMsProjectXml:389 · importarExpediente:424

### `src/io/migrar.ts` · 73 líneas
Normaliza un proyecto leído de archivo: revisa su forma, aplica las migraciones numeradas
migrarProyecto:15 · esSoloLectura:65 · conEsquema:70

### `src/io/plantilla.ts` · 327 líneas
Plantilla de carga en Excel: exporta un proyecto a hojas editables y lo vuelve a importar.
textoPreds:106 · parsearPreds:111 · exportarPlantilla:130 · ResultadoImportacionᵗ:216 · importarPlantilla:221

## Migraciones numeradas del archivo de proyecto — `src/io/migraciones/`

### `src/io/migraciones/01-entidades.ts` · 30 líneas
Migración 1 → 2 (versión 1.x): cliente, empresa y elaborador pasan de meta a entidades y responsables.
nombre:6 · aplicar:8

### `src/io/migraciones/02-bitacora.ts` · 9 líneas
Migración 2 → 3 (versiones 2.0 a 2.6 → 2.7): número de esquema y bitácora de cambios vacía.
nombre:4 · aplicar:6

### `src/io/migraciones/03-presupuesto-avanzado.ts` · 10 líneas
Migración 3 → 4 (2.7 → 2.9): subpresupuestos, subpartidas y versiones del presupuesto (vacíos en proyectos anteriores).
nombre:4 · aplicar:6

### `src/io/migraciones/index.ts` · 41 líneas
Migraciones numeradas del archivo de proyecto: cada una lleva el esquema N al N + 1. Para agregar una:
Migracionᵗ:8 · MIGRACIONES:14 · ESQUEMA_ACTUAL:21 · esquemaDe:24 · migrar:30

## Datos base — `src/data/`

### `src/data/biblioteca.ts` · 52 líneas
Biblioteca de partidas con APU de referencia (rendimientos usuales; verificar y ajustar a la obra).

### `src/data/catalogo.ts` · 85 líneas
Catálogo semilla de insumos. PRECIOS REFERENCIALES DE DEMOSTRACIÓN (sin IGV, Lima, oct-2026):

### `src/data/demostracion.ts` · 33 líneas
Proyecto de demostración de la 3.0: el ejemplo con control de obra completo y los enlaces entre apartados a la vista
proyectoDemostracion:12

### `src/data/iu.ts` · 171 líneas
Índices Unificados de Precios de la Construcción (INEI), base diciembre 2025 = 100.
INDICES_UNIFICADOS:5 · AREAS_GEOGRAFICAS:86 · SIMBOLO_IU:103 · nombreIU:131 · sugerirIU:136

### `src/data/logosEjemplo.ts` · 6 líneas
Logos genéricos del proyecto de ejemplo (dibujados para la demostración).

### `src/data/manoObra.ts` · 46 líneas
Calculadora del costo de hora-hombre de construcción civil.
ParametrosMOᵗ:6 · PARAMETROS_MO_2026:18 · costoHH:30 · tarifasMO:35

### `src/data/plantillasEett.ts` · 236 líneas
Biblioteca de plantillas de especificaciones técnicas.

### `src/data/proyectos.ts` · 280 líneas
metaPorDefecto:10 · entidadVacia:47 · responsableVacio:51 · AVISO_DEFECTO:55 · documentoPorDefecto:58 · textosEettPorDefecto:70 · ENTREGABLES_BASE:85 · ggPlantilla:99 · proyectoEnBlanco:124 · proyectoEjemplo:152

## Interfaz — `src/ui/`

### `src/ui/App.tsx` · 520 líneas
esPlantillaDeCarga:28 · App:46 · Aplicacion:115

### `src/ui/AvisoRespaldo.tsx` · 21 líneas
Aviso de respaldo periódico en la extensión del navegador: sus proyectos y el banco se borran al desinstalarla.
AvisoRespaldo:7

### `src/ui/BancoDialogos.tsx` · 268 líneas
Ventanas del banco de datos: importar con revisión de fusión, actualizar precios del proyecto, agregar insumos y partidas del banco.
resumenFila:20 · Fusion:31 · ImportarAlBanco:111 · ActualizarPrecios:156 · AgregarInsumosBanco:215 · agregarAnalisis:257

### `src/ui/BancoSincronizacion.tsx` · 136 líneas
Sincronización del banco entre equipos por archivo, sin servidor: un .epdb en una carpeta compartida (OneDrive, Dropbox,
SincronizacionBanco:20

### `src/ui/Barrera.tsx` · 31 líneas
Barrera de errores: si un módulo falla, el resto del programa sigue y el trabajo no se pierde.
Barrera:6

### `src/ui/BusquedaGlobal.tsx` · 72 líneas
Búsqueda global (Ctrl+K): partidas, insumos, módulos y acciones en una sola caja; Enter abre lo elegido.
BusquedaGlobal:16

### `src/ui/Cinta.tsx` · 141 líneas
Barra de herramientas tipo cinta (como S10, PowerCost o Delphin Express): Archivo, Edición, Partidas, Herramientas y Reportes.
Grupo:17 · B:26 · Menu:36 · Cinta:80

### `src/ui/Copias.tsx` · 85 líneas
Versiones del proyecto abierto: puntos de restauración automáticos (uno por día de trabajo) y manuales, y bitácora de cambios.
Copias:11

### `src/ui/Dialogos.tsx` · 320 líneas
Ventanas de la barra de herramientas: biblioteca, búsqueda, calculadoras, nuevo proyecto y atajos.
Dialogos:13 · Biblioteca:29 · Buscar:69 · CalculadoraHH:122 · CalculadoraCuadrilla:182 · NuevoProyecto:256 · Atajos:286

### `src/ui/FichaPartida.tsx` · 72 líneas
Ficha de partida: reúne en un panel todo lo de una partida (metrado, análisis, especificación, actividad, avance,
FichaPartida:12

### `src/ui/Recorrido.tsx` · 42 líneas
Recorrido inicial: guía paso a paso por el flujo de trabajo (configurar, presupuestar, programar, validar, exportar y
PASOS_RECORRIDO:8 · recorridoVisto:18 · Recorrido:23

### `src/ui/VistaTabla.tsx` · 99 líneas
Muestra en pantalla las mismas tablas que van a Excel y PDF.
VistaTabla:6 · VistaDocumento:43 · BloqueVista:51

### `src/ui/acciones.ts` · 87 líneas
Acciones compartidas por la barra de herramientas, los menús y los módulos.
generarArchivo:16 · accionesPartida:26

### `src/ui/adjuntos.ts` · 79 líneas
Fotos y adjuntos de obra (por partida, protocolo o asiento del cuaderno): el archivo va al almacén `adjuntos` de IndexedDB
nuevoIdAdjunto:15 · guardarAdjunto:43 · leerAdjunto:53 · eliminarAdjunto:59 · imagenesDe:67

### `src/ui/almacen.ts` · 375 líneas
Almacén local de proyectos (IndexedDB del navegador, con respaldo en localStorage).
ResumenProyectoᵗ:6 · RegistroProyectoᵗ:21 · DIAS_PAPELERA:31 · Respaldoᵗ:33 · nuevoId:48 · resumir:50 · abrirDb:71 · tx:103 · modoAlmacen:131 · listarProyectos:141 · leerProyecto:146 · guardarRegistro:152 · guardarProyecto:161 · crearProyecto:193 · duplicarProyecto:197 · archivarProyecto:208 · eliminarProyecto:215 · listarPapelera:222 · diasEnPapelera:232 · restaurarDePapelera:234 · eliminarDefinitivo:242 · ultimoAbierto:250 · recordarUltimo:258 · proyectoV1:268 · olvidarV1:277 · respaldoCompleto:285 · restaurarRespaldo:291 · todasLasCopias:309 · CopiaProyectoᵗ:317 · listarCopias:332 · crearCopia:339 · eliminarCopia:351 · avisarGuardado:363 · alGuardarEnOtraPestana:368

### `src/ui/arbol.ts` · 165 líneas
Operaciones sobre el árbol de partidas (títulos y partidas) con códigos jerárquicos.
hijos:11 · descendientes:15 · siguienteCodigo:19 · cambiarPrefijo:40 · agregarTitulo:47 · ultimaHojaAntes:59 · agregarPartida:64 · eliminar:85 · mover:98 · renumerar:115 · duplicar:129 · aumentarNivel:142 · disminuirNivel:154

### `src/ui/bancoAlmacen.ts` · 67 líneas
Almacén del banco de datos en el navegador (IndexedDB, almacén `banco`, fuera de los proyectos) con puntos de restauración.
PuntoBancoᵗ:9 · leerBanco:20 · guardarBanco:33 · alCambiarBanco:43 · listarPuntos:56 · restaurarPunto:64

### `src/ui/componentes.tsx` · 445 líneas
parsearNumero:7 · EntradaNumero:33 · EntradaTexto:104 · AreaTexto:136 · Campo:157 · Pestanas:167 · Insignia:179 · Modal:183 · UMBRAL_VIRTUAL:208 · useFilasVirtuales:215 · Espaciador:258 · Columnaᵗ:269 · TablaEditable:301 · IconoCerrar:423 · IconoQuitar:426 · IconoMas:429 · IconoArriba:432 · IconoAbajo:435 · Marca:438

### `src/ui/control.ts` · 41 líneas
Ayudas comunes de los módulos de control de ejecución.
useControl:12 · opcionesPartidas:22 · opcionesFrentes:26 · opciones:30 · pct:32 · ind:33 · fc:34 · fechaCortaDM:35 · estadoIndice:37 · MIME_XLSX:40

### `src/ui/escritorio.ts` · 70 líneas
Puente con la app de escritorio (Electron, carpeta electron/). En el navegador no existe y nada cambia.
ComandoEscritorioᵗ:5 · InfoPestanaᵗ:16 · ArchivosEscritorioᵗ:36 · escritorio:44 · parametrosInicio:48 · ApiPaginaᵗ:60 · publicarApiPagina:67

### `src/ui/estado.ts` · 244 líneas
Estado del proyecto abierto: edición inmutable (immer), deshacer/rehacer y autoguardado en el almacén local.
Actualizarᵗ:11 · useProyecto:13 · Dialogoᵗ:128 · Contextoᵗ:130 · ModuloIdᵗ:151 · descargar:182 · elegirArchivos:194 · elegirArchivo:205 · leerLogo:216

### `src/ui/graficos.tsx` · 467 líneas
Gráficos SVG livianos para los módulos de control (sin librerías externas).
COLOR:5 · Serieᵗ:17 · GraficoLineas:27 · GraficoBarras:82 · GraficoPareto:134 · GraficoControl:167 · GraficoHistograma:221 · BarraApilada:255 · MatrizRiesgos:283 · DiagramaIshikawa:310 · Indicador:362 · GraficoProbabilidad:373 · GraficoFiebre:423

### `src/ui/historia.ts` · 41 líneas
Historial de edición del proyecto abierto (deshacer y rehacer), sin React: cada paso devuelve una historia nueva.
Historiaᵗ:6 · Etiquetaᵗ:14 · historiaNueva:18 · editar:24 · sustituir:30 · deshacer:32 · rehacer:37

### `src/ui/iconos.tsx` · 49 líneas
Iconos de la barra de herramientas (trazo propio, 20 × 20).
Icono:42

### `src/ui/pwa.ts` · 10 líneas
Web instalable (PWA): registra el service worker (public/sw.js) solo cuando la página se sirve por http(s).
registrarPwa:3

### `src/ui/respaldo.ts` · 39 líneas
Respaldo completo (.epdb con los proyectos, sus versiones y el banco) y recordatorio periódico para la extensión
DIAS_RECORDATORIO:11 · descargarRespaldo:17 · esExtension:25 · tocaRecordarRespaldo:30 · posponerRespaldo:37 · ultimoRespaldo:38

### `src/ui/tema.ts` · 28 líneas
Tema de la interfaz: automático (según el sistema), claro u oscuro. Se guarda en este navegador o en la app y se
Temaᵗ:3 · leerTema:6 · aplicarTema:15 · cambiarTema:21 · siguienteTema:26 · NOMBRE_TEMA:27

### `src/ui/trabajo.ts` · 57 líneas
Lanza trabajos pesados (exportar, Monte Carlo) en un web worker para que la pantalla no se congele.
Trabajoᵗ:15 · enSegundoPlano:21

### `src/ui/useVinculo.ts` · 122 líneas
Proyecto abierto unido a un archivo en una carpeta del usuario: «Guardar» elige el archivo una vez y desde entonces
FILTRO_PROYECTO:11 · textoProyecto:13 · proyectoDeArchivo:14 · EstadoVinculoᵗ:16 · useVinculo:26 · abrirProyectoVinculado:116

### `src/ui/vinculo.ts` · 200 líneas
Archivos vinculados: un proyecto (o el banco) queda unido a un archivo en una carpeta del usuario (OneDrive, Dropbox,
Vinculoᵗ:7 · FiltroArchivoᵗ:16 · puedeVincular:34 · SinPermiso:36 · leerVinculo:45 · desvincular:57 · vincularNuevo:67 · vincularExistente:85 · vincularRuta:107 · modificado:122 · leerArchivoVinculado:135 · escribirVinculo:148 · cambioAfuera:166 · marcarLeido:171 · reasignar:174 · proyectoDeRuta:177 · ponerBancoPendiente:187 · tomarBancoPendiente:188 · vincularManejador:195

## Interfaz: módulos (una pantalla por archivo) — `src/ui/modulos/`

### `src/ui/modulos/Banco.tsx` · 343 líneas
Banco de datos (fuera de los proyectos): insumos, precios con fecha y fuente, análisis, cuadrillas, plantillas y proveedores;
useBanco:25 · ModBanco:40 · Insumos:106 · Historial:134 · Precios:157 · Analisis:198 · Cuadrillas:219 · Plantillas:237 · Proveedores:274 · Puntos:306

### `src/ui/modulos/Calidad.tsx` · 363 líneas
Plan de calidad ISO 9001: puntos de inspección por partida, protocolos con firma de liberación, productos no conformes
ModCalidad:22 · Plan:77 · Protocolos:127 · Pncs:225 · Liberacion:329

### `src/ui/modulos/Ccpm.tsx` · 108 líneas
Cadena crítica (CCPM): duraciones agresivas, colchón del proyecto, colchones de alimentación y gráfico de fiebre.
ModCcpm:11

### `src/ui/modulos/Control.tsx` · 664 líneas
Control de obra (PMBOK): tablero, línea base y avance, valor ganado, valorizaciones, cambios, riesgos, recursos y cuaderno.
ModControl:21 · SinLineaBase:77 · Tablero:120 · Avance:194 · CurvaControl:295 · ValorGanado:311 · Valorizaciones:351 · Cambios:429 · Riesgos:477 · Recursos:540 · Registros:566 · PartidasDeCambios:621 · TableroObra:661

### `src/ui/modulos/Costos.tsx` · 239 líneas
Costos de obra: resumen por rubro (presupuestado, comprometido, ejecutado, disponible y ganado), órdenes y gastos.
usePartidas:18 · ModCostos:25 · Resumen:59 · columnaPartida:118 · Filtro:133 · Ordenes:137 · Gastos:191

### `src/ui/modulos/Cronogramas.tsx` · 118 líneas
CurvaS:9 · Histograma:48 · ModCronogramas:83

### `src/ui/modulos/Documentos.tsx` · 99 líneas
ModDocumentos:11

### `src/ui/modulos/Ejecucion.tsx` · 427 líneas
Ejecución con Lean Construction: frentes de trabajo, control de rendimientos, cartas balance, pérdidas e inspecciones 5S.
ModEjecucion:20 · Frentes:52 · Rendimientos:131 · Cartas:230 · Perdidas:307 · Inspecciones:360 · proponerRendimientos:418

### `src/ui/modulos/Exportar.tsx` · 81 líneas
ModExportar:9

### `src/ui/modulos/GastosGenerales.tsx` · 103 líneas
ModGG:7

### `src/ui/modulos/Gestion.tsx` · 92 líneas
Gestión del proyecto: tablero de tareas y partidas, calendario, cronograma de tareas, revisión del plan y responsables (RACI y comunicaciones).
ModGestion:22

### `src/ui/modulos/GestionCalendario.tsx` · 102 líneas
Gestión del proyecto › Calendario: mes con todo lo que tiene fecha (tareas, hitos, reuniones, feriados, cortes, consultas, materiales) y exportación .ics.
GestionCalendario:23

### `src/ui/modulos/GestionCronograma.tsx` · 96 líneas
Gestión del proyecto › Cronograma de tareas: Gantt por fase con avance, predecesoras, fecha de análisis y fin proyectado.
GestionCronograma:16

### `src/ui/modulos/GestionDialogos.tsx` · 111 líneas
Diálogos de la gestión del proyecto: tarea (datos, fechas, predecesoras) y evento del calendario (con repetición).
nombresResponsables:15 · Pie:19 · DialogoTarea:31 · DialogoEvento:78

### `src/ui/modulos/GestionResponsables.tsx` · 71 líneas
Gestión del proyecto › Responsables: equipo, matriz RACI por fase (con su regla de un solo aprobador) y plan de comunicaciones.
GestionResponsables:8

### `src/ui/modulos/GestionRevision.tsx` · 95 líneas
Gestión del proyecto › Revisión del plan: acciones urgentes, hallazgos, hitos con su margen, avance por fase y carga por responsable.
Barra:11 · GestionRevision:20

### `src/ui/modulos/GestionTablero.tsx` · 102 líneas
Gestión del proyecto › Tablero: tareas y partidas por estado, con filtros; las tareas se arrastran, las partidas abren su ficha.
Filtro:14 · GestionTablero:25 · Tarjeta:74

### `src/ui/modulos/Informes.tsx` · 247 líneas
Informes de obra: informe semanal o mensual del periodo elegido (PDF y Word), constructor de reportes con plantillas
ModInformes:17 · Informe:34 · Adjuntos:188

### `src/ui/modulos/Insumos.tsx` · 263 líneas
celda:19 · leerListaPrecios:31 · ModInsumos:49 · TiposCambio:234

### `src/ui/modulos/Logistica.tsx` · 292 líneas
Kanban de materiales: tablero por estados, stock mínimo y punto de pedido, alertas y enlace con Last Planner.
ModLogistica:23 · Tablero:87 · Materiales:154 · Lista:196 · useProveedores:253 · Requerimiento:260

### `src/ui/modulos/Lps.tsx` · 446 líneas
Last Planner System: plan maestro e hitos, planificación por fases (pull), lookahead, restricciones, plan semanal y PPC.
ModLps:18 · Maestro:55 · Fases:110 · inicioVentana:180 · Lookahead:187 · Restricciones:253 · RestriccionesAutomaticas:302 · PlanSemanal:337 · Ppc:418

### `src/ui/modulos/Pendientes.tsx` · 60 líneas
Centro de pendientes: una sola lista con lo que requiere atención en todos los apartados (validación, restricciones,
ModPendientes:10

### `src/ui/modulos/Polinomica.tsx` · 67 líneas
ModPolinomica:5

### `src/ui/modulos/Portafolio.tsx` · 111 líneas
Portafolio: todos los proyectos del almacén en una pantalla (monto, avance, CPI, SPI, alertas) y su reporte consolidado.
ModPortafolio:17

### `src/ui/modulos/Presupuesto.tsx` · 498 líneas
ModPresupuesto:21 · PieResumen:134 · DetalleTitulo:160 · DetallePartida:185 · EditorApu:235 · EditorMetrados:361 · EditorPrograma:410 · EditorEett:455

### `src/ui/modulos/PresupuestoAvanzado.tsx` · 212 líneas
Presupuesto avanzado (2.9): subpresupuestos con su pie, subpartidas (análisis reutilizables dentro de otros APU) y piezas
filasDeSubpresupuesto:10 · SelectorSubpresupuesto:24 · CampoSubpresupuesto:37 · PiesSubpresupuestos:50 · partidaDeSubpartida:69 · SeccionSubpartidas:72 · guardarComoSubpartida:108 · GestionPresupuesto:124

### `src/ui/modulos/Programa.tsx` · 189 líneas
Cronograma de ejecución: Gantt con ruta crítica, dependencias y avance real a la fecha de corte, y tabla de actividades editable.
Gantt:16 · ModPrograma:82

### `src/ui/modulos/Proyecto.tsx` · 398 líneas
Configuración general del proyecto: datos que se copian solos a carátulas, encabezados, pies y formatos.
ModProyecto:14 · SelectorLogo:209 · FichaEntidad:241 · FichaResponsable:269 · FichaDocumento:285 · FichaTextos:321 · VistaPrevia:349

### `src/ui/modulos/Proyectos.tsx` · 244 líneas
Panel de proyectos: crear, abrir, duplicar, archivar, restaurar, eliminar, exportar y respaldar.
ModProyectos:22 · Papelera:203

### `src/ui/modulos/Resumen.tsx` · 148 líneas
Resumen del proyecto: indicadores, gráficos y puntos de atención calculados con engine/analisis.ts.
ModResumen:18 · ResumenExpediente:37

### `src/ui/modulos/Riesgo.tsx` · 300 líneas
Riesgo de plazo y costo: simulación Monte Carlo / PERT sobre la red CPM del cronograma.
ModRiesgo:19 · Configuracion:45 · SimulacionVista:98 · Resultados:159 · Estimaciones:217 · LlevarContingencia:264

### `src/ui/modulos/Sigma.tsx` · 339 líneas
Six Sigma / Lean Six Sigma: cartas de control, capacidad de proceso, Pareto, Ishikawa y proyectos DMAIC.
ModSigma:17 · Cartas:49 · Capacidad:104 · Pareto:179 · Ishikawas:222 · Dmaic:263

### `src/ui/modulos/Tdr.tsx` · 85 líneas
ModTdr:23

### `src/ui/modulos/Validacion.tsx` · 188 líneas
ModValidacion:30 · ObservacionesOrigen:90 · Integridad:146

### `src/ui/modulos/Valor.tsx` · 365 líneas
Ingeniería de valor y Target Value Design: costo meta por título, alternativas con índice de valor, matriz de
ModValor:28 · Metas:65 · opcionesAmbito:156 · Alternativas:160 · Matriz:299

### `src/ui/modulos/Versiones.tsx` · 164 líneas
Versiones del presupuesto (oferta, negociado, contractual…): guardar, restaurar, comparar lado a lado por partida, insumo y
ModVersiones:17

### `src/ui/modulos/registro.ts` · 75 líneas
Registro único de módulos. Para agregar uno:
ItemNavᵗ:39 · NAV:42 · MODULOS:44

## Línea de comandos — `cli/`

### `cli/banco.ts` · 131 líneas
Comandos de consola del banco de datos: expediente banco resumen|inicial|importar|exportar|enviar|actualizar-precios.
AYUDA_BANCO:17 · comandoBanco:58

### `cli/expediente.ts` · 303 líneas
Línea de comandos de Expediente Pro.

### `cli/obra.ts` · 64 líneas
Comandos de consola de la versión 2.12: comparar dos presupuestos e informe de obra (semanal o mensual).
AYUDA_OBRA:16 · comandoComparar:23 · comandoInformeObra:41

## App de escritorio — `electron/`

### `electron/main.cjs` · 672 líneas
Expediente Pro – app de escritorio (Electron).
leerSesion:46 · guardarSesion:54 · crearPestana:79 · activarPestana:113 · guardarPestana:124 · cerrarPestana:132 · moverPestana:151 · saltar:160 · abrirProyectoEnPestana:166 · reabrirCerrada:172 · ubicar:179 · enviarEstado:185 · actualizarTitulo:198 · comando:204 · listarProyectos:212 · menuNuevaPestana:225 · permitidas:292 · permitir:302 · archivosDeArgumentos:358 · abrirArchivos:361 · leerPreferencias:371 · guardarPreferencia:378 · compararVersiones:389 · buscarActualizacion:397 · construirMenu:442 · abrirGuia:544 · acercaDe:561 · crearVentana:577

### `electron/preload-app.cjs` · 19 líneas
Puente entre cada pestaña (la interfaz web) y la ventana de escritorio. Ver src/ui/escritorio.ts.

### `electron/preload-barra.cjs` · 13 líneas
Puente de la barra de pestañas (pestanas.html) con la ventana.

## Herramientas — `scripts/`

### `scripts/e2e.ts` · 310 líneas
Pruebas de extremo a extremo con Playwright sobre dist/index.html (las corre `npm run verificar`).

### `scripts/extension.mjs` · 44 líneas
Arma la extensión de Firefox y de Chrome/Edge a partir de la misma interfaz web.

### `scripts/mapa.mjs` · 33 líneas
Genera docs/MAPA.md: qué hace cada archivo y en qué línea está cada función exportada.

### `scripts/probar-modulo.cjs` · 60 líneas
Prueba en el navegador UN solo módulo (o varios) sin recorrer todo el programa.

## Pruebas — `tests/`

### `tests/arreglos311.test.ts` · 68 líneas
Versión 3.1.1: la edición se aplica en el momento y los cambios del control de obra tienen nombre en la bitácora.

### `tests/banco.test.ts` · 144 líneas
Versión 2.8 (etapa 2 del plan 3.0): banco de datos, sus formatos de intercambio, la fusión y el uso desde el proyecto.

### `tests/cierre.test.ts` · 133 líneas
Versión 3.0 (etapa 7 del plan): migración de proyectos 2.x, carga con 2 000 partidas, proyecto de demostración con todos

### `tests/cimientos.test.ts` · 147 líneas
Versión 2.7 (etapa 1 del plan 3.0): esquema y migraciones, estructura del archivo, bitácora, cronograma incremental y registro de exportadores.

### `tests/control.test.ts` · 191 líneas

### `tests/costos.test.ts` · 205 líneas
Costos de obra: costo real de los cortes desde los gastos, resumen por rubro, alertas, órdenes del kanban y compatibilidad.

### `tests/gestion.test.ts` · 235 líneas
Versión 3.1: gestión del proyecto (tareas, proyección, revisión del plan, calendario, RACI, .ics e integración).

### `tests/informes.test.ts` · 146 líneas
Versión 2.11 (etapa 5 del plan 3.0): informes de obra, constructor de reportes, plantillas de Word propias,

### `tests/integracion.test.ts` · 131 líneas
Versión 2.10 (etapa 4 del plan 3.0): integración de apartados — un dato se registra una vez y los demás módulos lo leen.

### `tests/mejoras.test.ts` · 143 líneas
Versión 2.6: cálculo incremental, calendario, análisis gerencial, integridad y organización del código.

### `tests/metodologias.test.ts` · 457 líneas
Pruebas de la versión 2.5: Earned Schedule, Monte Carlo / PERT, cadena crítica, kanban de materiales,

### `tests/motor.test.ts` · 315 líneas

### `tests/plataformas.test.ts` · 121 líneas
Versión 2.12 (etapa 6 del plan 3.0): archivos vinculados, doble clic, actualización automática, web instalable (PWA),

### `tests/presupuesto.test.ts` · 209 líneas
Versión 2.9 (etapa 3 del plan 3.0): subpresupuestos, versiones del presupuesto, vigente, monedas, fórmulas en metrados y subpartidas.
