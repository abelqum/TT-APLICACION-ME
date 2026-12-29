"use client";

import { useState } from "react";
import {
  PackageMinus,
  PackagePlus,
  Plus,
  Save,
  Trash2,
  Wrench,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import { formatearMoneda } from "@/lib/datosPruebaTT1";

export default function SeccionKitsInventario({
  productos,
  esAdmin,
  alArmarKit,
  alDesarmarKit,
  alCrearKit,
}) {
  const [modalNuevoKit, setModalNuevoKit] = useState(false);
  const [clave, setClave] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [precioVenta, setPrecioVenta] = useState("");
  const [componentes, setComponentes] = useState([
    { productoId: "", cantidadNecesaria: "1" },
  ]);

  const kits = productos.filter((p) => p.esKit);
  const simples = productos.filter((p) => !p.esKit);

  function obtenerProducto(id) {
    return productos.find((p) => Number(p.id) === Number(id));
  }

  function calcularMaxArmables(kit) {
    if (!kit.componentes?.length) return 0;

    return Math.min(
      ...kit.componentes.map((comp) => {
        const item = obtenerProducto(comp.productoId);
        if (!item || comp.cantidadNecesaria <= 0) return 0;
        return Math.floor(item.existencia / comp.cantidadNecesaria);
      }),
    );
  }

  function cambiarComponente(indice, campo, valor) {
    setComponentes((actual) =>
      actual.map((comp, i) =>
        i === indice ? { ...comp, [campo]: valor } : comp,
      ),
    );
  }

  async function guardarNuevoKit(evento) {
    evento.preventDefault();

    if (!clave.trim() || !descripcion.trim() || Number(precioVenta) <= 0) {
      await mostrarAdvertencia(
        "Datos incompletos",
        "Captura clave, nombre del kit y un precio de venta mayor que cero.",
      );
      return;
    }

    const validos = componentes
      .filter((c) => c.productoId && Number(c.cantidadNecesaria) > 0)
      .map((c) => ({
        productoId: Number(c.productoId),
        cantidadNecesaria: Math.floor(Number(c.cantidadNecesaria)),
      }));

    const unicos = new Set(validos.map((c) => c.productoId));

    if (!validos.length || unicos.size !== validos.length) {
      await mostrarAdvertencia(
        "Componentes inválidos",
        "Agrega al menos un componente sin repetir productos.",
      );
      return;
    }

    const costoCalculado = validos.reduce((suma, comp) => {
      const item = obtenerProducto(comp.productoId);
      return (
        suma + Number(item?.ultimoCostoCompra || 0) * comp.cantidadNecesaria
      );
    }, 0);

    const claveLimpia = clave.trim().toUpperCase();

    alCrearKit({
      clave: claveLimpia,
      codigoQr: `INV-EMP1-${claveLimpia}`,
      descripcion: descripcion.trim(),
      modelo: "BOM-KIT",
      categoria: "Kits de instalación",
      marca: "Ensamble interno",
      medida: "Ensamble completo",
      unidadMedida: "KIT",
      proveedorPreferido: "Ensamble interno",
      almacen: "Zona de Kits",
      ubicacion: "Rack Kits",
      ultimoCostoCompra: costoCalculado,
      precioVenta: Number(precioVenta),
      existencia: 0,
      diasHistorial: 0,
      unidadesVendidasHistorial: 0,
      tiempoEntregaDias: 0,
      stockSeguridad: 0,
      esKit: true,
      componentes: validos,
    });

    setModalNuevoKit(false);
    setClave("");
    setDescripcion("");
    setPrecioVenta("");
    setComponentes([{ productoId: "", cantidadNecesaria: "1" }]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
            Listas de Materiales (BOM) · Armado y Desarmado
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Al armar un kit se descuentan sus componentes automáticamente; al
            desarmar se reintegran al almacén.
          </p>
        </div>

        {esAdmin && (
          <button
            type="button"
            onClick={() => setModalNuevoKit(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
          >
            <Plus size={15} />
            Definir nuevo kit
          </button>
        )}
      </div>

      {kits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Wrench size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-500">
            No hay kits definidos todavía.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {kits.map((kit) => {
            const maxArmables = calcularMaxArmables(kit);

            return (
              <article
                key={kit.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded bg-brand-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                        KIT · {kit.clave}
                      </span>
                      <h3 className="mt-2 text-base font-black text-slate-900">
                        {kit.descripcion}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">
                        Venta: {formatearMoneda(kit.precioVenta)} · Ubicación:{" "}
                        {kit.ubicacion}
                      </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 px-3.5 py-2 text-center">
                      <p className="text-[10px] font-black uppercase text-blue-700">
                        Armados
                      </p>
                      <p className="text-2xl font-black text-blue-950">
                        {kit.existencia}
                      </p>
                    </div>
                  </div>

                  {/* RECETA BOM */}
                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Componentes requeridos (BOM)
                    </p>

                    {kit.componentes.map((comp) => {
                      const item = obtenerProducto(comp.productoId);
                      const alcanza =
                        (item?.existencia ?? 0) >= comp.cantidadNecesaria;

                      return (
                        <div
                          key={comp.productoId}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                        >
                          <span className="truncate font-semibold text-slate-700">
                            {item?.descripcion || `ID ${comp.productoId}`}
                          </span>

                          <span
                            className={`shrink-0 font-black ${
                              alcanza ? "text-emerald-700" : "text-red-600"
                            }`}
                          >
                            Req: {comp.cantidadNecesaria} · Disp:{" "}
                            {item?.existencia ?? 0}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs font-bold text-slate-500">
                    Máximo armable hoy:{" "}
                    <strong className="text-slate-800">{maxArmables}</strong>
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={kit.existencia <= 0}
                      onClick={() => alDesarmarKit(kit)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3.5 py-2 text-xs font-black uppercase text-orange-800 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <PackageMinus size={15} />
                      Desarmar (-1)
                    </button>

                    <button
                      type="button"
                      disabled={maxArmables <= 0}
                      onClick={() => alArmarKit(kit)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black uppercase text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <PackagePlus size={15} />
                      Armar (+1)
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* MODAL NUEVO KIT */}
      {modalNuevoKit && (
        <ModalBase
          titulo="Definir nuevo kit (Lista de Materiales / BOM)"
          subtitulo="Combina artículos existentes del inventario en un producto compuesto."
          icono={Wrench}
          ancho="lg"
          alCerrar={() => setModalNuevoKit(false)}
          pie={
            <>
              <button
                type="button"
                onClick={() => setModalNuevoKit(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="formulario-kit-tt1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
              >
                <Save size={15} />
                Guardar kit
              </button>
            </>
          }
        >
          <form
            id="formulario-kit-tt1"
            onSubmit={guardarNuevoKit}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-600">
                  Clave del kit *
                </span>
                <input
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder="Ej. KIT-MANT-02"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-brand-700"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-slate-600">
                  Nombre del kit *
                </span>
                <input
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Ej. Kit básico de manguera y conexiones"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-700"
                />
              </label>
            </div>

            <label className="block sm:w-56">
              <span className="mb-1 block text-xs font-bold text-slate-600">
                Precio de venta del kit ($) *
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-700"
              />
            </label>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-600">
                  Componentes del kit
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setComponentes((actual) => [
                      ...actual,
                      { productoId: "", cantidadNecesaria: "1" },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-black text-brand-700"
                >
                  <Plus size={13} />
                  Agregar componente
                </button>
              </div>

              {componentes.map((comp, indice) => (
                <div key={indice} className="flex items-center gap-2">
                  <select
                    value={comp.productoId}
                    onChange={(e) =>
                      cambiarComponente(indice, "productoId", e.target.value)
                    }
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-brand-700"
                  >
                    <option value="">Selecciona un artículo...</option>
                    {simples.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.clave} — {item.descripcion} (Stock:{" "}
                        {item.existencia})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={comp.cantidadNecesaria}
                    onChange={(e) =>
                      cambiarComponente(
                        indice,
                        "cantidadNecesaria",
                        e.target.value,
                      )
                    }
                    className="w-20 rounded-xl border border-slate-300 px-2 py-2 text-center text-xs font-black outline-none"
                  />

                  {componentes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setComponentes((actual) =>
                          actual.filter((_, i) => i !== indice),
                        )
                      }
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </form>
        </ModalBase>
      )}
    </div>
  );
}
