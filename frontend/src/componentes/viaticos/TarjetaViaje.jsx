"use client";

import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  Pencil,
  Users,
  WalletCards,
} from "lucide-react";

import { formatearMoneda } from "@/lib/datosPruebaTT1";
import {
  calcularPermisosViaje,
  calcularResumenViaje,
  formatearFechaCorta,
} from "./reglasViaticos";

export default function TarjetaViaje({
  viaje,
  usuarioActual,
  alAbrir,
  alEditar,
  alExportarPdf,
}) {
  const resumen = calcularResumenViaje(viaje);
  const permisos = calcularPermisosViaje(viaje, usuarioActual);
  const finalizado = viaje.estatus === "FINALIZADO";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => alAbrir(viaje)}
      onKeyDown={(evento) => {
        if (
          evento.target === evento.currentTarget &&
          (evento.key === "Enter" || evento.key === " ")
        ) {
          evento.preventDefault();
          alAbrir(viaje);
        }
      }}
      className={`cursor-pointer overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        finalizado ? "border-emerald-300" : "border-slate-200"
      }`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                finalizado
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {finalizado ? "Finalizado" : "Activo"}
            </span>

            {resumen.gastosPendientes > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-800">
                <Clock3 size={11} />
                {resumen.gastosPendientes} por revisar
              </span>
            )}
          </div>

          <h2 className="line-clamp-2 text-base font-black text-slate-900 sm:text-lg">
            {viaje.nombre}
          </h2>

          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{viaje.destino}</span>
          </p>
        </div>

        <div className="flex shrink-0 gap-1">
          {finalizado && (
            <button
              type="button"
              title="Descargar liquidación PDF"
              aria-label="Descargar liquidación PDF"
              onClick={(evento) => {
                evento.stopPropagation();
                alExportarPdf(viaje);
              }}
              className="rounded-xl p-2 text-emerald-700 hover:bg-emerald-50"
            >
              <FileText size={18} />
            </button>
          )}

          {permisos.editar && (
            <button
              type="button"
              title="Editar viaje"
              aria-label="Editar viaje"
              onClick={(evento) => {
                evento.stopPropagation();
                alEditar(viaje);
              }}
              className="rounded-xl p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-700"
            >
              <Pencil size={17} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs text-slate-600">
        <p className="flex items-center gap-2 font-semibold">
          <CalendarDays size={14} className="shrink-0 text-slate-400" />
          <span>
            {formatearFechaCorta(viaje.fechaInicio)} —{" "}
            {formatearFechaCorta(viaje.fechaFin)}{" "}
            <span className="text-slate-400">({resumen.dias} días)</span>
          </span>
        </p>

        <p className="flex items-start gap-2 font-medium">
          <Users size={14} className="mt-0.5 shrink-0 text-slate-400" />
          <span className="line-clamp-1">
            {(viaje.usuarios ?? []).map((u) => u.nombre).join(", ") ||
              "Sin personal asignado"}
          </span>
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div className="rounded-xl bg-blue-50 p-3">
          <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-blue-700">
            <WalletCards size={12} />
            Presupuesto
          </p>
          <p className="mt-1 text-sm font-black text-blue-950">
            {formatearMoneda(resumen.presupuestoTotal)}
          </p>
        </div>

        <div
          className={`rounded-xl p-3 ${
            resumen.saldo >= 0 ? "bg-emerald-50" : "bg-red-50"
          }`}
        >
          <p
            className={`text-[10px] font-black uppercase tracking-wider ${
              resumen.saldo >= 0 ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {resumen.saldo >= 0 ? "Disponible" : "Excedente"}
          </p>
          <p
            className={`mt-1 text-sm font-black ${
              resumen.saldo >= 0 ? "text-emerald-950" : "text-red-950"
            }`}
          >
            {formatearMoneda(Math.abs(resumen.saldo))}
          </p>
        </div>
      </div>

      {finalizado && (
        <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800">
          <CheckCircle2 size={14} />
          Liquidación cerrada · Aprobado reflejado en egresos (TT2)
        </div>
      )}
    </article>
  );
}
