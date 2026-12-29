// Datos de demostración locales para los prototipos de TT1:
// Tareas, Viáticos e Inventario (los demás módulos ya operan contra PostgreSQL).

function fechaRelativaIso(diasDesplazamiento, hora = "17:00") {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasDesplazamiento);

  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}T${hora}:00`;
}

function fechaRelativaSoloDia(diasDesplazamiento) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasDesplazamiento);

  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

export function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(Number(valor || 0));
}

// ==========================================
// EQUIPO DEMO (ROLES ADMIN Y EMPLEADO)
// ==========================================

export const EQUIPO_DEMO = [
  {
    id: 101,
    nombre: "Carlos Mendoza",
    correo: "admin@empresa-demo.mx",
    rol: "ADMIN",
  },
  {
    id: 102,
    nombre: "Laura Hernández",
    correo: "laura@empresa-demo.mx",
    rol: "EMPLEADO",
  },
  {
    id: 103,
    nombre: "Diego Ramírez",
    correo: "diego@empresa-demo.mx",
    rol: "EMPLEADO",
  },
  {
    id: 104,
    nombre: "Sofía Morales",
    correo: "sofia@empresa-demo.mx",
    rol: "EMPLEADO",
  },
];

export function obtenerEquipoConSesion(usuarioActual) {
  const mapa = new Map();

  if (usuarioActual?.id) {
    mapa.set(String(usuarioActual.id), {
      id: usuarioActual.id,
      nombre: usuarioActual.nombre,
      correo: usuarioActual.correo,
      rol: usuarioActual.rol,
    });
  }

  EQUIPO_DEMO.forEach((miembro) => {
    if (!mapa.has(String(miembro.id))) {
      mapa.set(String(miembro.id), miembro);
    }
  });

  return [...mapa.values()];
}

// ==========================================
// 1. DATOS DE PRUEBA: TAREAS (EISENHOWER + KANBAN)
// ==========================================

export const MODULOS_TAREAS = [
  "Inventario",
  "Ingresos",
  "Egresos",
  "Viáticos",
  "Clientes",
  "Administración",
];

export function crearTareasDemo(usuarioActual = null) {
  const usuarioSesion = usuarioActual
    ? {
        id: usuarioActual.id,
        nombre: usuarioActual.nombre,
        correo: usuarioActual.correo,
        rol: usuarioActual.rol,
      }
    : EQUIPO_DEMO[1];

  const admin = usuarioSesion.rol === "ADMIN" ? usuarioSesion : EQUIPO_DEMO[0];

  const laura = EQUIPO_DEMO[1];
  const diego = EQUIPO_DEMO[2];
  const sofia = EQUIPO_DEMO[3];

  return [
    {
      id: 1,
      titulo: "Reabastecer bomba neumática 5:1 por alerta de Punto de Reorden",
      descripcion:
        "Las existencias cayeron por debajo del ROP calculado con las ventas de los últimos 30 días. Generar reabastecimiento desde Inventario.",
      modulo: "Inventario",
      fechaLimite: fechaRelativaIso(0, "14:00"),
      prioridad: "URGENTE_IMPORTANTE",
      estado: "PENDIENTE",
      creador: admin,
      asignados: [usuarioSesion, diego],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 2,
      titulo: "Validar facturas pendientes a proveedores del mes",
      descripcion:
        "Conciliar folios EGR-00000014 y EGR-00000018 antes del corte bancario.",
      modulo: "Egresos",
      fechaLimite: fechaRelativaIso(0, "18:00"),
      prioridad: "URGENTE_IMPORTANTE",
      estado: "EN_PROGRESO",
      creador: admin,
      asignados: [usuarioSesion],
      retroalimentacion: null,
      evidencias: [
        {
          id: 501,
          nombreOriginal: "conciliacion_proveedores_parcial.webp",
          tamanoTexto: "142 KB",
          autor: usuarioSesion.nombre,
          creadoEn: "Hoy · 10:25",
        },
      ],
    },
    {
      id: 3,
      titulo: "Ajustar conteo físico de estante A-02 tras armado de kits",
      descripcion:
        "Escanear QR de mangueras hidráulicas y coples rápidos después de ensamblar 3 kits de mantenimiento.",
      modulo: "Inventario",
      fechaLimite: fechaRelativaIso(1, "13:00"),
      prioridad: "URGENTE_IMPORTANTE",
      estado: "REVISION",
      creador: admin,
      asignados: [diego, usuarioSesion],
      retroalimentacion: null,
      evidencias: [
        {
          id: 502,
          nombreOriginal: "estante_A02_verificado.webp",
          tamanoTexto: "218 KB",
          autor: diego.nombre,
          creadoEn: "Hoy · 09:40",
        },
      ],
    },
    {
      id: 4,
      titulo: "Etiquetar códigos QR en lote nuevo de bombas neumáticas",
      descripcion:
        "Imprimir etiquetas adhesivas y comprobar lectura con el escáner QR en bodega principal.",
      modulo: "Inventario",
      fechaLimite: fechaRelativaIso(2, "16:00"),
      prioridad: "IMPORTANTE_NO_URGENTE",
      estado: "PENDIENTE",
      creador: admin,
      asignados: [laura, usuarioSesion],
      retroalimentacion:
        "Faltó colocar etiqueta QR en las 2 cajas de respaldo del anaquel B-04.",
      evidencias: [],
    },
    {
      id: 5,
      titulo:
        "Aviso de taller: revisar stock de sellos Viton antes del viernes",
      descripcion:
        "Tarea creada entre equipo operativo para coordinar el mantenimiento programado en planta.",
      modulo: "Inventario",
      fechaLimite: fechaRelativaIso(3, "15:00"),
      prioridad: "IMPORTANTE_NO_URGENTE",
      estado: "EN_PROGRESO",
      creador: diego,
      asignados: [laura, sofia],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 6,
      titulo: "Subir comprobantes de casetas y gasolina del viaje a Querétaro",
      descripcion:
        "Adjuntar tickets legibles en el módulo de Viáticos antes del cierre de viaje.",
      modulo: "Viáticos",
      fechaLimite: fechaRelativaIso(1, "12:00"),
      prioridad: "URGENTE_NO_IMPORTANTE",
      estado: "PENDIENTE",
      creador: admin,
      asignados: [usuarioSesion],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 7,
      titulo: "Confirmar recepción de cotización con Taller Norte",
      descripcion:
        "Llamar para confirmar si requieren entrega parcial o kit completo.",
      modulo: "Clientes",
      fechaLimite: fechaRelativaIso(2, "11:00"),
      prioridad: "URGENTE_NO_IMPORTANTE",
      estado: "REVISION",
      creador: laura,
      asignados: [sofia],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 8,
      titulo: "Depurar fichas técnicas antiguas en carpeta compartida",
      descripcion:
        "Mover manuales descontinuados al archivo histórico para mantener limpio el catálogo.",
      modulo: "Administración",
      fechaLimite: "",
      prioridad: "NO_URGENTE_NO_IMPORTANTE",
      estado: "PENDIENTE",
      creador: admin,
      asignados: [sofia],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 9,
      titulo: "Cerrar reporte mensual de ingresos cobrados",
      descripcion:
        "Exportar PDF filtrado de operaciones vigentes y archivar respaldo.",
      modulo: "Ingresos",
      fechaLimite: fechaRelativaIso(-1, "18:00"),
      prioridad: "URGENTE_IMPORTANTE",
      estado: "COMPLETADA",
      creador: admin,
      asignados: [admin],
      retroalimentacion: null,
      evidencias: [],
    },
    {
      id: 10,
      titulo: "Reorganizar herramienta menor en mostrador",
      descripcion:
        "Acomodar llaves, manómetros y refacciones de alta rotación.",
      modulo: "Inventario",
      fechaLimite: fechaRelativaIso(-2, "15:00"),
      prioridad: "NO_URGENTE_NO_IMPORTANTE",
      estado: "COMPLETADA",
      creador: admin,
      asignados: [diego],
      retroalimentacion: null,
      evidencias: [],
    },
  ];
}

// ==========================================
// 2. DATOS DE PRUEBA: VIATICOS
// ==========================================

export const CATEGORIAS_VIATICOS = [
  { clave: "ALIMENTOS", campo: "alimentos", etiqueta: "Alimentos" },
  { clave: "GASOLINA", campo: "gasolina", etiqueta: "Gasolina" },
  { clave: "CASETAS", campo: "casetas", etiqueta: "Casetas" },
  { clave: "HOSPEDAJE", campo: "hospedaje", etiqueta: "Hospedaje" },
  { clave: "MATERIAL", campo: "material", etiqueta: "Material" },
  { clave: "OTROS", campo: "otros", etiqueta: "Otros" },
];

export function crearViajesDemo(usuarioActual = null) {
  const usuarioSesion = usuarioActual
    ? {
        id: usuarioActual.id,
        nombre: usuarioActual.nombre,
        correo: usuarioActual.correo,
        rol: usuarioActual.rol,
      }
    : EQUIPO_DEMO[1];

  return [
    {
      id: 201,
      nombre: "Instalación de línea de lubricación — Planta Querétaro",
      destino: "Querétaro, Qro.",
      fechaInicio: fechaRelativaSoloDia(-2),
      fechaFin: fechaRelativaSoloDia(1),
      estatus: "ACTIVO",
      usuarios: [usuarioSesion, EQUIPO_DEMO[2]],
      presupuesto: {
        alimentos: 1800,
        gasolina: 2200,
        casetas: 950,
        hospedaje: 2600,
        material: 1200,
        otros: 450,
      },
      gastos: [
        {
          id: 3001,
          categoria: "GASOLINA",
          descripcion:
            "Carga tanque completo salida autopista México-Querétaro",
          monto: 1180,
          fecha: fechaRelativaSoloDia(-2),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "ticket_gasolina_qro_01.webp",
          creadoPor: usuarioSesion,
        },
        {
          id: 3002,
          categoria: "CASETAS",
          descripcion: "Peaje Tepotzotlán y Palmillas (ida)",
          monto: 448,
          fecha: fechaRelativaSoloDia(-2),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "casetas_ida_qro.webp",
          creadoPor: usuarioSesion,
        },
        {
          id: 3003,
          categoria: "HOSPEDAJE",
          descripcion: "Hotel industrial 2 noches (2 técnicos)",
          monto: 2450,
          fecha: fechaRelativaSoloDia(-1),
          estatus: "PENDIENTE",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "recibo_hotel_qro.webp",
          creadoPor: usuarioSesion,
        },
        {
          id: 3004,
          categoria: "ALIMENTOS",
          descripcion: "Comida equipo técnico día 1",
          monto: 420,
          fecha: fechaRelativaSoloDia(-1),
          estatus: "PENDIENTE",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "nota_alimentos_01.webp",
          creadoPor: EQUIPO_DEMO[2],
        },
        {
          id: 3005,
          categoria: "OTROS",
          descripcion: "Adaptador de emergencia sin ticket legible",
          monto: 290,
          fecha: fechaRelativaSoloDia(-1),
          estatus: "RECHAZADO",
          motivoRechazo:
            "La fotografía está borrosa y no permite validar el monto ni la fecha.",
          tieneComprobante: false,
          nombreComprobante: null,
          creadoPor: EQUIPO_DEMO[2],
        },
      ],
    },
    {
      id: 202,
      nombre: "Mantenimiento preventivo de bombas — Toluca",
      destino: "Toluca, Estado de México",
      fechaInicio: fechaRelativaSoloDia(3),
      fechaFin: fechaRelativaSoloDia(4),
      estatus: "ACTIVO",
      usuarios: [usuarioSesion, EQUIPO_DEMO[1]],
      presupuesto: {
        alimentos: 900,
        gasolina: 800,
        casetas: 320,
        hospedaje: 0,
        material: 600,
        otros: 200,
      },
      gastos: [
        {
          id: 3006,
          categoria: "MATERIAL",
          descripcion: "Teflón industrial y abrazaderas",
          monto: 265,
          fecha: fechaRelativaSoloDia(3),
          estatus: "PENDIENTE",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "ferreteria_toluca.webp",
          creadoPor: EQUIPO_DEMO[1],
        },
      ],
    },
    {
      id: 203,
      nombre: "Entrega de refacciones y capacitación — Puebla",
      destino: "Puebla, Pue.",
      fechaInicio: fechaRelativaSoloDia(-12),
      fechaFin: fechaRelativaSoloDia(-10),
      estatus: "FINALIZADO",
      usuarios: [EQUIPO_DEMO[1], EQUIPO_DEMO[3]],
      presupuesto: {
        alimentos: 1200,
        gasolina: 1500,
        casetas: 650,
        hospedaje: 1600,
        material: 300,
        otros: 250,
      },
      gastos: [
        {
          id: 3007,
          categoria: "GASOLINA",
          descripcion: "Combustible ida y vuelta Puebla",
          monto: 1380,
          fecha: fechaRelativaSoloDia(-12),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "gasolina_puebla.webp",
          creadoPor: EQUIPO_DEMO[1],
        },
        {
          id: 3008,
          categoria: "CASETAS",
          descripcion: "Autopista México-Puebla ida y vuelta",
          monto: 612,
          fecha: fechaRelativaSoloDia(-12),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "casetas_puebla.webp",
          creadoPor: EQUIPO_DEMO[1],
        },
        {
          id: 3009,
          categoria: "HOSPEDAJE",
          descripcion: "Hospedaje 1 noche zona industrial",
          monto: 1450,
          fecha: fechaRelativaSoloDia(-11),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "hotel_puebla.webp",
          creadoPor: EQUIPO_DEMO[3],
        },
        {
          id: 3010,
          categoria: "ALIMENTOS",
          descripcion: "Comidas del equipo (2 días)",
          monto: 980,
          fecha: fechaRelativaSoloDia(-11),
          estatus: "APROBADO",
          motivoRechazo: null,
          tieneComprobante: true,
          nombreComprobante: "alimentos_puebla.webp",
          creadoPor: EQUIPO_DEMO[3],
        },
      ],
    },
  ];
}

// ==========================================
// 3. DATOS DE PRUEBA: INVENTARIO (QR + ROP DINAMICO + REABASTECIMIENTO + KITS)
// ==========================================

export const CATALOGOS_INVENTARIO_DEMO = {
  categorias: [
    "Bombas y dosificadores",
    "Mangueras y conexiones",
    "Herramienta manual",
    "Refacciones y sellos",
    "Kits de instalación",
  ],
  marcas: ["Wintek", "Piusi", "Truper Industrial", "Urrea", "Genérico"],
  almacenes: ["Bodega Principal", "Mostrador", "Zona de Kits"],
  unidadesMedida: ["PIEZA", "METRO", "CAJA", "JUEGO", "KIT"],
  proveedores: [
    "Distribuidora Industrial del Valle",
    "Suministros Hidráulicos MX",
    "Ferretera Mayorista del Centro",
  ],
};

// Calculo del Punto de Reorden (ROP) derivado del historial de salidas/ventas:
// demandaDiaria = unidadesVendidasPeriodo / diasHistorial
// ROP = ceil(demandaDiaria * tiempoEntregaDias + stockSeguridad)
export function calcularMetricasReorden(producto) {
  if (producto.esKit) {
    return {
      demandaDiaria: 0,
      tieneHistorial: false,
      puntoReorden: 0,
      requiereReabastecer: false,
      cantidadMinimaReabastecer: 0,
    };
  }

  const dias = Number(producto.diasHistorial || 0);
  const salidas = Number(producto.unidadesVendidasHistorial || 0);
  const tiempoEntrega = Number(producto.tiempoEntregaDias || 0);
  const stockSeguridad = Number(producto.stockSeguridad || 0);

  const tieneHistorial = dias >= 7 && salidas > 0;
  const demandaDiaria = tieneHistorial
    ? Number((salidas / dias).toFixed(2))
    : 0;

  const puntoReorden = tieneHistorial
    ? Math.ceil(demandaDiaria * tiempoEntrega + stockSeguridad)
    : stockSeguridad;

  const existencia = Number(producto.existencia || 0);
  const requiereReabastecer = tieneHistorial && existencia <= puntoReorden;

  // Cantidad minima sugerida para superar el ROP y cubrir un ciclo completo
  const deficit = Math.max(0, puntoReorden - existencia);
  const cantidadMinimaReabastecer = requiereReabastecer
    ? Math.max(puntoReorden, deficit + Math.ceil(demandaDiaria * tiempoEntrega))
    : Math.max(1, puntoReorden);

  return {
    demandaDiaria,
    tieneHistorial,
    puntoReorden,
    requiereReabastecer,
    cantidadMinimaReabastecer,
  };
}

export function crearInventarioDemo() {
  return [
    {
      id: 401,
      clave: "BOM-501",
      codigoQr: "INV-EMP1-BOM-501",
      descripcion: "Bomba neumática para aceite 5:1",
      modelo: "WT-501-OIL",
      categoria: "Bombas y dosificadores",
      marca: "Wintek",
      medida: '2" NPT',
      unidadMedida: "PIEZA",
      proveedorPreferido: "Distribuidora Industrial del Valle",
      almacen: "Bodega Principal",
      ubicacion: "Estante A-01",
      ultimoCostoCompra: 3450,
      precioVenta: 4890,
      existencia: 4,
      diasHistorial: 30,
      unidadesVendidasHistorial: 27,
      tiempoEntregaDias: 5,
      stockSeguridad: 2,
      esKit: false,
      componentes: [],
    },
    {
      id: 402,
      clave: "MAN-015",
      codigoQr: "INV-EMP1-MAN-015",
      descripcion: "Manguera hidráulica alta presión 1/2 pulg.",
      modelo: "R2AT-12",
      categoria: "Mangueras y conexiones",
      marca: "Piusi",
      medida: '1/2" x 15 m',
      unidadMedida: "PIEZA",
      proveedorPreferido: "Suministros Hidráulicos MX",
      almacen: "Bodega Principal",
      ubicacion: "Estante A-02",
      ultimoCostoCompra: 890,
      precioVenta: 1350,
      existencia: 16,
      diasHistorial: 30,
      unidadesVendidasHistorial: 45,
      tiempoEntregaDias: 4,
      stockSeguridad: 4,
      esKit: false,
      componentes: [],
    },
    {
      id: 403,
      clave: "COP-024",
      codigoQr: "INV-EMP1-COP-024",
      descripcion: "Cople rápido de acero galvanizado",
      modelo: "CR-12-GAL",
      categoria: "Mangueras y conexiones",
      marca: "Urrea",
      medida: '1/2" hembra',
      unidadMedida: "PIEZA",
      proveedorPreferido: "Suministros Hidráulicos MX",
      almacen: "Mostrador",
      ubicacion: "Gaveta C-04",
      ultimoCostoCompra: 68,
      precioVenta: 125,
      existencia: 9,
      diasHistorial: 30,
      unidadesVendidasHistorial: 90,
      tiempoEntregaDias: 3,
      stockSeguridad: 5,
      esKit: false,
      componentes: [],
    },
    {
      id: 404,
      clave: "PIS-310",
      codigoQr: "INV-EMP1-PIS-310",
      descripcion: "Pistola despachadora digital con medidor",
      modelo: "K400-DIG",
      categoria: "Bombas y dosificadores",
      marca: "Piusi",
      medida: '1/2" BSP',
      unidadMedida: "PIEZA",
      proveedorPreferido: "Distribuidora Industrial del Valle",
      almacen: "Bodega Principal",
      ubicacion: "Estante B-01",
      ultimoCostoCompra: 2780,
      precioVenta: 3950,
      existencia: 11,
      diasHistorial: 30,
      unidadesVendidasHistorial: 18,
      tiempoEntregaDias: 6,
      stockSeguridad: 3,
      esKit: false,
      componentes: [],
    },
    {
      id: 405,
      clave: "SEL-090",
      codigoQr: "INV-EMP1-SEL-090",
      descripcion: "Juego de empaques y sellos Viton",
      modelo: "JV-900",
      categoria: "Refacciones y sellos",
      marca: "Wintek",
      medida: "Kit universal",
      unidadMedida: "JUEGO",
      proveedorPreferido: "Ferretera Mayorista del Centro",
      almacen: "Mostrador",
      ubicacion: "Gaveta C-01",
      ultimoCostoCompra: 195,
      precioVenta: 360,
      existencia: 5,
      diasHistorial: 30,
      unidadesVendidasHistorial: 36,
      tiempoEntregaDias: 4,
      stockSeguridad: 3,
      esKit: false,
      componentes: [],
    },
    {
      id: 406,
      clave: "VAL-880",
      codigoQr: "INV-EMP1-VAL-880",
      descripcion: "Válvula reguladora de presión con manómetro (Nuevo)",
      modelo: "VR-880",
      categoria: "Refacciones y sellos",
      marca: "Truper Industrial",
      medida: '1/2" NPT',
      unidadMedida: "PIEZA",
      proveedorPreferido: "Ferretera Mayorista del Centro",
      almacen: "Mostrador",
      ubicacion: "Gaveta C-08",
      ultimoCostoCompra: 420,
      precioVenta: 680,
      existencia: 8,
      diasHistorial: 3,
      unidadesVendidasHistorial: 0,
      tiempoEntregaDias: 5,
      stockSeguridad: 3,
      esKit: false,
      componentes: [],
    },
    {
      id: 407,
      clave: "KIT-LUB-01",
      codigoQr: "INV-EMP1-KIT-LUB-01",
      descripcion: "Kit completo de despacho de aceite para taller",
      modelo: "KIT-OIL-PRO",
      categoria: "Kits de instalación",
      marca: "Wintek",
      medida: "Ensamble completo",
      unidadMedida: "KIT",
      proveedorPreferido: "Ensamble interno",
      almacen: "Zona de Kits",
      ubicacion: "Rack K-01",
      ultimoCostoCompra: 7256,
      precioVenta: 9990,
      existencia: 2,
      diasHistorial: 30,
      unidadesVendidasHistorial: 6,
      tiempoEntregaDias: 0,
      stockSeguridad: 0,
      esKit: true,
      componentes: [
        { productoId: 401, cantidadNecesaria: 1 },
        { productoId: 402, cantidadNecesaria: 1 },
        { productoId: 403, cantidadNecesaria: 2 },
        { productoId: 404, cantidadNecesaria: 1 },
      ],
    },
  ];
}

// ==========================================
// 4. DATOS DE PRUEBA: PANEL DE INDICADORES
// ==========================================

export const HISTORICO_ANUAL_DEMO = [
  { anio: "2024", ingresos: 642000, egresos: 418500, utilidad: 223500 },
  { anio: "2025", ingresos: 798400, egresos: 492100, utilidad: 306300 },
  { anio: "2026", ingresos: 914600, egresos: 548900, utilidad: 365700 },
];

export const EVOLUCION_MENSUAL_DEMO = {
  2026: [
    { mes: "Ene", ingresos: 68500, egresos: 43200, utilidad: 25300 },
    { mes: "Feb", ingresos: 71200, egresos: 44800, utilidad: 26400 },
    { mes: "Mar", ingresos: 79400, egresos: 46500, utilidad: 32900 },
    { mes: "Abr", ingresos: 74100, egresos: 48900, utilidad: 25200 },
    { mes: "May", ingresos: 82600, egresos: 47200, utilidad: 35400 },
    { mes: "Jun", ingresos: 76900, egresos: 45800, utilidad: 31100 },
    { mes: "Jul", ingresos: 84200, egresos: 49600, utilidad: 34600 },
    { mes: "Ago", ingresos: 78300, egresos: 46100, utilidad: 32200 },
    { mes: "Sep", ingresos: 73500, egresos: 44900, utilidad: 28600 },
    { mes: "Oct", ingresos: 81400, egresos: 47800, utilidad: 33600 },
    { mes: "Nov", ingresos: 74900, egresos: 43900, utilidad: 31000 },
    { mes: "Dic", ingresos: 69600, egresos: 40200, utilidad: 29400 },
  ],
  2025: [
    { mes: "Ene", ingresos: 58200, egresos: 39400, utilidad: 18800 },
    { mes: "Feb", ingresos: 61500, egresos: 40100, utilidad: 21400 },
    { mes: "Mar", ingresos: 65900, egresos: 41800, utilidad: 24100 },
    { mes: "Abr", ingresos: 63400, egresos: 42300, utilidad: 21100 },
    { mes: "May", ingresos: 69800, egresos: 41900, utilidad: 27900 },
    { mes: "Jun", ingresos: 66200, egresos: 40700, utilidad: 25500 },
    { mes: "Jul", ingresos: 71100, egresos: 43200, utilidad: 27900 },
    { mes: "Ago", ingresos: 68400, egresos: 41500, utilidad: 26900 },
    { mes: "Sep", ingresos: 64700, egresos: 39800, utilidad: 24900 },
    { mes: "Oct", ingresos: 70300, egresos: 41900, utilidad: 28400 },
    { mes: "Nov", ingresos: 67800, egresos: 40300, utilidad: 27500 },
    { mes: "Dic", ingresos: 71100, egresos: 39200, utilidad: 31900 },
  ],
};

export const PERIODOS_DASHBOARD_DEMO = {
  MES_ACTUAL: {
    etiqueta: "Mes actual (Diciembre 2026)",
    ingresos: 69600,
    pendienteCobro: 14850,
    egresosRegistrados: 34150,
    viaticosAprobados: 6050,
    categorias: [
      { categoria: "Compras / Reabastecimiento", total: 18400 },
      { categoria: "Operación", total: 6850 },
      { categoria: "Viáticos aprobados", total: 6050 },
      { categoria: "Renta", total: 4800 },
      { categoria: "Servicios", total: 2450 },
      { categoria: "Mantenimiento", total: 1650 },
    ],
  },
  TRIMESTRE: {
    etiqueta: "Último trimestre (Oct – Dic 2026)",
    ingresos: 225900,
    pendienteCobro: 28400,
    egresosRegistrados: 114750,
    viaticosAprobados: 17150,
    categorias: [
      { categoria: "Compras / Reabastecimiento", total: 61200 },
      { categoria: "Operación", total: 22900 },
      { categoria: "Viáticos aprobados", total: 17150 },
      { categoria: "Renta", total: 14400 },
      { categoria: "Servicios", total: 9850 },
      { categoria: "Mantenimiento", total: 6400 },
    ],
  },
  ANUAL_2026: {
    etiqueta: "Acumulado anual 2026",
    ingresos: 914600,
    pendienteCobro: 41200,
    egresosRegistrados: 486500,
    viaticosAprobados: 62400,
    categorias: [
      { categoria: "Compras / Reabastecimiento", total: 258400 },
      { categoria: "Operación", total: 98200 },
      { categoria: "Viáticos aprobados", total: 62400 },
      { categoria: "Renta", total: 57600 },
      { categoria: "Servicios", total: 41800 },
      { categoria: "Mantenimiento", total: 30500 },
    ],
  },
};

// Catálogo adaptado para el formulario de Ingresos (mismas claves, QR y precios)
export function obtenerCatalogoVentasTT1() {
  return crearInventarioDemo().map((item) => ({
    claveArticulo: item.clave,
    codigoQr: item.codigoQr,
    concepto: item.descripcion,
    unidadMedida: item.unidadMedida,
    precioUnitario: Number(item.precioVenta).toFixed(2),
    tasaIva: "0.16",
  }));
}
