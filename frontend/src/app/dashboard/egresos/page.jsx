"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import {
  WalletCards,
  Plus,
  Search,
  Download,
  Eye,
  Pencil,
  Ban,
} from "lucide-react";

import FormularioEgreso from "@/componentes/egresos/FormularioEgreso";
import { servicioEgresos } from "@/servicios/servicioEgresos";
import { servicioProveedores } from "@/servicios/servicioProveedores";

const FILTROS = {
  buscar: "",
  tipoEgreso: "",
  categoria: "",
  estadoPago: "",
  proveedorId: "",
  fechaDesde: "",
  fechaHasta: "",
};

const CATEGORIAS = [
  "OPERACION",
  "SERVICIOS",
  "RENTA",
  "NOMINA",
  "COMPRAS",
  "MANTENIMIENTO",
  "IMPUESTOS",
  "PUBLICIDAD",
  "TRANSPORTE",
  "OTROS",
];

const RESUMEN = {
  total: 0,
  pagado: 0,
  pendiente: 0,
  compras: 0,
  operativos: 0,
  subtotal: 0,
  iva: 0,
  cantidadRegistros: 0,
};

function dinero(valor) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(valor || 0));
}

function fecha(valor) {
  if (!valor) return "—";

  const [a, m, d] = String(valor).slice(0, 10).split("-");

  return `${d}/${m}/${a}`;
}

