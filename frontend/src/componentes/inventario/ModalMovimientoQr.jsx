"use client";

import { useState } from "react";
import {
  AlertTriangle,
  MinusCircle,
  PlusCircle,
  QrCode,
  ShoppingCart,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import { calcularMetricasReorden, formatearMoneda } from "@/lib/datosPruebaTT1";
import CodigoQrVisual from "./CodigoQrVisual";

export default function ModalMovimientoQr({
  producto,
  esAdmin,
  alCerrar,
  alRegistrarMovimiento,
  alAbrirReabastecer,
}) {
  const [cantidad, setCantidad] = useState("1");
  const [motivo, setMotivo] = useState("");

  const metricas = calcularMetricasReorden(producto);

  async function aplicar(tipo) {
    const valor = Number(cantidad);

    if (!Number.isInteger(valor) || valor <= 0) {
      await mostrarAdvertencia(
        "Cantidad inválida",
        "Ingresa un número entero mayor que cero.",
      );
      return;
    }

    if (tipo === "SALIDA" && valor > producto.existencia) {
      await mostrarAdvertencia(
        "Existencia insuficiente",
        `Solo hay ${producto.existencia} unidades disponibles.`,
      );
      return;
    }

    alRegistrarMovimiento({
      productoId: producto.id,
      tipo,
      cantidad: valor,
      motivo:
        motivo.trim() ||
        (tipo === "ENTRADA"
          ? "Ajuste manual de entrada por QR"
          : "Salida operativa registrada por QR"),
    });
  }

  return (
    <ModalBase
      titulo={producto.descripcion}
      subtitulo={`${producto.clave} · ${producto.modelo || "Sin modelo"} · ${producto.almacen} (${producto.ubicacion || "Sin ubicación"})`}
      icono={QrCode}
      ancho="lg"
      alCerrar={alCerrar}
    >
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        {/* COLUMNA QR + FICHA */}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
          <CodigoQrVisual codigo={producto.codigoQr} tamano={136} />

          <div className="w-full space-y-1 border-t border-slate-200 pt-3 text-xs">
            <p className="font-bold text-slate-700">{producto.marca}</p>
            <p className="text-slate-500">{producto.categoria}</p>
            <p className="font-black text-brand-700">
              Venta: {formatearMoneda(producto.precioVenta)}
            </p>
          </div>
        </div>

        {/* COLUMNA STOCK + MOVIMIENTO MANUAL */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Existencia actual
              </p>
              <p
                className={`mt-1 text-4xl font-black ${
                  metricas.requiereReabastecer
                    ? "text-red-600"
                    : "text-brand-700"
                }`}
              >
                {producto.existencia}
              </p>
              <p className="text-[11px] font-semibold text-slate-400">
                {producto.unidadMedida}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Punto de Reorden (ROP)
              </p>
              <p className="mt-1 text-4xl font-black text-slate-800">
                {metricas.tieneHistorial ? metricas.puntoReorden : "—"}
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                {metricas.tieneHistorial
                  ? `Demanda: ${metricas.demandaDiaria}/día`
                  : "Recopilando historial"}
              </p>
            </div>
          </div>

          {metricas.requiereReabastecer && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
              <span className="flex items-center gap-1.5 font-bold">
                <AlertTriangle size={15} className="shrink-0 text-red-600" />
                Por debajo del ROP. Sugerido reabastecer:{" "}
                {metricas.cantidadMinimaReabastecer} uds.
              </span>

              {esAdmin && (
                <button
                  type="button"
                  onClick={() => alAbrirReabastecer(producto)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-black uppercase text-white hover:bg-red-700"
                >
                  <ShoppingCart size={13} />
                  Reabastecer
                </button>
              )}
            </div>
          )}

          {!producto.esKit ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-black uppercase tracking-wider text-slate-600">
                Movimiento manual rápido (conteo / almacén)
              </p>

              <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold text-slate-500">
                    Cantidad
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-center text-lg font-black text-slate-900 outline-none focus:border-brand-700"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold text-slate-500">
                    Motivo / referencia
                  </span>
                  <input
                    type="text"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Ej. Ajuste por conteo físico, salida para taller..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-brand-700"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => aplicar("SALIDA")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700"
                >
                  <MinusCircle size={17} />
                  Registrar salida
                </button>

                <button
                  type="button"
                  onClick={() => aplicar("ENTRADA")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-700"
                >
                  <PlusCircle size={17} />
                  Registrar entrada
                </button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs font-semibold text-blue-900">
              Este registro es un Kit (BOM). Su existencia se modifica desde la
              pestaña <strong>Kits / Ensambles</strong> al armar o desarmar
              componentes.
            </p>
          )}
        </div>
      </div>
    </ModalBase>
  );
}
