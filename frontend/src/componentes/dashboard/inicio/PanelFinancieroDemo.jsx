"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  Download,
  ListTodo,
  Plane,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import AvisoPrototipo from "@/componentes/comun/AvisoPrototipo";
import EncabezadoModulo from "@/componentes/comun/EncabezadoModulo";
import TarjetaIndicador from "@/componentes/comun/TarjetaIndicador";
import { mostrarError } from "@/lib/alertas";
import {
  calcularMetricasReorden,
  crearInventarioDemo,
  crearTareasDemo,
  crearViajesDemo,
  EVOLUCION_MENSUAL_DEMO,
  formatearMoneda,
  HISTORICO_ANUAL_DEMO,
  PERIODOS_DASHBOARD_DEMO,
} from "@/lib/datosPruebaTT1";
import GraficaBarrasFinanciera from "./GraficaBarrasFinanciera";

function formatearCorto(valor) {
  const num = Number(valor || 0);
  if (Math.abs(num) >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `$${Math.round(num / 1_000)}k`;
  return `$${num}`;
}

export default function PanelFinancieroDemo({ usuario }) {
  const [anioMensual, setAnioMensual] = useState("2026");
  const [periodoClave, setPeriodoClave] = useState("MES_ACTUAL");
  const [exportando, setExportando] = useState(false);

  const periodo =
    PERIODOS_DASHBOARD_DEMO[periodoClave] ?? PERIODOS_DASHBOARD_DEMO.MES_ACTUAL;

  const egresosTotales = periodo.egresosRegistrados + periodo.viaticosAprobados;
  const utilidad = periodo.ingresos - egresosTotales;
  const margen =
    periodo.ingresos > 0
      ? ((utilidad / periodo.ingresos) * 100).toFixed(1)
      : "0.0";

  const datosPastel = useMemo(() => {
    if (periodo.ingresos === 0 && egresosTotales === 0) {
      return [{ nombre: "Sin movimientos", valor: 1, color: "#cbd5e1" }];
    }

    if (utilidad >= 0) {
      return [
        {
          nombre: "Egresos directos",
          valor: periodo.egresosRegistrados,
          color: "#ef4444",
        },
        {
          nombre: "Viáticos aprobados",
          valor: periodo.viaticosAprobados,
          color: "#f59e0b",
        },
        { nombre: "Utilidad neta", valor: utilidad, color: "#10b981" },
      ].filter((item) => item.valor > 0);
    }

    return [
      { nombre: "Ingresos", valor: periodo.ingresos, color: "#10b981" },
      { nombre: "Déficit", valor: Math.abs(utilidad), color: "#f59e0b" },
    ];
  }, [
    periodo.ingresos,
    periodo.egresosRegistrados,
    periodo.viaticosAprobados,
    egresosTotales,
    utilidad,
  ]);

  const resumenOperativo = useMemo(() => {
    const inventario = crearInventarioDemo();
    const alertasRop = inventario.filter(
      (item) => calcularMetricasReorden(item).requiereReabastecer,
    ).length;

    const tareas = crearTareasDemo(usuario);
    const tareasEnRevision = tareas.filter(
      (item) => item.estado === "REVISION",
    ).length;

    const viajes = crearViajesDemo(usuario);
    const ticketsPendientes = viajes.reduce(
      (suma, viaje) =>
        suma +
        (viaje.gastos ?? []).filter((g) => g.estatus === "PENDIENTE").length,
      0,
    );

    return { alertasRop, tareasEnRevision, ticketsPendientes };
  }, [usuario]);

  async function exportarResumenPdf() {
    setExportando(true);
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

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
      pdf.text("Panel de Indicadores — Resumen Ejecutivo (TT1)", 14, 12);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(
        `Empresa: ${usuario.empresa?.nombre || "Microempresa"} · Periodo: ${periodo.etiqueta}`,
        14,
        19,
      );
      pdf.text(
        "Nota: Datos demostrativos del prototipo TT1 (consolidación real en TT2).",
        14,
        24,
      );

      autoTable(pdf, {
        startY: 35,
        theme: "grid",
        head: [["Indicador", "Monto / Valor"]],
        body: [
          ["Ingresos cobrados", formatearMoneda(periodo.ingresos)],
          ["Pendiente por cobrar", formatearMoneda(periodo.pendienteCobro)],
          ["Egresos registrados", formatearMoneda(periodo.egresosRegistrados)],
          ["Viáticos aprobados", formatearMoneda(periodo.viaticosAprobados)],
          ["Egresos totales", formatearMoneda(egresosTotales)],
          ["Utilidad neta", `${formatearMoneda(utilidad)} (${margen}%)`],
        ],
        headStyles: { fillColor: [29, 78, 216] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });

      autoTable(pdf, {
        startY: pdf.lastAutoTable.finalY + 8,
        theme: "striped",
        head: [["Categoría de egreso", "Total en el periodo"]],
        body: periodo.categorias.map((item) => [
          item.categoria,
          formatearMoneda(item.total),
        ]),
        headStyles: { fillColor: [30, 41, 59] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });

      pdf.save(`resumen_indicadores_${periodoClave.toLowerCase()}.pdf`);
    } catch (error) {
      await mostrarError("No se pudo exportar el PDF", error.message);
    } finally {
      setExportando(false);
    }
  }

  return (
    <div className="mx-auto max-w-[95rem] space-y-6 pb-12">
      <AvisoPrototipo
        modulo="Panel de Indicadores"
        mensaje="Prototipo visual TT1 con gráficas Recharts y métricas de demostración. En TT2 consolidará automáticamente Ingresos, Egresos, Viáticos aprobados y alertas de Inventario desde PostgreSQL."
      />

      <EncabezadoModulo
        icono={TrendingUp}
        titulo="Panel de Indicadores"
        descripcion={`Seguimiento financiero y operativo de ${usuario.empresa?.nombre || "tu microempresa"}.`}
        acciones={
          <>
            <select
              value={periodoClave}
              onChange={(e) => setPeriodoClave(e.target.value)}
              aria-label="Seleccionar periodo"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-brand-700"
            >
              <option value="MES_ACTUAL">Mes actual (Dic 2026)</option>
              <option value="TRIMESTRE">Último trimestre</option>
              <option value="ANUAL_2026">Acumulado anual 2026</option>
            </select>

            <button
              type="button"
              disabled={exportando}
              onClick={exportarResumenPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-xs hover:bg-brand-800 disabled:opacity-50"
            >
              <Download size={15} />
              {exportando ? "Exportando..." : "Reporte PDF"}
            </button>
          </>
        }
      />

      {/* 4 KPIs PRINCIPALES */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaIndicador
          titulo="Ingresos cobrados"
          valor={formatearMoneda(periodo.ingresos)}
          detalle={`Por cobrar: ${formatearMoneda(periodo.pendienteCobro)}`}
          icono={ArrowUpRight}
          tono="verde"
        />

        <TarjetaIndicador
          titulo="Egresos totales"
          valor={formatearMoneda(egresosTotales)}
          detalle={`Incluye ${formatearMoneda(periodo.viaticosAprobados)} de viáticos`}
          icono={ArrowDownRight}
          tono="rojo"
        />

        <TarjetaIndicador
          titulo={utilidad >= 0 ? "Utilidad neta" : "Déficit"}
          valor={formatearMoneda(utilidad)}
          detalle={`Margen operativo: ${margen}%`}
          icono={Banknote}
          tono="azul"
        />

        <TarjetaIndicador
          titulo="Alertas pendientes"
          valor={
            resumenOperativo.alertasRop +
            resumenOperativo.tareasEnRevision +
            resumenOperativo.ticketsPendientes
          }
          detalle={`${resumenOperativo.alertasRop} ROP · ${resumenOperativo.tareasEnRevision} tareas · ${resumenOperativo.ticketsPendientes} viáticos`}
          icono={AlertTriangle}
          tono="ambar"
        />
      </section>

      {/* ACCESOS RAPIDOS OPERATIVOS */}
      <section className="grid gap-4 md:grid-cols-3">
        <Link
          href="/dashboard/inventario"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-white p-4 shadow-xs transition hover:border-red-300 hover:bg-red-50/40"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-2.5 text-red-600">
              <Boxes size={20} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-red-700">
                Inventario · Alertas ROP
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-800">
                {resumenOperativo.alertasRop} artículos por reabastecer
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-red-600"
          />
        </Link>

        <Link
          href="/dashboard/tareas"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-4 shadow-xs transition hover:border-violet-300 hover:bg-violet-50/40"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <ListTodo size={20} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-violet-700">
                Tareas · En revisión
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-800">
                {resumenOperativo.tareasEnRevision} avances esperan validación
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-700"
          />
        </Link>

        <Link
          href="/dashboard/viaticos"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/40"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
              <Plane size={20} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                Viáticos · Comprobantes
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-800">
                {resumenOperativo.ticketsPendientes} tickets por aprobar
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-amber-700"
          />
        </Link>
      </section>

      {/* EVOLUCION MENSUAL CON SELECTOR DE AÑO */}
      <GraficaBarrasFinanciera
        titulo={`Evolución mensual (${anioMensual})`}
        descripcion="Comparativo mensual de ingresos cobrados, egresos consolidados y utilidad."
        datos={EVOLUCION_MENSUAL_DEMO[anioMensual] ?? []}
        claveEjeX="mes"
        controles={
          <select
            value={anioMensual}
            onChange={(e) => setAnioMensual(e.target.value)}
            aria-label="Seleccionar año"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 outline-none focus:border-brand-700"
          >
            <option value="2026">Año 2026</option>
            <option value="2025">Año 2025</option>
          </select>
        }
      />

      {/* DISTRIBUCION FINANCIERA (PIE) + EGRESOS POR CATEGORIA (BAR HORIZONTAL) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-black text-slate-900">
            Distribución financiera · {periodo.etiqueta}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Proporción entre egresos directos, viáticos aprobados y utilidad
            neta.
          </p>

          <div className="relative mt-4 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={datosPastel}
                  dataKey="valor"
                  nameKey="nombre"
                  cx="50%"
                  cy="46%"
                  innerRadius={68}
                  outerRadius={108}
                  paddingAngle={3}
                >
                  {datosPastel.map((segmento) => (
                    <Cell key={segmento.nombre} fill={segmento.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(valor) => formatearMoneda(valor)} />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 text-center">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Margen
              </p>
              <p className="text-xl font-black text-slate-900">{margen}%</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
            <ReceiptText size={18} className="text-violet-700" />
            Egresos por categoría
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Principales rubros de salida en {periodo.etiqueta.toLowerCase()}.
          </p>

          <div className="mt-4 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={periodo.categorias}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatearCorto}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                />
                <YAxis
                  type="category"
                  dataKey="categoria"
                  width={150}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#334155", fontWeight: 700 }}
                />
                <Tooltip formatter={(valor) => formatearMoneda(valor)} />
                <Bar
                  dataKey="total"
                  name="Egreso"
                  fill="#7c3aed"
                  radius={[0, 6, 6, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* EVOLUCION HISTORICA ANUAL */}
      <GraficaBarrasFinanciera
        titulo="Evolución histórica anual"
        descripcion="Comparativo acumulado entre ejercicios anuales."
        datos={HISTORICO_ANUAL_DEMO}
        claveEjeX="anio"
      />
    </div>
  );
}