export default function PaginaEgresos() {
  const [filtrosEdicion, setFiltrosEdicion] = useState(FILTROS);

  const [filtros, setFiltros] = useState(FILTROS);

  const [pagina, setPagina] = useState(0);
  const [revision, setRevision] = useState(0);

  const [lista, setLista] = useState([]);
  const [resumen, setResumen] = useState(RESUMEN);

  const [totalPaginas, setTotalPaginas] = useState(0);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [proveedores, setProveedores] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [registroEditar, setRegistroEditar] = useState(null);
  const [detalle, setDetalle] = useState(null);

  const [exportando, setExportando] = useState(false);

  // ======================================
  // PROVEEDORES PARA EL FILTRO
  // ======================================

  useEffect(() => {
    servicioProveedores
      .listar()
      .then(setProveedores)
      .catch(() => setProveedores([]));
  }, [revision]);

  // ======================================
  // CONSULTAS DEL HISTORIAL
  // ======================================

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setCargando(true);

      try {
        const [resultado, totales] = await Promise.all([
          servicioEgresos.listar({
            filtros,
            pagina,
            tamano: 20,
            signal: controlador.signal,
          }),

          servicioEgresos.resumen({
            filtros,
            signal: controlador.signal,
          }),
        ]);

        if (controlador.signal.aborted) return;

        setLista(resultado.content || []);
        setTotalPaginas(resultado.totalPages || 0);
        setTotalRegistros(resultado.totalElements || 0);

        setResumen(totales);
        setError("");
      } catch (excepcion) {
        if (controlador.signal.aborted) return;

        setError(excepcion.message);
        setLista([]);
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => controlador.abort();
  }, [filtros, pagina, revision]);

  function actualizarFiltro(nombre, valor) {
    setFiltrosEdicion((actual) => ({
      ...actual,
      [nombre]: valor,
    }));
  }

  function aplicarFiltros(evento) {
    evento.preventDefault();

    if (
      filtrosEdicion.fechaDesde &&
      filtrosEdicion.fechaHasta &&
      filtrosEdicion.fechaDesde > filtrosEdicion.fechaHasta
    ) {
      Swal.fire({
        icon: "warning",
        title: "Periodo inválido",
        text: "La fecha inicial no puede superar la final.",
      });
      return;
    }

    setPagina(0);
    setFiltros({ ...filtrosEdicion });
  }

  function limpiarFiltros() {
    setFiltrosEdicion({ ...FILTROS });
    setFiltros({ ...FILTROS });
    setPagina(0);
  }

  function guardado() {
    setModalAbierto(false);
    setRegistroEditar(null);
    setDetalle(null);
    setPagina(0);
    setRevision((actual) => actual + 1);
  }

  async function verDetalle(id) {
    try {
      const resultado = await servicioEgresos.consultar(id);
      setDetalle(resultado);
    } catch (excepcion) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo consultar",
        text: excepcion.message,
      });
    }
  }

  async function abrirEditor(id) {
    try {
      const resultado = await servicioEgresos.consultar(id);

      if (
        resultado.egreso.estado === "CANCELADO" ||
        resultado.egreso.estadoIntegracionInventario === "APLICADO"
      ) {
        throw new Error("Esta operación no se puede modificar.");
      }

      setRegistroEditar(resultado);
      setModalAbierto(true);
    } catch (excepcion) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo abrir el editor",
        text: excepcion.message,
      });
    }
  }

  async function cancelar(registro) {
    const confirmacion = await Swal.fire({
      icon: "warning",
      title: "¿Cancelar este egreso?",
      text: `${registro.folio} permanecerá en el historial.`,
      showCancelButton: true,
      confirmButtonText: "Sí, cancelar",
      cancelButtonText: "Volver",
      confirmButtonColor: "#b91c1c",
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await servicioEgresos.cancelar(registro.id);

      await Swal.fire({
        icon: "success",
        title: "Egreso cancelado",
        timer: 1300,
        showConfirmButton: false,
      });

      guardado();
    } catch (excepcion) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cancelar",
        text: excepcion.message,
      });
    }
  }

  async function exportarPDF() {
    if (exportando) return;

    setExportando(true);

    try {
      const resultado = await servicioEgresos.reporte({
        filtros,
      });

      if (!resultado.registros?.length) {
        await Swal.fire({
          icon: "info",
          title: "Sin registros",
          text: "No existen egresos con los filtros actuales.",
        });
        return;
      }

      const { generarReporteEgresos } =
        await import("@/lib/reportes/reporteEgresos");

      generarReporteEgresos({
        registros: resultado.registros,
        resumen: resultado.resumen,
        filtros,
      });
    } catch (excepcion) {
      await Swal.fire({
        icon: "error",
        title: "Error al generar PDF",
        text: excepcion.message,
      });
    } finally {
      setExportando(false);
    }
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600";

  const indicadores = [
    ["Total registrado", resumen.total],
    ["Pagos realizados", resumen.pagado],
    ["Cuentas por pagar", resumen.pendiente],
    ["Compras", resumen.compras],
    ["Gastos operativos", resumen.operativos],
    ["IVA incluido", resumen.iva],
  ];

  return (
    <div className="mx-auto max-w-[95rem] space-y-6 pb-12">
      {/* ENCABEZADO */}

      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-900">
            <WalletCards className="text-blue-700" />
            Gestión de Egresos
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Compras, gastos operativos y cuentas por pagar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportarPDF}
            disabled={exportando}
            className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-sm font-bold text-blue-700 disabled:opacity-50"
          >
            <Download size={17} />
            {exportando ? "Generando..." : "Exportar PDF"}
          </button>

          <button
            type="button"
            onClick={() => {
              setRegistroEditar(null);
              setModalAbierto(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
          >
            <Plus size={18} />
            Nuevo egreso
          </button>

          <Link
            href="/dashboard/proveedores"
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700"
          >
            Proveedores
          </Link>
        </div>
      </header>

      {/* INDICADORES */}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {indicadores.map(([titulo, importe]) => (
          <div
            key={titulo}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {titulo}
            </p>

            <p className="mt-3 text-2xl font-black text-slate-900">
              {cargando ? "—" : dinero(importe)}
            </p>
          </div>
        ))}
      </section>

      {/* FILTROS */}

      <form
        onSubmit={aplicarFiltros}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 font-bold text-slate-800">
          <Search size={18} />
          Buscar y filtrar egresos
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            className={`${campo} sm:col-span-2`}
            placeholder="Folio, proveedor o concepto..."
            value={filtrosEdicion.buscar}
            onChange={(e) => actualizarFiltro("buscar", e.target.value)}
          />

          <select
            className={campo}
            value={filtrosEdicion.tipoEgreso}
            onChange={(e) => actualizarFiltro("tipoEgreso", e.target.value)}
          >
            <option value="">Todos los tipos</option>
            <option value="COMPRA">Compras</option>
            <option value="GASTO_OPERATIVO">Gastos operativos</option>
          </select>

          <select
            className={campo}
            value={filtrosEdicion.categoria}
            onChange={(e) => actualizarFiltro("categoria", e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {CATEGORIAS.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            className={campo}
            value={filtrosEdicion.estadoPago}
            onChange={(e) => actualizarFiltro("estadoPago", e.target.value)}
          >
            <option value="">Todos los estados de pago</option>
            <option value="PAGADO">Pagados</option>
            <option value="PENDIENTE">Pendientes</option>
          </select>

          <select
            className={campo}
            value={filtrosEdicion.proveedorId}
            onChange={(e) => actualizarFiltro("proveedorId", e.target.value)}
          >
            <option value="">Todos los proveedores</option>
            {proveedores.map((proveedor) => (
              <option key={proveedor.id} value={proveedor.id}>
                {proveedor.nombre}
              </option>
            ))}
          </select>

          <label className="space-y-1">
            <span className="text-xs text-slate-500">Desde</span>
            <input
              type="date"
              className={campo}
              value={filtrosEdicion.fechaDesde}
              onChange={(e) => actualizarFiltro("fechaDesde", e.target.value)}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-500">Hasta</span>
            <input
              type="date"
              className={campo}
              value={filtrosEdicion.fechaHasta}
              onChange={(e) => actualizarFiltro("fechaHasta", e.target.value)}
            />
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={limpiarFiltros}
            className="rounded-xl border px-4 py-2 text-sm"
          >
            Limpiar
          </button>

          <button
            type="submit"
            className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white"
          >
            Aplicar filtros
          </button>
        </div>
      </form>

      {/* HISTORIAL */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <h2 className="font-bold text-slate-800">Historial de egresos</h2>

          <span className="text-xs text-slate-500">
            {totalRegistros} registros
          </span>
        </div>

        {error && (
          <p role="alert" className="p-5 text-sm text-red-700">
            {error}
          </p>
        )}

        {cargando ? (
          <p className="p-10 text-center text-slate-500">Cargando egresos...</p>
        ) : lista.length === 0 ? (
          <p className="p-10 text-center text-slate-500">
            No existen egresos para los filtros seleccionados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-4">Folio</th>
                  <th className="p-4">Fecha</th>
                  <th className="p-4">Proveedor / Tipo</th>
                  <th className="p-4">Categoría</th>
                  <th className="p-4 text-right">Total</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {lista.map((egreso) => {
                  const editable =
                    egreso.estado !== "CANCELADO" &&
                    egreso.estadoIntegracionInventario !== "APLICADO";

                  return (
                    <tr key={egreso.id} className="hover:bg-slate-50">
                      <td className="p-4 font-bold">{egreso.folio}</td>

                      <td className="p-4">{fecha(egreso.fecha)}</td>

                      <td className="p-4">
                        <p className="font-medium">
                          {egreso.proveedorNombre || "Sin proveedor"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {egreso.tipoEgreso === "COMPRA"
                            ? "Compra"
                            : "Gasto operativo"}
                        </p>
                      </td>

                      <td className="p-4">{egreso.categoria}</td>

                      <td className="p-4 text-right font-bold">
                        {dinero(egreso.total)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            egreso.estado === "CANCELADO"
                              ? "bg-red-100 text-red-700"
                              : egreso.estadoPago === "PAGADO"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {egreso.estado === "CANCELADO"
                            ? "CANCELADO"
                            : egreso.estadoPago}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => verDetalle(egreso.id)}
                            aria-label="Ver detalle"
                            title="Ver detalle"
                            className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"
                          >
                            <Eye size={18} />
                          </button>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => abrirEditor(egreso.id)}
                            aria-label="Editar egreso"
                            title="Editar"
                            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <Pencil size={18} />
                          </button>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => cancelar(egreso)}
                            aria-label="Cancelar egreso"
                            title="Cancelar egreso"
                            className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-30"
                          >
                            <Ban size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <footer className="flex items-center justify-between border-t p-4">
          <button
            type="button"
            disabled={pagina === 0 || cargando}
            onClick={() => setPagina((p) => p - 1)}
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-30"
          >
            Anterior
          </button>

          <span className="text-xs text-slate-500">
            Página {totalPaginas ? pagina + 1 : 0} de {totalPaginas}
          </span>

          <button
            type="button"
            disabled={cargando || pagina + 1 >= totalPaginas}
            onClick={() => setPagina((p) => p + 1)}
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-30"
          >
            Siguiente
          </button>
        </footer>
      </section>

      {/* CONSULTA DEL DESGLOSE */}

      {detalle && (
        <section className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Detalle · {detalle.egreso.folio}</h2>

            <button
              type="button"
              onClick={() => setDetalle(null)}
              className="text-xs text-blue-700 underline"
            >
              Cerrar
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-3 text-left">Concepto</th>
                  <th className="p-3 text-right">Cantidad</th>
                  <th className="p-3 text-right">Precio</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>

              <tbody>
                {detalle.detalles.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">{item.concepto}</td>
                    <td className="p-3 text-right">{item.cantidad}</td>
                    <td className="p-3 text-right">
                      {dinero(item.precioUnitario)}
                    </td>
                    <td className="p-3 text-right">{dinero(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-right text-lg font-black">
            Total: {dinero(detalle.egreso.total)}
          </p>
        </section>
      )}

      {/* FORMULARIO */}

      {modalAbierto && (
        <FormularioEgreso
          registro={registroEditar}
          alCerrar={() => {
            setModalAbierto(false);
            setRegistroEditar(null);
          }}
          alGuardar={guardado}
        />
      )}
    </div>
  );
}
