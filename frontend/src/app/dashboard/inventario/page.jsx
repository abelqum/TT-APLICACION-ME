"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock3,
  DollarSign,
  Edit2,
  History,
  Plus,
  QrCode,
  ReceiptText,
  ScanLine,
  Search,
  ShoppingCart,
  Wrench,
} from "lucide-react";

import AvisoPrototipo from "@/componentes/comun/AvisoPrototipo";
import EncabezadoModulo from "@/componentes/comun/EncabezadoModulo";
import TarjetaIndicador from "@/componentes/comun/TarjetaIndicador";

import ModalMovimientoQr from "@/componentes/inventario/ModalMovimientoQr";
import ModalProductoInventario from "@/componentes/inventario/ModalProductoInventario";
import ModalReabastecer from "@/componentes/inventario/ModalReabastecer";
import SeccionKitsInventario from "@/componentes/inventario/SeccionKitsInventario";
import { useSesionDashboard } from "@/contextos/ContextoSesionDashboard";
import { mostrarAdvertencia, mostrarExito } from "@/lib/alertas";
import {
  calcularMetricasReorden,
  CATALOGOS_INVENTARIO_DEMO,
  crearInventarioDemo,
  formatearMoneda,
} from "@/lib/datosPruebaTT1";

import ModalEscanerQr from "@/componentes/comun/ModalEscanerQr";

