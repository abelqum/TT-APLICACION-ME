"use client";

import { useState } from "react";
import { ImagePlus, Plus, Send, Trash2 } from "lucide-react";

import { mostrarAdvertencia } from "@/lib/alertas";
import { CATEGORIAS_VIATICOS } from "@/lib/datosPruebaTT1";
import { redondearMonto } from "./reglasViaticos";

function crearFila(fechaPorDefecto) {
  return {
    idTemporal: `${Date.now()}-${Math.random()}`,
    categoria: "",
    descripcion: "",
    monto: "",
    fecha: fechaPorDefecto,
    nombreComprobante: null,
  };
}

export default function FormularioGastosViaje({
  viaje,
  usuarioActual,
  alRegistrarLote,
}) {
  const [filas, setFilas] = useState(() => [crearFila(viaje.fechaInicio)]);

  function cambiarFila(idTemporal, campo, valor) {
    setFilas((actual) =>
      actual.map((fila) =>
        fila.idTemporal === idTemporal ? { ...fila, [campo]: valor } : fila,
      ),
    );
  }

  function seleccionarTicket(idTemporal, archivo) {
    if (!archivo) return;
    cambiarFila(idTemporal, "nombreComprobante", archivo.name);
  }

  async function enviarLote() {
    for (let i = 0; i < filas.length; i += 1) {
      const fila = filas[i];
      const monto = Number(fila.monto);

      if (!fila.categoria || !fila.descripcion.trim()) {
        await mostrarAdvertencia(
          "Gasto incompleto",
          `Completa categoría y descripción en la fila ${i + 1}.`,
        );
        return;
      }

      if (!Number.isFinite(monto) || monto <= 0) {
        await mostrarAdvertencia(
          "Monto inválido",
          `El monto de la fila ${i + 1} debe ser mayor que cero.`,
        );
        return;
      }

      if (
        !fila.fecha ||
        fila.fecha < viaje.fechaInicio ||
        fila.fecha > viaje.fechaFin
      ) {
        await mostrarAdvertencia(
          "Fecha fuera del viaje",
          `La fecha de la fila ${i + 1} debe estar entre ${viaje.fechaInicio} y ${viaje.fechaFin}.`,
        );
        return;
      }
    }

    const nuevosGastos = filas.map((fila, indice) => ({
      id: Date.now() + indice,
      categoria: fila.categoria,
      descripcion: fila.descripcion.trim(),
      monto: redondearMonto(fila.monto),
      fecha: fila.fecha,
      estatus: "PENDIENTE",
      motivoRechazo: null,
      tieneComprobante: Boolean(fila.nombreComprobante),
      nombreComprobante: fila.nombreComprobante,
      creadoPor: {
        id: usuarioActual.id,
        nombre: usuarioActual.nombre,
        correo: usuarioActual.correo,
        rol: usuarioActual.rol,
      },
    }));

    alRegistrarLote(nuevosGastos);
    setFilas([crearFila(viaje.fechaInicio)]);
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-brand-700";

  return (
    <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-800">
            Registrar comprobantes de gasto
          </h3>
          <p className="text-xs text-slate-500">
            Se envían como pendientes hasta que un administrador valide cada
            ticket.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setFilas((actual) => [...actual, crearFila(viaje.fechaInicio)])
          }
          className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-black text-brand-700 hover:bg-blue-50"
        >
          <Plus size={14} />
          Agregar fila
        </button>
      </div>

      <div className="space-y-3">
        {filas.map((fila) => (
          <div
            key={fila.idTemporal}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 md:grid-cols-[120px_1fr_1fr]"
          >
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2 text-center hover:border-brand-400">
              <ImagePlus size={20} className="text-slate-400" />
              <span className="mt-1 line-clamp-2 text-[10px] font-bold text-slate-600">
                {fila.nombreComprobante || "Adjuntar ticket"}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) =>
                  seleccionarTicket(fila.idTemporal, e.target.files?.[0])
                }
              />
            </label>

            <div className="space-y-2">
              <select
                className={campo}
                value={fila.categoria}
                onChange={(e) =>
                  cambiarFila(fila.idTemporal, "categoria", e.target.value)
                }
              >
                <option value="">Selecciona categoría...</option>
                {CATEGORIAS_VIATICOS.map((cat) => (
                  <option key={cat.clave} value={cat.clave}>
                    {cat.etiqueta}
                  </option>
                ))}
              </select>

              <input
                className={campo}
                maxLength={300}
                placeholder="Descripción del consumo o compra"
                value={fila.descripcion}
                onChange={(e) =>
                  cambiarFila(fila.idTemporal, "descripcion", e.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Monto ($)"
                className={campo}
                value={fila.monto}
                onChange={(e) =>
                  cambiarFila(fila.idTemporal, "monto", e.target.value)
                }
              />

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  min={viaje.fechaInicio}
                  max={viaje.fechaFin}
                  className={campo}
                  value={fila.fecha}
                  onChange={(e) =>
                    cambiarFila(fila.idTemporal, "fecha", e.target.value)
                  }
                />

                {filas.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFilas((actual) =>
                        actual.filter(
                          (item) => item.idTemporal !== fila.idTemporal,
                        ),
                      )
                    }
                    aria-label="Quitar fila"
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={enviarLote}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-brand-800"
        >
          <Send size={14} />
          Enviar a revisión
        </button>
      </div>
    </section>
  );
}
