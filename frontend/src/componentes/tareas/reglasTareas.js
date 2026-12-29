export const ESTADOS_TAREA = [
  { id: "PENDIENTE", nombre: "Por hacer" },
  { id: "EN_PROGRESO", nombre: "En progreso" },
  { id: "REVISION", nombre: "En revisión" },
  { id: "COMPLETADA", nombre: "Completada" },
];

export const PRIORIDADES_TAREA = [
  {
    id: "URGENTE_IMPORTANTE",
    nombre: "Urgente e importante",
    accion: "Hacer ahora",
    descripcion: "Tareas críticas que deben atenderse inmediatamente.",
    punto: "bg-red-500",
    etiqueta: "border-red-200 bg-red-50 text-red-700",
    encabezado: "bg-red-50 text-red-700",
    celda: "bg-red-50/40",
    bordeActivo: "border-red-400 bg-red-100/70",
  },
  {
    id: "IMPORTANTE_NO_URGENTE",
    nombre: "Importante no urgente",
    accion: "Programar",
    descripcion: "Tareas importantes que aportan valor a largo plazo.",
    punto: "bg-orange-400",
    etiqueta: "border-orange-200 bg-orange-50 text-orange-700",
    encabezado: "bg-orange-50 text-orange-700",
    celda: "bg-orange-50/40",
    bordeActivo: "border-orange-400 bg-orange-100/70",
  },
  {
    id: "URGENTE_NO_IMPORTANTE",
    nombre: "Urgente no importante",
    accion: "Delegar",
    descripcion: "Tareas urgentes que pueden ser delegadas.",
    punto: "bg-blue-500",
    etiqueta: "border-blue-200 bg-blue-50 text-blue-700",
    encabezado: "bg-blue-50 text-blue-700",
    celda: "bg-blue-50/40",
    bordeActivo: "border-blue-400 bg-blue-100/70",
  },
  {
    id: "NO_URGENTE_NO_IMPORTANTE",
    nombre: "No urgente no importante",
    accion: "Eliminar o postergar",
    descripcion: "Tareas de bajo impacto que pueden posponerse.",
    punto: "bg-emerald-500",
    etiqueta: "border-emerald-200 bg-emerald-50 text-emerald-700",
    encabezado: "bg-emerald-50 text-emerald-700",
    celda: "bg-emerald-50/40",
    bordeActivo: "border-emerald-400 bg-emerald-100/70",
  },
];

export function obtenerPrioridad(id) {
  return (
    PRIORIDADES_TAREA.find((item) => item.id === id) ?? PRIORIDADES_TAREA[1]
  );
}

export function obtenerNombreEstado(id) {
  return ESTADOS_TAREA.find((item) => item.id === id)?.nombre ?? id;
}

// Reglas de negocio TT1/TT2:
// - Tanto ADMIN como EMPLEADO pueden crear y asignar tareas (comunicacion interna).
// - El responsable asignado (o ADMIN) avanza: Por hacer -> En progreso -> En revision.
// - UNICAMENTE ADMIN aprueba (Completada) o declina con retroalimentacion.
export function calcularPermisosTarea(tarea, usuario) {
  const esAdmin = usuario?.rol === "ADMIN";
  const esCreador = String(tarea.creador?.id) === String(usuario?.id);
  const estaAsignado = (tarea.asignados ?? []).some(
    (persona) => String(persona.id) === String(usuario?.id),
  );

  const esEjecutor = esAdmin || estaAsignado;
  const noCompletada = tarea.estado !== "COMPLETADA";

  const estadosPermitidos = [];

  if (tarea.estado === "PENDIENTE" && esEjecutor) {
    estadosPermitidos.push("EN_PROGRESO");
  }

  if (tarea.estado === "EN_PROGRESO" && esEjecutor) {
    estadosPermitidos.push("PENDIENTE", "REVISION");
  }

  if (tarea.estado === "REVISION" && esAdmin) {
    estadosPermitidos.push("COMPLETADA");
  }

  return {
    editar:
      noCompletada && (esAdmin || (esCreador && tarea.estado === "PENDIENTE")),
    eliminar: esAdmin || (esCreador && tarea.estado === "PENDIENTE"),
    cambiarPrioridad:
      noCompletada && (esAdmin || (esCreador && tarea.estado === "PENDIENTE")),
    subirEvidencias: noCompletada && esEjecutor,
    retroalimentar: tarea.estado === "REVISION" && esAdmin,
    aprobar: tarea.estado === "REVISION" && esAdmin,
    estadosPermitidos,
  };
}
