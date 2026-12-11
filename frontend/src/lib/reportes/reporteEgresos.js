import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function dinero(valor) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(valor || 0));
}

function fecha(valor) {
  if (!valor) return "-";

  const [anio, mes, dia] = String(valor).slice(0, 10).split("-");

  return `${dia}/${mes}/${anio}`;
}

function describirFiltros(filtros) {
  const textos = [];

  if (filtros.buscar) {
    textos.push(`Búsqueda: ${filtros.buscar}`);
  }

  if (filtros.tipoEgreso) {
    textos.push(`Tipo: ${filtros.tipoEgreso}`);
  }

  if (filtros.categoria) {
    textos.push(`Categoría: ${filtros.categoria}`);
  }

  if (filtros.estadoPago) {
    textos.push(`Pago: ${filtros.estadoPago}`);
  }

  if (filtros.proveedorId) {
    textos.push(`Proveedor ID: ${filtros.proveedorId}`);
  }

  if (filtros.fechaDesde) {
    textos.push(`Desde: ${filtros.fechaDesde}`);
  }

  if (filtros.fechaHasta) {
    textos.push(`Hasta: ${filtros.fechaHasta}`);
  }

  return textos.length ? textos.join(" | ") : "Todos los registros";
}

export function generarReporteEgresos({ registros, resumen, filtros }) {
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "letter",
  });

  const ancho = pdf.internal.pageSize.getWidth();
  const alto = pdf.internal.pageSize.getHeight();

  // ======================================
  // ENCABEZADO
  // ======================================

  pdf.setFillColor(20, 41, 91);
  pdf.rect(0, 0, ancho, 30, "F");

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);

  pdf.text("Reporte de egresos", 12, 12);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);

  pdf.text("Sistema de Gestión para Microempresas", 12, 20);

  pdf.text(`Generado: ${new Date().toLocaleString("es-MX")}`, 12, 26);

  // ======================================
  // RESUMEN
  // ======================================

  pdf.setTextColor(30, 41, 59);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);

  pdf.text("Resumen de egresos", 12, 39);

  autoTable(pdf, {
    startY: 43,
    theme: "grid",

    head: [
      [
        "Total registrado",
        "Pagado",
        "Pendiente",
        "Compras",
        "Gastos operativos",
        "IVA",
      ],
    ],

    body: [
      [
        dinero(resumen.total),
        dinero(resumen.pagado),
        dinero(resumen.pendiente),
        dinero(resumen.compras),
        dinero(resumen.operativos),
        dinero(resumen.iva),
      ],
    ],

    headStyles: {
      fillColor: [29, 78, 216],
    },

    styles: {
      fontSize: 8,
    },

    margin: {
      left: 12,
      right: 12,
    },
  });

  // ======================================
  // FILTROS
  // ======================================

  const y = pdf.lastAutoTable.finalY + 9;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text("Filtros aplicados:", 12, y);

  pdf.setFont("helvetica", "normal");

  const descripcion = pdf.splitTextToSize(
    describirFiltros(filtros),
    ancho - 28,
  );

  pdf.text(descripcion, 12, y + 5);

  const inicioTabla = y + 8 + descripcion.length * 4;

  // ======================================
  // HISTORIAL
  // ======================================

  autoTable(pdf, {
    startY: inicioTabla,
    theme: "striped",

    head: [
      [
        "Folio",
        "Fecha",
        "Proveedor",
        "Tipo",
        "Categoría",
        "Subtotal",
        "IVA",
        "Total",
        "Pago",
        "Operación",
      ],
    ],

    body: registros.map((egreso) => [
      egreso.folio,
      fecha(egreso.fecha),
      egreso.proveedorNombre || "-",

      egreso.tipoEgreso === "COMPRA" ? "Compra" : "Gasto",

      egreso.categoria,
      dinero(egreso.subtotal),
      dinero(egreso.iva),
      dinero(egreso.total),
      egreso.estadoPago,
      egreso.estado,
    ]),

    headStyles: {
      fillColor: [30, 41, 59],
      fontSize: 7,
    },

    styles: {
      fontSize: 7,
      cellPadding: 2,
      overflow: "linebreak",
    },

    columnStyles: {
      2: { cellWidth: 36 },
    },

    margin: {
      left: 12,
      right: 12,
      top: 15,
      bottom: 15,
    },
  });

  // ======================================
  // PAGINACION
  // ======================================

  const paginas = pdf.internal.getNumberOfPages();

  for (let i = 1; i <= paginas; i++) {
    pdf.setPage(i);

    pdf.setTextColor(100, 116, 139);
    pdf.setFontSize(8);

    pdf.text(`Página ${i} de ${paginas}`, ancho - 12, alto - 7, {
      align: "right",
    });
  }

  pdf.save(`egresos_filtrados_${new Date().toISOString().slice(0, 10)}.pdf`);
}
