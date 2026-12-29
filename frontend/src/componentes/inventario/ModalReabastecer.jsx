"use client";

import { useState } from "react";
import {
  Calculator,
  CheckCircle2,
  ReceiptText,
  ShoppingCart,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import {
  calcularMetricasReorden,
  CATALOGOS_INVENTARIO_DEMO,
  formatearMoneda,
} from "@/lib/datosPruebaTT1";

const METODOS_PAGO = [
  { clave: "TRANSFERENCIA", etiqueta: "Transferencia bancaria" },
  { clave: "EFECTIVO", etiqueta: "Efectivo" },
  { clave: "TARJETA_DEBITO", etiqueta: "Tarjeta de débito" },
  { clave: "TARJETA_CREDITO", etiqueta: "Tarjeta de crédito" },
];

export default function ModalReabastecer({
  producto,
  alCerrar,
  alConfirmarReabastecimiento,
}) {
  const metricas = calcularMetricasReorden(producto);
  const minimoSugerido = metricas.cantidadMinimaReabastecer;

  const [cantidad, setCantidad] = useState(String(minimoSugerido));
  const [proveedor, setProveedor] = useState(
    producto.proveedorPreferido || CATALOGOS_INVENTARIO_DEMO.proveedores[0],
  );
  const [costoUnitario, setCostoUnitario] = useState(
    String(producto.ultimoCostoCompra ?? ""),
  );
  const [estadoPago, setEstadoPago] = useState("PAGADO");
  const [metodoPago, setMetodoPago] = useState("TRANSFERENCIA");
  const [numeroFactura, setNumeroFactura] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const cantidadNum = Number(cantidad || 0);
  const costoNum = Number(costoUnitario || 0);
  const totalCompra =
    Number.isFinite(cantidadNum) &&
    Number.isFinite(costoNum) &&
    cantidadNum > 0 &&
    costoNum > 0
      ? Math.round(cantidadNum * costoNum * 100) / 100
      : 0;

  const existenciaResultante =
    Number(producto.existencia || 0) +
    (Number.isFinite(cantidadNum) && cantidadNum > 0 ? cantidadNum : 0);

  async function confirmar(evento) {
    evento.preventDefault();

    if (!Number.isInteger(cantidadNum) || cantidadNum <= 0) {
      await mostrarAdvertencia(
        "Cantidad inválida",
        "Ingresa una cantidad entera mayor que cero.",
      );
      return;
    }

    if (!proveedor) {
      await mostrarAdvertencia(
        "Proveedor requerido",
        "Selecciona a qué proveedor se le comprará el reabastecimiento.",
      );
      return;
    }

    if (!Number.isFinite(costoNum) || costoNum <= 0) {
      await mostrarAdvertencia(
        "Costo inválido",
        "Captura el costo unitario de compra (con IVA incluido).",
      );
      return;
    }

    alConfirmarReabastecimiento({
      productoId: producto.id,
      clave: producto.clave,
      descripcion: producto.descripcion,
      cantidad: cantidadNum,
      proveedor,
      costoUnitario: costoNum,
      total: totalCompra,
      estadoPago,
      metodoPago: estadoPago === "PAGADO" ? metodoPago : null,
      numeroFactura: numeroFactura.trim() || null,
      observaciones: observaciones.trim() || null,
    });
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-brand-700";

  return (
    <ModalBase
      titulo="Reabastecer producto y generar egreso"
      subtitulo={`${producto.clave} · ${producto.descripcion}`}
      icono={ShoppingCart}
      ancho="lg"
      alCerrar={alCerrar}
      pie={
        <>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-slate-600 hover:bg-slate-100"
          >
            Cancelar
          </button>

          <button
            type="submit"
            form="formulario-reabastecer-tt1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-emerald-700"
          >
            <CheckCircle2 size={15} />
            Confirmar compra y reabastecer
          </button>
        </>
      }
    >
      <form
        id="formulario-reabastecer-tt1"
        onSubmit={confirmar}
        className="space-y-5"
      >
        {/* DIAGNOSTICO ROP */}
        <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-blue-900">
            <Calculator size={15} />
            Cálculo automático por historial (Punto de Reorden)
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                Stock actual
              </p>
              <p className="text-lg font-black text-red-600">
                {producto.existencia}
              </p>
            </div>

            <div className="rounded-xl bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                ROP calculado
              </p>
              <p className="text-lg font-black text-slate-900">
                {metricas.puntoReorden}
              </p>
            </div>

            <div className="rounded-xl bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                Mínimo sugerido
              </p>
              <p className="text-lg font-black text-brand-700">
                {minimoSugerido} uds.
              </p>
            </div>

            <div className="rounded-xl bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                Stock final
              </p>
              <p className="text-lg font-black text-emerald-700">
                {existenciaResultante}
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-blue-900">
            Fórmula aplicada: ROP = ⌈({metricas.demandaDiaria} uds/día ×{" "}
            {producto.tiempoEntregaDias} días de entrega) +{" "}
            {producto.stockSeguridad} stock de seguridad⌉ ={" "}
            <strong>{metricas.puntoReorden}</strong> (basado en{" "}
            {producto.unidadesVendidasHistorial} uds vendidas en{" "}
            {producto.diasHistorial} días).
          </p>
        </section>

        {/* DATOS DE COMPRA */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Cantidad a comprar (mínimo sugerido: {minimoSugerido}) *
            </span>
            <input
              type="number"
              min="1"
              step="1"
              className={campo}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
            {cantidadNum > 0 && cantidadNum < minimoSugerido && (
              <p className="mt-1 text-[11px] font-semibold text-amber-700">
                Nota: estás pidiendo menos del mínimo sugerido por el ROP.
              </p>
            )}
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Costo unitario de compra (con IVA) *
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                $
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className={`${campo} pl-7`}
                value={costoUnitario}
                onChange={(e) => setCostoUnitario(e.target.value)}
              />
            </div>
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Proveedor *
            </span>
            <select
              className={campo}
              value={proveedor}
              onChange={(e) => setProveedor(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.proveedores.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Estado del pago del egreso
            </span>
            <select
              className={campo}
              value={estadoPago}
              onChange={(e) => setEstadoPago(e.target.value)}
            >
              <option value="PAGADO">Pagado</option>
              <option value="PENDIENTE">Pendiente (cuenta por pagar)</option>
            </select>
          </label>

          {estadoPago === "PAGADO" && (
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-600">
                Método de pago
              </span>
              <select
                className={campo}
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
              >
                {METODOS_PAGO.map((m) => (
                  <option key={m.clave} value={m.clave}>
                    {m.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Número de factura / nota (opcional)
            </span>
            <input
              className={campo}
              value={numeroFactura}
              onChange={(e) => setNumeroFactura(e.target.value)}
              placeholder="Ej. FAC-PROV-2026-041"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Observaciones
            </span>
            <input
              className={campo}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Referencia de pedido o entrega"
            />
          </label>
        </div>

        {/* AVISO DE INTEGRACION AUTOMATICA CON EGRESOS */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-2.5">
            <ReceiptText
              size={20}
              className="mt-0.5 shrink-0 text-emerald-700"
            />
            <div className="text-xs text-emerald-950">
              <p className="font-black">
                Integración automática: Inventario → Egresos
              </p>
              <p className="mt-0.5">
                Al confirmar, se sumarán <strong>+{cantidadNum || 0}</strong>{" "}
                unidades al stock y se generará automáticamente un{" "}
                <strong>Egreso de tipo COMPRA</strong> con categoría{" "}
                <strong>COMPRAS</strong>.
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-black uppercase text-emerald-700">
              Total del egreso
            </p>
            <p className="text-2xl font-black text-emerald-950">
              {formatearMoneda(totalCompra)}
            </p>
          </div>
        </section>
      </form>
    </ModalBase>
  );
}
