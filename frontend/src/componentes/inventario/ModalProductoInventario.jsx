"use client";

import { useState } from "react";
import { PackagePlus, Save } from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import { CATALOGOS_INVENTARIO_DEMO } from "@/lib/datosPruebaTT1";

export default function ModalProductoInventario({
  producto = null,
  alCerrar,
  alGuardar,
}) {
  const editando = Boolean(producto?.id);

  const [clave, setClave] = useState(producto?.clave ?? "");
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? "");
  const [modelo, setModelo] = useState(producto?.modelo ?? "");
  const [categoria, setCategoria] = useState(
    producto?.categoria ?? CATALOGOS_INVENTARIO_DEMO.categorias[0],
  );
  const [marca, setMarca] = useState(
    producto?.marca ?? CATALOGOS_INVENTARIO_DEMO.marcas[0],
  );
  const [medida, setMedida] = useState(producto?.medida ?? "");
  const [unidadMedida, setUnidadMedida] = useState(
    producto?.unidadMedida ?? "PIEZA",
  );
  const [proveedorPreferido, setProveedorPreferido] = useState(
    producto?.proveedorPreferido ?? CATALOGOS_INVENTARIO_DEMO.proveedores[0],
  );
  const [almacen, setAlmacen] = useState(
    producto?.almacen ?? CATALOGOS_INVENTARIO_DEMO.almacenes[0],
  );
  const [ubicacion, setUbicacion] = useState(producto?.ubicacion ?? "");
  const [ultimoCostoCompra, setUltimoCostoCompra] = useState(
    String(producto?.ultimoCostoCompra ?? ""),
  );
  const [precioVenta, setPrecioVenta] = useState(
    String(producto?.precioVenta ?? ""),
  );
  const [existencia, setExistencia] = useState(
    String(producto?.existencia ?? "0"),
  );
  const [tiempoEntregaDias, setTiempoEntregaDias] = useState(
    String(producto?.tiempoEntregaDias ?? "4"),
  );
  const [stockSeguridad, setStockSeguridad] = useState(
    String(producto?.stockSeguridad ?? "3"),
  );

  async function enviar(evento) {
    evento.preventDefault();

    if (!clave.trim() || !descripcion.trim()) {
      await mostrarAdvertencia(
        "Campos obligatorios",
        "Captura la clave (SKU) y la descripción del artículo.",
      );
      return;
    }

    const costo = Number(ultimoCostoCompra || 0);
    const precio = Number(precioVenta || 0);
    const stock = Number(existencia || 0);
    const entrega = Number(tiempoEntregaDias || 0);
    const seguridad = Number(stockSeguridad || 0);

    if (costo < 0 || precio <= 0 || stock < 0 || entrega < 0 || seguridad < 0) {
      await mostrarAdvertencia(
        "Valores inválidos",
        "Verifica que precios, existencias y parámetros de ROP no sean negativos.",
      );
      return;
    }

    const claveLimpia = clave.trim().toUpperCase();

    alGuardar({
      clave: claveLimpia,
      codigoQr: producto?.codigoQr || `INV-EMP1-${claveLimpia}`,
      descripcion: descripcion.trim(),
      modelo: modelo.trim(),
      categoria,
      marca,
      medida: medida.trim() || "Estándar",
      unidadMedida,
      proveedorPreferido,
      almacen,
      ubicacion: ubicacion.trim() || "Sin asignar",
      ultimoCostoCompra: costo,
      precioVenta: precio,
      existencia: editando ? producto.existencia : Math.floor(stock),
      tiempoEntregaDias: Math.floor(entrega),
      stockSeguridad: Math.floor(seguridad),
      diasHistorial: producto?.diasHistorial ?? 0,
      unidadesVendidasHistorial: producto?.unidadesVendidasHistorial ?? 0,
      esKit: false,
      componentes: [],
    });
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-brand-700";

  return (
    <ModalBase
      titulo={editando ? "Editar artículo" : "Nuevo artículo de inventario"}
      subtitulo="El código QR se genera automáticamente y el ROP se calculará al acumular historial de salidas."
      icono={PackagePlus}
      ancho="xl"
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
            form="formulario-producto-tt1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
          >
            <Save size={15} />
            {editando ? "Guardar cambios" : "Registrar artículo"}
          </button>
        </>
      }
    >
      <form
        id="formulario-producto-tt1"
        onSubmit={enviar}
        className="space-y-5"
      >
        <section className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Clave / SKU *
            </span>
            <input
              className={`${campo} font-mono uppercase`}
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="Ej. BOM-502"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Descripción *
            </span>
            <input
              className={campo}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. Carrete retráctil para manguera de aire 15 m"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Modelo
            </span>
            <input
              className={campo}
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
              placeholder="Ej. CR-15A"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Categoría
            </span>
            <select
              className={campo}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Marca
            </span>
            <select
              className={campo}
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.marcas.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Medida / presentación
            </span>
            <input
              className={campo}
              value={medida}
              onChange={(e) => setMedida(e.target.value)}
              placeholder='Ej. 1/2" NPT'
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Unidad de medida
            </span>
            <select
              className={campo}
              value={unidadMedida}
              onChange={(e) => setUnidadMedida(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.unidadesMedida.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Proveedor preferido
            </span>
            <select
              className={campo}
              value={proveedorPreferido}
              onChange={(e) => setProveedorPreferido(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.proveedores.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Almacén
            </span>
            <select
              className={campo}
              value={almacen}
              onChange={(e) => setAlmacen(e.target.value)}
            >
              {CATALOGOS_INVENTARIO_DEMO.almacenes.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Ubicación / estante
            </span>
            <input
              className={campo}
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              placeholder="Ej. Estante B-03"
            />
          </label>
        </section>

        {/* COSTOS Y PARAMETROS ROP */}
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">
            Valoración y parámetros para Punto de Reorden (ROP)
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold text-slate-600">
                Costo compra ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                className={campo}
                value={ultimoCostoCompra}
                onChange={(e) => setUltimoCostoCompra(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-bold text-slate-600">
                Precio venta ($) *
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className={campo}
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
              />
            </label>

            {!editando && (
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  Existencia inicial
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={campo}
                  value={existencia}
                  onChange={(e) => setExistencia(e.target.value)}
                />
              </label>
            )}

            <label className="block">
              <span className="mb-1 block text-[11px] font-bold text-slate-600">
                Entrega proveedor (días)
              </span>
              <input
                type="number"
                min="0"
                step="1"
                className={campo}
                value={tiempoEntregaDias}
                onChange={(e) => setTiempoEntregaDias(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-bold text-slate-600">
                Stock de seguridad
              </span>
              <input
                type="number"
                min="0"
                step="1"
                className={campo}
                value={stockSeguridad}
                onChange={(e) => setStockSeguridad(e.target.value)}
              />
            </label>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            La demanda promedio diaria NO se captura a mano: el sistema la
            calcula a partir del historial de salidas y ventas registradas.
          </p>
        </section>
      </form>
    </ModalBase>
  );
}
