import { CATEGORIAS_VIATICOS, formatearMoneda } from "@/lib/datosPruebaTT1";

export function redondearMonto(valor) {
  return Math.round((Number(valor || 0) + Number.EPSILON) * 100) / 100;
}

export function calcularDiasViaje(fechaInicio, fechaFin) {
  if (!fechaInicio || !fechaFin) return 0;

  const inicio = new Date(`${fechaInicio}T00:00:00`);
  const fin = new Date(`${fechaFin}T00:00:00`);

  if (
    Number.isNaN(inicio.getTime()) ||
    Number.isNaN(fin.getTime()) ||
    fin < inicio
  ) {
    return 0;
  }

  return Math.floor((fin.getTime() - inicio.getTime()) / 86_400_000) + 1;
}

export function calcularPresupuestoTotal(presupuesto = {}) {
  return redondearMonto(
    CATEGORIAS_VIATICOS.reduce(
      (acumulado, categoria) =>
        acumulado + Number(presupuesto[categoria.campo] || 0),
      0,
    ),
  );
}

export function obtenerEtiquetaCategoriaViatico(clave) {
  return (
    CATEGORIAS_VIATICOS.find((item) => item.clave === clave)?.etiqueta ??
    clave ??
    "Sin categoría"
  );
}

export function calcularResumenViaje(viaje) {
  const presupuestoTotal = calcularPresupuestoTotal(viaje.presupuesto);
  const gastos = viaje.gastos ?? [];

  let gastadoAprobado = 0;
  let gastosPendientes = 0;
  let gastosAprobados = 0;
  let gastosRechazados = 0;

  for (const gasto of gastos) {
    if (gasto.estatus === "APROBADO") {
      gastosAprobados += 1;
      gastadoAprobado += Number(gasto.monto || 0);
    } else if (gasto.estatus === "PENDIENTE") {
      gastosPendientes += 1;
    } else if (gasto.estatus === "RECHAZADO") {
      gastosRechazados += 1;
    }
  }

  gastadoAprobado = redondearMonto(gastadoAprobado);
  const saldo = redondearMonto(presupuestoTotal - gastadoAprobado);

  return {
    dias: calcularDiasViaje(viaje.fechaInicio, viaje.fechaFin),
    presupuestoTotal,
    gastadoAprobado,
    saldo,
    gastosPendientes,
    gastosAprobados,
    gastosRechazados,
  };
}

export function calcularPermisosViaje(viaje, usuario) {
  const esAdmin = usuario?.rol === "ADMIN";
  const activo = viaje.estatus === "ACTIVO";
  const estaAsignado = (viaje.usuarios ?? []).some(
    (persona) => String(persona.id) === String(usuario?.id),
  );

  return {
    editar: esAdmin && activo,
    eliminar: esAdmin && activo,
    registrarGastos: activo && (esAdmin || estaAsignado),
    revisarGastos: esAdmin && activo,
    finalizar: esAdmin && activo,
  };
}

export function puedeEliminarGastoViatico(viaje, gasto, usuario) {
  if (viaje.estatus !== "ACTIVO" || gasto.estatus === "APROBADO") {
    return false;
  }

  const esAdmin = usuario?.rol === "ADMIN";
  const esPropio = String(gasto.creadoPor?.id) === String(usuario?.id);

  return esAdmin || esPropio;
}

export function formatearFechaCorta(fechaIso) {
  if (!fechaIso) return "—";
  const valor = new Date(`${String(fechaIso).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(valor.getTime())) return "—";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(valor);
}

export async function exportarLiquidacionViajePdf(viaje) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const resumen = calcularResumenViaje(viaje);
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "letter",
  });
  const ancho = pdf.internal.pageSize.getWidth();

  pdf.setFillColor(23, 37, 84);
  pdf.rect(0, 0, ancho, 28, "F");

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text("Liquidación de Viáticos (Prototipo TT1)", 14, 12);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(`${viaje.nombre} · ${viaje.destino}`, 14, 19);
  pdf.text(
    `Periodo: ${viaje.fechaInicio} al ${viaje.fechaFin} (${resumen.dias} días) · Estatus: ${viaje.estatus}`,
    14,
    24,
  );

  autoTable(pdf, {
    startY: 35,
    theme: "grid",
    head: [
      ["Fondo autorizado", "Gastado aprobado", "Saldo", "Personal asignado"],
    ],
    body: [
      [
        formatearMoneda(resumen.presupuestoTotal),
        formatearMoneda(resumen.gastadoAprobado),
        formatearMoneda(resumen.saldo),
        (viaje.usuarios ?? []).map((u) => u.nombre).join(", ") || "—",
      ],
    ],
    headStyles: { fillColor: [29, 78, 216] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  autoTable(pdf, {
    startY: pdf.lastAutoTable.finalY + 8,
    theme: "striped",
    head: [["Fecha", "Categoría", "Descripción", "Estatus", "Monto"]],
    body: (viaje.gastos ?? []).map((gasto) => [
      gasto.fecha,
      obtenerEtiquetaCategoriaViatico(gasto.categoria),
      gasto.descripcion,
      gasto.estatus,
      formatearMoneda(gasto.monto),
    ]),
    headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  pdf.save(`liquidacion_viatico_${viaje.id}.pdf`);
}
