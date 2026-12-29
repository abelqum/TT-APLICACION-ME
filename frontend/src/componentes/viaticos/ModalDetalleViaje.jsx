"use client";

import Swal from "sweetalert2";
import {
  CheckCircle2,
  FileImage,
  FileText,
  MapPin,
  Trash2,
  X,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { confirmarAccion, mostrarAdvertencia } from "@/lib/alertas";
import { CATEGORIAS_VIATICOS, formatearMoneda } from "@/lib/datosPruebaTT1";
import FormularioGastosViaje from "./FormularioGastosViaje";
import {
  calcularPermisosViaje,
  calcularResumenViaje,
  formatearFechaCorta,
  obtenerEtiquetaCategoriaViatico,
  puedeEliminarGastoViatico,
} from "./reglasViaticos";

export default function ModalDetalleViaje({
  viaje,
  usuarioActual,
  alCerrar,
  alRegistrarGastos,
  alRevisarGasto,
  alEliminarGasto,
  alFinalizarViaje,
  alExportarPdf,
}) {
  const resumen = calcularResumenViaje(viaje);
  const permisos = calcularPermisosViaje(viaje, usuarioActual);
  const gastosAprobados = (viaje.gastos ?? []).filter(
    (item) => item.estatus === "APROBADO",
  );

  async function rechazarConMotivo(gasto) {
    const resultado = await Swal.fire({
      title: "Rechazar comprobante",
      input: "textarea",
      inputLabel: "Motivo del rechazo *",
      inputPlaceholder:
        "Ej. Ticket ilegible o fuera de política de viáticos...",
      showCancelButton: true,
      confirmButtonText: "Rechazar gasto",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
      inputValidator: (valor) =>
        !valor?.trim() ? "Debes indicar el motivo del rechazo." : undefined,
    });

    if (!resultado.isConfirmed) return;

    alRevisarGasto(viaje.id, gasto.id, "RECHAZADO", resultado.value.trim());
  }

  async function confirmarFinalizacion() {
    if (resumen.gastosPendientes > 0) {
      await mostrarAdvertencia(
        "Hay gastos pendientes",
        "Aprueba o rechaza todos los comprobantes antes de cerrar el viaje.",
      );
      return;
    }

    const confirmado = await confirmarAccion({
      titulo: "¿Finalizar viaje y cerrar cuentas?",
      texto:
        "No se podrán registrar nuevos gastos y el total aprobado quedará consolidado como egreso de viáticos.",
      textoConfirmar: "Sí, finalizar",
    });

    if (!confirmado) return;
    alFinalizarViaje(viaje.id);
  }

  return (
    <ModalBase
      titulo={viaje.nombre}
      subtitulo={`${viaje.destino} · ${formatearFechaCorta(viaje.fechaInicio)} al ${formatearFechaCorta(viaje.fechaFin)} (${resumen.dias} días)`}
      icono={MapPin}
      ancho="xxl"
      alCerrar={alCerrar}
      pie={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Personal:{" "}
            {(viaje.usuarios ?? []).map((u) => u.nombre).join(", ") || "—"}
          </span>

          <div className="flex flex-wrap gap-2">
            {viaje.estatus === "FINALIZADO" && (
              <button
                type="button"
                onClick={() => alExportarPdf(viaje)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-slate-700 hover:bg-slate-100"
              >
                <FileText size={15} />
                Liquidación PDF
              </button>
            )}

            {permisos.finalizar && (
              <button
                type="button"
                onClick={confirmarFinalizacion}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-emerald-700"
              >
                <CheckCircle2 size={15} />
                Finalizar viaje
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* RESUMEN FINANCIERO DEL VIAJE */}
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-blue-700">
              Fondo autorizado
            </p>
            <p className="mt-1 text-xl font-black text-blue-950">
              {formatearMoneda(resumen.presupuestoTotal)}
            </p>
          </div>

          <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-violet-700">
              Gastado aprobado
            </p>
            <p className="mt-1 text-xl font-black text-violet-950">
              {formatearMoneda(resumen.gastadoAprobado)}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 ${
              resumen.saldo >= 0
                ? "border-emerald-200 bg-emerald-50"
                : "border-red-200 bg-red-50"
            }`}
          >
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              {resumen.saldo >= 0
                ? "Saldo disponible"
                : "Excedente sobre fondo"}
            </p>
            <p
              className={`mt-1 text-xl font-black ${
                resumen.saldo >= 0 ? "text-emerald-950" : "text-red-900"
              }`}
            >
              {formatearMoneda(resumen.saldo)}
            </p>
          </div>
        </section>

        {/* BARRAS DE PROGRESO POR CATEGORIA */}
        <section>
          <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-600">
            Control de presupuesto por categoría
          </h3>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIAS_VIATICOS.map((categoria) => {
              const autorizado = Number(
                viaje.presupuesto?.[categoria.campo] ?? 0,
              );
              const gastado = gastosAprobados
                .filter((item) => item.categoria === categoria.clave)
                .reduce((total, item) => total + Number(item.monto || 0), 0);

              const disponible = autorizado - gastado;
              const porcentaje =
                autorizado > 0
                  ? Math.min((gastado / autorizado) * 100, 100)
                  : gastado > 0
                    ? 100
                    : 0;

              return (
                <article
                  key={categoria.clave}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-slate-800">
                        {categoria.etiqueta}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatearMoneda(gastado)} /{" "}
                        {formatearMoneda(autorizado)}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-black ${
                        disponible >= 0 ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {formatearMoneda(disponible)}
                    </span>
                  </div>

                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        disponible >= 0 ? "bg-brand-600" : "bg-red-600"
                      }`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* CARGA EN LOTE */}
        {permisos.registrarGastos && (
          <FormularioGastosViaje
            viaje={viaje}
            usuarioActual={usuarioActual}
            alRegistrarLote={(nuevos) => alRegistrarGastos(viaje.id, nuevos)}
          />
        )}

        {/* LISTADO DE GASTOS */}
        <section className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
            Comprobantes registrados ({viaje.gastos?.length ?? 0})
          </h3>

          {!viaje.gastos?.length ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm font-semibold text-slate-400">
              Aún no se han registrado gastos en este viaje.
            </p>
          ) : (
            <div className="space-y-2.5">
              {viaje.gastos.map((gasto) => {
                const puedeBorrar = puedeEliminarGastoViatico(
                  viaje,
                  gasto,
                  usuarioActual,
                );

                return (
                  <article
                    key={gasto.id}
                    className={`rounded-2xl border p-4 ${
                      gasto.estatus === "RECHAZADO"
                        ? "border-red-200 bg-red-50/60"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                          <FileImage size={19} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-black uppercase text-slate-700">
                              {obtenerEtiquetaCategoriaViatico(gasto.categoria)}
                            </span>

                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                                gasto.estatus === "APROBADO"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : gasto.estatus === "RECHAZADO"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {gasto.estatus}
                            </span>

                            {gasto.nombreComprobante && (
                              <span className="truncate text-[11px] font-semibold text-blue-700">
                                · {gasto.nombreComprobante}
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 text-sm font-bold text-slate-900">
                            {gasto.descripcion}
                          </p>

                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {formatearFechaCorta(gasto.fecha)} · Registrado por{" "}
                            {gasto.creadoPor?.nombre || "Usuario"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 md:justify-end">
                        <p
                          className={`text-base font-black ${
                            gasto.estatus === "RECHAZADO"
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {formatearMoneda(gasto.monto)}
                        </p>

                        {permisos.revisarGastos &&
                          gasto.estatus === "PENDIENTE" && (
                            <>
                              <button
                                type="button"
                                title="Aprobar gasto"
                                onClick={() =>
                                  alRevisarGasto(
                                    viaje.id,
                                    gasto.id,
                                    "APROBADO",
                                    null,
                                  )
                                }
                                className="rounded-xl bg-emerald-100 p-2 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                              >
                                <CheckCircle2 size={16} />
                              </button>

                              <button
                                type="button"
                                title="Rechazar gasto"
                                onClick={() => rechazarConMotivo(gasto)}
                                className="rounded-xl bg-red-100 p-2 text-red-700 hover:bg-red-600 hover:text-white"
                              >
                                <X size={16} />
                              </button>
                            </>
                          )}

                        {puedeBorrar && (
                          <button
                            type="button"
                            title="Eliminar gasto"
                            onClick={() => alEliminarGasto(viaje.id, gasto.id)}
                            className="rounded-xl p-2 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {gasto.estatus === "RECHAZADO" && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-white p-3">
                        <p className="text-[10px] font-black uppercase tracking-wider text-red-600">
                          Motivo del rechazo
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-700">
                          {gasto.motivoRechazo || "No especificado"}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </ModalBase>
  );
}