export default function PaginaInventario() {
  const { usuario } = useSesionDashboard();
  const esAdmin = usuario.rol === "ADMIN";

  const [productos, setProductos] = useState(() => crearInventarioDemo());
  const [pestana, setPestana] = useState("CATALOGO");

  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [almacenFiltro, setAlmacenFiltro] = useState("");
  const [estatusFiltro, setEstatusFiltro] = useState("");

  const [movimientos, setMovimientos] = useState([
    {
      id: 9001,
      fecha: "Hoy · 09:15",
      clave: "BOM-501",
      producto: "Bomba neumática para aceite 5:1",
      tipo: "VENTA_INGRESO",
      cambio: -2,
      resultante: 4,
      motivo: "Descuento automático por venta ING-00000021 (demo integración)",
      usuario: "Sistema",
    },
    {
      id: 9002,
      fecha: "Ayer · 16:40",
      clave: "COP-024",
      producto: "Cople rápido de acero galvanizado",
      tipo: "SALIDA",
      cambio: -4,
      resultante: 9,
      motivo: "Salida manual por QR para instalación en campo",
      usuario: "Diego Ramírez",
    },
  ]);

  const [egresosGenerados, setEgresosGenerados] = useState([]);

  const [escanerAbierto, setEscanerAbierto] = useState(false);
  const [modalProducto, setModalProducto] = useState(false);
  const [productoEdicion, setProductoEdicion] = useState(null);
  const [productoMovimientoId, setProductoMovimientoId] = useState(null);
  const [productoReabastecerId, setProductoReabastecerId] = useState(null);

  const productosConRop = useMemo(
    () =>
      productos.map((producto) => ({
        ...producto,
        metricas: calcularMetricasReorden(producto),
      })),
    [productos],
  );

  const alertasActivas = useMemo(
    () => productosConRop.filter((p) => p.metricas.requiereReabastecer),
    [productosConRop],
  );

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return productosConRop.filter((item) => {
      if (categoriaFiltro && item.categoria !== categoriaFiltro) return false;
      if (almacenFiltro && item.almacen !== almacenFiltro) return false;

      if (estatusFiltro === "REABASTECER" && !item.metricas.requiereReabastecer)
        return false;
      if (
        estatusFiltro === "SUFICIENTE" &&
        (item.esKit ||
          !item.metricas.tieneHistorial ||
          item.metricas.requiereReabastecer)
      )
        return false;
      if (
        estatusFiltro === "SIN_HISTORIAL" &&
        (item.esKit || item.metricas.tieneHistorial)
      )
        return false;
      if (estatusFiltro === "KITS" && !item.esKit) return false;

      if (texto) {
        return (
          item.descripcion.toLowerCase().includes(texto) ||
          item.clave.toLowerCase().includes(texto) ||
          item.modelo.toLowerCase().includes(texto) ||
          item.marca.toLowerCase().includes(texto) ||
          item.proveedorPreferido.toLowerCase().includes(texto)
        );
      }

      return true;
    });
  }, [
    productosConRop,
    busqueda,
    categoriaFiltro,
    almacenFiltro,
    estatusFiltro,
  ]);

  const valorInventario = useMemo(
    () =>
      productos.reduce(
        (total, item) =>
          total + Number(item.precioVenta || 0) * Number(item.existencia || 0),
        0,
      ),
    [productos],
  );

  const productoMovimiento = useMemo(
    () => productos.find((p) => p.id === productoMovimientoId) ?? null,
    [productos, productoMovimientoId],
  );

  const productoReabastecer = useMemo(
    () => productos.find((p) => p.id === productoReabastecerId) ?? null,
    [productos, productoReabastecerId],
  );

  function registrarEnBitacora(entrada) {
    setMovimientos((actual) => [
      {
        id: Date.now() + Math.random(),
        fecha: "Justo ahora",
        usuario: usuario.nombre,
        ...entrada,
      },
      ...actual,
    ]);
  }

  async function manejarMovimientoQr({ productoId, tipo, cantidad, motivo }) {
    const objetivo = productos.find((p) => p.id === productoId);
    if (!objetivo) return;

    const delta = tipo === "ENTRADA" ? cantidad : -cantidad;
    const resultante = objetivo.existencia + delta;

    setProductos((actual) =>
      actual.map((item) =>
        item.id === productoId
          ? {
              ...item,
              existencia: resultante,
              unidadesVendidasHistorial:
                tipo === "SALIDA"
                  ? item.unidadesVendidasHistorial + cantidad
                  : item.unidadesVendidasHistorial,
            }
          : item,
      ),
    );

    registrarEnBitacora({
      clave: objetivo.clave,
      producto: objetivo.descripcion,
      tipo,
      cambio: delta,
      resultante,
      motivo,
    });

    setProductoMovimientoId(null);
    await mostrarExito(
      "Existencia actualizada",
      `${objetivo.clave}: nuevo stock ${resultante} ${objetivo.unidadMedida}.`,
    );
  }

  async function manejarReabastecimiento(datos) {
    const objetivo = productos.find((p) => p.id === datos.productoId);
    if (!objetivo) return;

    const resultante = objetivo.existencia + datos.cantidad;
    const folioEgreso = `EGR-AUTO-${String(egresosGenerados.length + 1).padStart(4, "0")}`;

    setProductos((actual) =>
      actual.map((item) =>
        item.id === datos.productoId
          ? {
              ...item,
              existencia: resultante,
              ultimoCostoCompra: datos.costoUnitario,
              proveedorPreferido: datos.proveedor,
            }
          : item,
      ),
    );

    registrarEnBitacora({
      clave: objetivo.clave,
      producto: objetivo.descripcion,
      tipo: "REABASTECIMIENTO",
      cambio: datos.cantidad,
      resultante,
      motivo: `Compra a ${datos.proveedor} · Egreso ${folioEgreso}`,
    });

    setEgresosGenerados((actual) => [
      {
        id: Date.now(),
        folio: folioEgreso,
        fecha: new Date().toISOString().slice(0, 10),
        ...datos,
      },
      ...actual,
    ]);

    setProductoReabastecerId(null);
    await mostrarExito(
      "Reabastecimiento aplicado",
      `Se sumaron +${datos.cantidad} unidades y se generó el egreso ${folioEgreso} por ${formatearMoneda(datos.total)}.`,
    );
  }

  async function guardarProducto(datos) {
    if (productoEdicion) {
      setProductos((actual) =>
        actual.map((item) =>
          item.id === productoEdicion.id ? { ...item, ...datos } : item,
        ),
      );
      setProductoEdicion(null);
      setModalProducto(false);
      await mostrarExito("Artículo actualizado");
      return;
    }

    const nuevo = { id: Date.now(), ...datos };
    setProductos((actual) => [nuevo, ...actual]);
    setModalProducto(false);
    await mostrarExito(
      "Artículo registrado",
      `Se generó el código QR ${nuevo.codigoQr}.`,
    );
  }

  async function armarKit(kit) {
    for (const comp of kit.componentes) {
      const item = productos.find((p) => p.id === comp.productoId);
      if (!item || item.existencia < comp.cantidadNecesaria) {
        await mostrarAdvertencia(
          "Componentes insuficientes",
          `No hay suficiente existencia de "${item?.descripcion || comp.productoId}".`,
        );
        return;
      }
    }

    setProductos((actual) =>
      actual.map((item) => {
        if (item.id === kit.id) {
          return { ...item, existencia: item.existencia + 1 };
        }
        const comp = kit.componentes.find((c) => c.productoId === item.id);
        if (comp) {
          return {
            ...item,
            existencia: item.existencia - comp.cantidadNecesaria,
          };
        }
        return item;
      }),
    );

    registrarEnBitacora({
      clave: kit.clave,
      producto: kit.descripcion,
      tipo: "ARMADO_KIT",
      cambio: 1,
      resultante: kit.existencia + 1,
      motivo: "Ensamble de kit con descuento automático de componentes BOM",
    });

    await mostrarExito("Kit armado (+1)", "Se descontaron los componentes.");
  }

  async function desarmarKit(kit) {
    if (kit.existencia <= 0) return;

    setProductos((actual) =>
      actual.map((item) => {
        if (item.id === kit.id) {
          return { ...item, existencia: item.existencia - 1 };
        }
        const comp = kit.componentes.find((c) => c.productoId === item.id);
        if (comp) {
          return {
            ...item,
            existencia: item.existencia + comp.cantidadNecesaria,
          };
        }
        return item;
      }),
    );

    registrarEnBitacora({
      clave: kit.clave,
      producto: kit.descripcion,
      tipo: "DESARMADO_KIT",
      cambio: -1,
      resultante: kit.existencia - 1,
      motivo: "Desensamble de kit con reintegro de componentes al almacén",
    });

    await mostrarExito(
      "Kit desarmado (-1)",
      "Los componentes regresaron al inventario.",
    );
  }

  async function crearKit(nuevoKit) {
    setProductos((actual) => [{ id: Date.now(), ...nuevoKit }, ...actual]);
    await mostrarExito(
      "Kit creado",
      "Ya puedes armarlo desde la pestaña Kits.",
    );
  }

  return (
    <div className="mx-auto max-w-[95rem] space-y-6 pb-12">
      <AvisoPrototipo
        modulo="Inventario (QR · ROP · Reabastecimiento · Kits)"
        mensaje="Prototipo interactivo TT1. Simula escaneo QR, cálculo de Punto de Reorden a partir del historial de salidas, reabastecimiento con generación automática de egreso y armado de kits."
        alRestaurar={() => {
          setProductos(crearInventarioDemo());
          setEgresosGenerados([]);
        }}
      />

      <EncabezadoModulo
        icono={Boxes}
        titulo="Control de Inventario"
        descripcion="Revisión continua con códigos QR, Punto de Reorden calculado por historial, reabastecimiento ligado a Egresos y Kits (BOM)."
        acciones={
          <>
            <button
              type="button"
              onClick={() => setEscanerAbierto(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm hover:bg-slate-800"
            >
              <ScanLine size={16} />
              Escanear QR
            </button>

            {esAdmin && (
              <button
                type="button"
                onClick={() => {
                  setProductoEdicion(null);
                  setModalProducto(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm hover:bg-brand-800"
              >
                <Plus size={16} />
                Nuevo artículo
              </button>
            )}
          </>
        }
      />

      {/* INDICADORES SUPERIORES */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaIndicador
          titulo="Alertas de reabastecimiento"
          valor={alertasActivas.length}
          detalle={
            alertasActivas.length > 0
              ? "Artículos en o debajo de su ROP"
              : "Todo el catálogo está abastecido"
          }
          icono={AlertTriangle}
          tono={alertasActivas.length > 0 ? "rojo" : "verde"}
        />

        <TarjetaIndicador
          titulo="Artículos y kits"
          valor={productos.length}
          detalle={`${productos.filter((p) => p.esKit).length} kits configurados`}
          icono={Boxes}
          tono="azul"
        />

        {esAdmin ? (
          <TarjetaIndicador
            titulo="Valor comercial en almacén"
            valor={formatearMoneda(valorInventario)}
            detalle="Calculado a precio de venta"
            icono={DollarSign}
            tono="verde"
          />
        ) : (
          <TarjetaIndicador
            titulo="Unidades totales físicas"
            valor={productos.reduce((s, p) => s + p.existencia, 0)}
            detalle="Existencia sumada en almacenes"
            icono={Boxes}
            tono="morado"
          />
        )}

        <TarjetaIndicador
          titulo="Egresos auto-generados"
          valor={egresosGenerados.length}
          detalle="Compras creadas desde reabastecer"
          icono={ReceiptText}
          tono="morado"
        />
      </section>

      {/* CINTILLO DE ALERTA DIRECTO */}
      {alertasActivas.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle size={18} className="shrink-0 text-red-600" />
            <span>
              Tienes <strong>{alertasActivas.length}</strong>{" "}
              {alertasActivas.length === 1
                ? "artículo por debajo del Punto de Reorden (ROP)."
                : "artículos por debajo del Punto de Reorden (ROP)."}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPestana("ALERTAS")}
            className="rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-black uppercase text-white hover:bg-red-700"
          >
            Ver alertas y reabastecer
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 size={18} className="text-emerald-600" />
          Sin alertas pendientes: todos los productos con historial están por
          encima de su Punto de Reorden.
        </div>
      )}

      {/* PESTAÑAS DEL MODULO */}
      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "CATALOGO", etiqueta: "Catálogo general", icono: Boxes },
          {
            id: "ALERTAS",
            etiqueta: `Alertas y reabastecer (${alertasActivas.length})`,
            icono: AlertTriangle,
          },
          { id: "KITS", etiqueta: "Kits / BOM", icono: Wrench },
          {
            id: "HISTORIAL",
            etiqueta: "Movimientos y egresos",
            icono: History,
          },
        ].map(({ id, etiqueta, icono: Icono }) => (
          <button
            key={id}
            type="button"
            onClick={() => setPestana(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition ${
              pestana === id
                ? "bg-brand-700 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Icono size={15} />
            {etiqueta}
          </button>
        ))}
      </nav>

      {/* PESTAÑA 1: CATALOGO GENERAL */}
      {pestana === "CATALOGO" && (
        <div className="space-y-4">
          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-2 xl:grid-cols-5">
            <div className="relative xl:col-span-2">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar clave, descripción, marca o proveedor..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-700"
              />
            </div>

            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
            >
              <option value="">Todas las categorías</option>
              {CATALOGOS_INVENTARIO_DEMO.categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={almacenFiltro}
              onChange={(e) => setAlmacenFiltro(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
            >
              <option value="">Todos los almacenes</option>
              {CATALOGOS_INVENTARIO_DEMO.almacenes.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={estatusFiltro}
              onChange={(e) => setEstatusFiltro(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
            >
              <option value="">Todos los estatus ROP</option>
              <option value="REABASTECER">Requiere reabastecer</option>
              <option value="SUFICIENTE">Stock suficiente</option>
              <option value="SIN_HISTORIAL">Recopilando historial</option>
              <option value="KITS">Solo Kits (BOM)</option>
            </select>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-4">Artículo / Clave</th>
                    <th className="p-4">Categoría y Marca</th>
                    <th className="p-4">Ubicación</th>
                    <th className="p-4 text-right">Precio venta</th>
                    <th className="p-4 text-center">Existencia</th>
                    <th className="p-4 text-center">ROP (Historial)</th>
                    <th className="p-4 text-center">Estatus</th>
                    <th className="p-4 text-center">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {productosFiltrados.map((item) => {
                    const m = item.metricas;

                    return (
                      <tr
                        key={item.id}
                        className={
                          item.esKit
                            ? "bg-blue-50/30 hover:bg-blue-50/60"
                            : "hover:bg-slate-50"
                        }
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-black text-slate-700">
                              {item.clave}
                            </span>
                            {item.esKit && (
                              <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                                KIT
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-bold text-slate-900">
                            {item.descripcion}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.modelo} · {item.medida}
                          </p>
                        </td>

                        <td className="p-4">
                          <p className="font-semibold text-slate-700">
                            {item.categoria}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.marca} · {item.proveedorPreferido}
                          </p>
                        </td>

                        <td className="p-4">
                          <p className="font-semibold text-slate-700">
                            {item.almacen}
                          </p>
                          <p className="text-xs text-slate-400">
                            {item.ubicacion}
                          </p>
                        </td>

                        <td className="p-4 text-right font-black text-slate-800">
                          {formatearMoneda(item.precioVenta)}
                        </td>

                        <td className="p-4 text-center">
                          <span
                            className={`text-lg font-black ${
                              m.requiereReabastecer
                                ? "text-red-600"
                                : "text-slate-900"
                            }`}
                          >
                            {item.existencia}
                          </span>
                          <p className="text-[10px] text-slate-400">
                            {item.unidadMedida}
                          </p>
                        </td>

                        <td className="p-4 text-center">
                          {item.esKit ? (
                            <span className="text-xs text-slate-400">
                              Por BOM
                            </span>
                          ) : m.tieneHistorial ? (
                            <div>
                              <p className="font-black text-slate-800">
                                {m.puntoReorden} uds
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {m.demandaDiaria}/día · {item.tiempoEntregaDias}
                                d
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                              <Clock3 size={11} />
                              Sin historial ({item.diasHistorial}d)
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-center">
                          {item.esKit ? (
                            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-black uppercase text-blue-700">
                              Ensamble
                            </span>
                          ) : !m.tieneHistorial ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase text-slate-600">
                              Recopilando
                            </span>
                          ) : m.requiereReabastecer ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-black uppercase text-red-700">
                              <AlertTriangle size={11} />
                              Reabastecer
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-700">
                              <CheckCircle2 size={11} />
                              Suficiente
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              title="Ver QR y movimiento manual"
                              onClick={() => setProductoMovimientoId(item.id)}
                              className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
                            >
                              <QrCode size={15} />
                            </button>

                            {esAdmin && !item.esKit && (
                              <>
                                <button
                                  type="button"
                                  title="Reabastecer y generar egreso"
                                  onClick={() =>
                                    setProductoReabastecerId(item.id)
                                  }
                                  className={`rounded-lg p-2 ${
                                    m.requiereReabastecer
                                      ? "bg-red-600 text-white hover:bg-red-700"
                                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  }`}
                                >
                                  <ShoppingCart size={15} />
                                </button>

                                <button
                                  type="button"
                                  title="Editar artículo"
                                  onClick={() => {
                                    setProductoEdicion(item);
                                    setModalProducto(true);
                                  }}
                                  className="rounded-lg bg-blue-50 p-2 text-brand-700 hover:bg-blue-100"
                                >
                                  <Edit2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* PESTAÑA 2: ALERTAS Y REABASTECIMIENTO */}
      {pestana === "ALERTAS" && (
        <section className="space-y-4">
          {alertasActivas.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 py-14 text-center">
              <CheckCircle2 size={42} className="mx-auto text-emerald-600" />
              <p className="mt-3 text-base font-black text-emerald-950">
                No hay alertas de reabastecimiento pendientes
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                Todos los productos con historial superan su Punto de Reorden.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {alertasActivas.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-red-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded bg-red-100 px-2 py-0.5 font-mono text-[10px] font-black text-red-700">
                        {item.clave} · ALERTA ROP
                      </span>
                      <h3 className="mt-2 text-base font-black text-slate-900">
                        {item.descripcion}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Proveedor habitual: {item.proveedorPreferido}
                      </p>
                    </div>

                    <div className="rounded-xl bg-red-50 px-3 py-2 text-center">
                      <p className="text-[10px] font-black uppercase text-red-700">
                        Stock / ROP
                      </p>
                      <p className="text-lg font-black text-red-900">
                        {item.existencia} / {item.metricas.puntoReorden}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400">
                        Demanda hist.
                      </p>
                      <p className="font-black text-slate-800">
                        {item.metricas.demandaDiaria}/día
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400">
                        Entrega prov.
                      </p>
                      <p className="font-black text-slate-800">
                        {item.tiempoEntregaDias} días
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400">
                        Sugerido mín.
                      </p>
                      <p className="font-black text-brand-700">
                        {item.metricas.cantidadMinimaReabastecer} uds
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Último costo:{" "}
                      <strong className="text-slate-800">
                        {formatearMoneda(item.ultimoCostoCompra)}
                      </strong>
                    </span>

                    {esAdmin ? (
                      <button
                        type="button"
                        onClick={() => setProductoReabastecerId(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-black uppercase text-white hover:bg-red-700"
                      >
                        <ShoppingCart size={14} />
                        Reabastecer ahora
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-amber-700">
                        Solo el administrador genera compras
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PESTAÑA 3: KITS / BOM */}
      {pestana === "KITS" && (
        <SeccionKitsInventario
          productos={productos}
          esAdmin={esAdmin}
          alArmarKit={armarKit}
          alDesarmarKit={desarmarKit}
          alCrearKit={crearKit}
        />
      )}

      {/* PESTAÑA 4: HISTORIAL DE MOVIMIENTOS Y EGRESOS GENERADOS */}
      {pestana === "HISTORIAL" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-800">
              <History size={16} className="text-brand-700" />
              Kardex reciente de existencias
            </h2>

            <div className="space-y-2.5">
              {movimientos.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-black text-slate-800">
                      {mov.clave} · {mov.producto}
                    </p>
                    <p className="mt-0.5 text-slate-600">{mov.motivo}</p>
                    <p className="mt-1 text-[10px] font-semibold text-slate-400">
                      {mov.fecha} · {mov.usuario} · Stock final:{" "}
                      {mov.resultante}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-black ${
                      mov.cambio > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {mov.cambio > 0 ? `+${mov.cambio}` : mov.cambio}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-800">
              <ReceiptText size={16} className="text-emerald-700" />
              Egresos generados por reabastecimiento ({egresosGenerados.length})
            </h2>

            {egresosGenerados.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs font-semibold text-slate-400">
                Ejecuta un reabastecimiento desde una alerta o artículo para ver
                aquí el egreso generado automáticamente.
              </p>
            ) : (
              <div className="space-y-2.5">
                {egresosGenerados.map((egr) => (
                  <div
                    key={egr.id}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-emerald-900">
                        {egr.folio}
                      </span>
                      <span className="text-sm font-black text-emerald-950">
                        {formatearMoneda(egr.total)}
                      </span>
                    </div>

                    <p className="mt-1 font-bold text-slate-800">
                      {egr.cantidad} × {egr.descripcion} ({egr.clave})
                    </p>

                    <p className="mt-0.5 text-slate-600">
                      Proveedor: {egr.proveedor} · {egr.estadoPago}
                      {egr.metodoPago ? ` (${egr.metodoPago})` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* MODALES */}
      {escanerAbierto && (
        <ModalEscanerQr
          titulo="Escáner QR de inventario"
          subtitulo="Apunta la cámara al código QR del artículo para abrir su registro."
          alCerrar={() => setEscanerAbierto(false)}
          alLeerCodigo={(codigo) => {
            const encontrado = productos.find(
              (item) =>
                item.codigoQr.toUpperCase() === codigo ||
                item.clave.toUpperCase() === codigo,
            );

            if (!encontrado) {
              return {
                ok: false,
                mensaje: `Código "${codigo}" no coincide con ningún artículo registrado.`,
              };
            }

            setProductoMovimientoId(encontrado.id);
            return { ok: true };
          }}
        />
      )}

      {productoMovimiento && (
        <ModalMovimientoQr
          key={productoMovimiento.id}
          producto={productoMovimiento}
          esAdmin={esAdmin}
          alCerrar={() => setProductoMovimientoId(null)}
          alRegistrarMovimiento={manejarMovimientoQr}
          alAbrirReabastecer={(producto) => {
            setProductoMovimientoId(null);
            setProductoReabastecerId(producto.id);
          }}
        />
      )}

      {productoReabastecer && (
        <ModalReabastecer
          key={productoReabastecer.id}
          producto={productoReabastecer}
          alCerrar={() => setProductoReabastecerId(null)}
          alConfirmarReabastecimiento={manejarReabastecimiento}
        />
      )}

      {modalProducto && (
        <ModalProductoInventario
          key={productoEdicion?.id ?? "nuevo-articulo"}
          producto={productoEdicion}
          alCerrar={() => {
            setModalProducto(false);
            setProductoEdicion(null);
          }}
          alGuardar={guardarProducto}
        />
      )}
    </div>
  );
}
