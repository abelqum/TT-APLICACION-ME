"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { Plus, Trash2, X } from "lucide-react";

import { servicioEgresos } from "@/servicios/servicioEgresos";
import { servicioProveedores } from "@/servicios/servicioProveedores";

const CATEGORIAS = [
  ["OPERACION", "Operación"],
  ["SERVICIOS", "Servicios"],
  ["RENTA", "Renta"],
  ["NOMINA", "Nómina"],
  ["MANTENIMIENTO", "Mantenimiento"],
  ["IMPUESTOS", "Impuestos"],
  ["PUBLICIDAD", "Publicidad"],
  ["TRANSPORTE", "Transporte"],
  ["OTROS", "Otros"],
];

function hoy() {
  const fecha = new Date();

  return [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("-");
}

function nuevaLinea(tipo = "GASTO") {
  return {
    idLocal: crypto.randomUUID(),
    tipoConcepto: tipo,
    claveArticulo: "",
    concepto: "",
    unidadMedida:
      tipo === "PRODUCTO"
        ? "PIEZA"
        : tipo === "SERVICIO"
          ? "SERVICIO"
          : "SERVICIO",
    cantidad: "1",
    precioUnitario: "",
    tasaIva: "0.16",
  };
}

function dinero(valor) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(valor || 0));
}

function calcular(linea) {
  const cantidad = Number(linea.cantidad || 0);
  const precio = Number(linea.precioUnitario || 0);
  const tasa = Number(linea.tasaIva || 0);

  if (
    !Number.isFinite(cantidad) ||
    !Number.isFinite(precio) ||
    cantidad <= 0 ||
    precio <= 0
  ) {
    return { subtotal: 0, iva: 0, total: 0 };
  }

  const total = Math.round((cantidad * precio + Number.EPSILON) * 100) / 100;

  const subtotal =
    Math.round((total / (1 + tasa) + Number.EPSILON) * 100) / 100;

  return {
    subtotal,
    iva: total - subtotal,
    total,
  };
}

export default function FormularioEgreso({
  registro = null,
  alCerrar,
  alGuardar,
}) {
  const inicial = registro?.egreso;
  const editando = Boolean(inicial?.id);

  const [form, setForm] = useState(() => ({
    tipoEgreso: inicial?.tipoEgreso || "GASTO_OPERATIVO",
    categoria: inicial?.categoria || "OPERACION",

    proveedorId: inicial?.proveedorId ? String(inicial.proveedorId) : "",

    fecha: inicial?.fecha || hoy(),
    fechaPago: inicial?.fechaPago || hoy(),
    fechaVencimiento: inicial?.fechaVencimiento || "",

    estadoPago: inicial?.estadoPago || "PAGADO",
    metodoPago: inicial?.metodoPago || "EFECTIVO",

    tieneFactura: inicial?.tieneFactura || false,
    numeroFactura: inicial?.numeroFactura || "",
    uuidFiscal: inicial?.uuidFiscal || "",

    esRecurrente: inicial?.esRecurrente || false,
    periodicidad: inicial?.periodicidad || "MENSUAL",

    observaciones: inicial?.observaciones || "",
  }));

  const [lineas, setLineas] = useState(() =>
    registro?.detalles?.length
      ? registro.detalles.map((detalle) => ({
          ...detalle,
          idLocal: crypto.randomUUID(),
          cantidad: String(detalle.cantidad),
          precioUnitario: String(detalle.precioUnitario),
          tasaIva: String(detalle.tasaIva),
        }))
      : [nuevaLinea()],
  );

  const [proveedores, setProveedores] = useState([]);
  const [busquedaProveedor, setBusquedaProveedor] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorProveedores, setErrorProveedores] = useState("");

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      try {
        const respuesta = await servicioProveedores.listar({
          buscar: busquedaProveedor,
          signal: controlador.signal,
        });

        if (!controlador.signal.aborted) {
          setProveedores(respuesta);
          setErrorProveedores("");
        }
      } catch (error) {
        if (!controlador.signal.aborted) {
          setErrorProveedores(error.message);
        }
      }
    }

    cargar();

    return () => controlador.abort();
  }, [busquedaProveedor]);

  function cambiar(campo, valor) {
    setForm((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function cambiarTipo(tipo) {
    setForm((anterior) => ({
      ...anterior,
      tipoEgreso: tipo,
      categoria: tipo === "COMPRA" ? "COMPRAS" : "OPERACION",
      esRecurrente: false,
      periodicidad: "MENSUAL",
    }));

    setLineas([nuevaLinea(tipo === "COMPRA" ? "PRODUCTO" : "GASTO")]);
  }

  function cambiarLinea(id, campo, valor) {
    setLineas((anterior) =>
      anterior.map((linea) =>
        linea.idLocal === id ? { ...linea, [campo]: valor } : linea,
      ),
    );
  }

  async function registrarProveedor() {
    const respuesta = await Swal.fire({
      title: "Nuevo proveedor",
      input: "text",
      inputLabel: "Nombre del proveedor",
      inputPlaceholder: "Escribe su nombre",
      showCancelButton: true,
      confirmButtonText: "Registrar",
      cancelButtonText: "Cancelar",
      inputValidator: (valor) =>
        !valor?.trim()
          ? "El nombre es obligatorio."
          : valor.trim().length > 200
            ? "Máximo 200 caracteres."
            : undefined,
    });

    if (!respuesta.isConfirmed) return;

    try {
      const proveedor = await servicioProveedores.registrar({
        nombre: respuesta.value.trim(),
        rfc: null,
        correo: null,
        telefono: null,
      });

      setProveedores((anteriores) => [proveedor, ...anteriores]);

      cambiar("proveedorId", String(proveedor.id));

      await Swal.fire({
        icon: "success",
        title: "Proveedor registrado",
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo registrar",
        text: error.message,
      });
    }
  }

  const opcionesProveedor = [...proveedores];

  if (
    inicial?.proveedorId &&
    !opcionesProveedor.some((p) => String(p.id) === String(inicial.proveedorId))
  ) {
    opcionesProveedor.unshift({
      id: inicial.proveedorId,
      nombre: inicial.proveedorNombre || "Proveedor registrado",
    });
  }

  const totales = lineas.reduce(
    (acumulado, linea) => {
      const actual = calcular(linea);

      return {
        subtotal: acumulado.subtotal + actual.subtotal,
        iva: acumulado.iva + actual.iva,
        total: acumulado.total + actual.total,
      };
    },
    { subtotal: 0, iva: 0, total: 0 },
  );

  async function guardar(evento) {
    evento.preventDefault();

    if (guardando) return;

    if (
      lineas.length === 0 ||
      lineas.length > 100 ||
      lineas.some(
        (linea) =>
          !linea.concepto.trim() ||
          !linea.unidadMedida.trim() ||
          !(Number(linea.cantidad) > 0) ||
          !(Number(linea.precioUnitario) > 0) ||
          !Number.isFinite(Number(linea.cantidad)) ||
          !Number.isFinite(Number(linea.precioUnitario)),
      )
    ) {
      await Swal.fire({
        icon: "warning",
        title: "Revisa los conceptos",
        text: "Completa los conceptos, cantidades y precios.",
      });
      return;
    }

    if (
      (form.tipoEgreso === "COMPRA" ||
        form.estadoPago === "PENDIENTE" ||
        form.tieneFactura) &&
      !form.proveedorId
    ) {
      await Swal.fire({
        icon: "warning",
        title: "Falta el proveedor",
        text: "Selecciona o registra un proveedor.",
      });
      return;
    }

    if (form.tieneFactura && !form.numeroFactura.trim()) {
      await Swal.fire({
        icon: "warning",
        title: "Falta el número de factura",
      });
      return;
    }

    const datos = {
      tipoEgreso: form.tipoEgreso,
      categoria: form.tipoEgreso === "COMPRA" ? "COMPRAS" : form.categoria,

      proveedorId: form.proveedorId ? Number(form.proveedorId) : null,

      fecha: form.fecha,

      fechaPago: form.estadoPago === "PAGADO" ? form.fechaPago : null,

      fechaVencimiento: form.fechaVencimiento || null,
      estadoPago: form.estadoPago,

      metodoPago: form.estadoPago === "PAGADO" ? form.metodoPago : null,

      tieneFactura: form.tieneFactura,

      numeroFactura: form.tieneFactura ? form.numeroFactura.trim() : null,

      uuidFiscal: form.tieneFactura ? form.uuidFiscal.trim() || null : null,

      esRecurrente: form.tipoEgreso === "GASTO_OPERATIVO" && form.esRecurrente,

      periodicidad:
        form.tipoEgreso === "GASTO_OPERATIVO" && form.esRecurrente
          ? form.periodicidad
          : null,

      observaciones: form.observaciones.trim() || null,

      detalles: lineas.map((linea) => ({
        tipoConcepto: linea.tipoConcepto,
        claveArticulo: linea.claveArticulo.trim() || null,
        concepto: linea.concepto.trim(),
        unidadMedida: linea.unidadMedida.trim(),
        cantidad: linea.cantidad,
        precioUnitario: linea.precioUnitario,
        tasaIva: linea.tasaIva,
      })),
    };

    setGuardando(true);

    try {
      if (editando) {
        await servicioEgresos.actualizar(inicial.id, datos);
      } else {
        await servicioEgresos.registrar(datos);
      }

      await Swal.fire({
        icon: "success",
        title: editando ? "Egreso actualizado" : "Egreso registrado",
        timer: 1400,
        showConfirmButton: false,
      });

      alGuardar?.();
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo guardar",
        text: error.message,
      });
    } finally {
      setGuardando(false);
    }
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-600";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {editando ? `Editar egreso ${inicial.folio}` : "Nuevo egreso"}
            </h2>

            <p className="text-xs text-slate-500">
              Compras y gastos de la microempresa
            </p>
          </div>

          <button
            type="button"
            onClick={alCerrar}
            disabled={guardando}
            aria-label="Cerrar"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        <form onSubmit={guardar} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
            {/* TIPO DE OPERACION */}

            <section className="space-y-3">
              <h3 className="font-bold text-slate-900">1. Tipo de egreso</h3>

              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ["GASTO_OPERATIVO", "Gasto operativo"],
                  ["COMPRA", "Compra a proveedor"],
                ].map(([valor, etiqueta]) => (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => cambiarTipo(valor)}
                    className={`rounded-xl border p-4 text-sm font-semibold ${
                      form.tipoEgreso === valor
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {etiqueta}
                  </button>
                ))}
              </div>
            </section>

            {/* DATOS GENERALES */}

            <section className="space-y-3">
              <h3 className="font-bold text-slate-900">
                2. Información general
              </h3>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {form.tipoEgreso === "GASTO_OPERATIVO" && (
                  <label>
                    <span className="text-xs font-semibold">Categoría</span>

                    <select
                      className={campo}
                      value={form.categoria}
                      onChange={(e) => cambiar("categoria", e.target.value)}
                    >
                      {CATEGORIAS.map(([valor, etiqueta]) => (
                        <option key={valor} value={valor}>
                          {etiqueta}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label>
                  <span className="text-xs font-semibold">
                    Fecha del egreso
                  </span>
                  <input
                    className={campo}
                    required
                    type="date"
                    value={form.fecha}
                    onChange={(e) => cambiar("fecha", e.target.value)}
                  />
                </label>

                <label>
                  <span className="text-xs font-semibold">Estado de pago</span>
                  <select
                    className={campo}
                    value={form.estadoPago}
                    onChange={(e) => {
                      cambiar("estadoPago", e.target.value);
                    }}
                  >
                    <option value="PAGADO">Pagado</option>
                    <option value="PENDIENTE">Pendiente</option>
                  </select>
                </label>

                {form.estadoPago === "PAGADO" ? (
                  <>
                    <label>
                      <span className="text-xs font-semibold">
                        Fecha de pago
                      </span>
                      <input
                        className={campo}
                        required
                        type="date"
                        value={form.fechaPago}
                        onChange={(e) => cambiar("fechaPago", e.target.value)}
                      />
                    </label>

                    <label>
                      <span className="text-xs font-semibold">
                        Método de pago
                      </span>
                      <select
                        className={campo}
                        value={form.metodoPago}
                        onChange={(e) => cambiar("metodoPago", e.target.value)}
                      >
                        <option value="EFECTIVO">Efectivo</option>
                        <option value="TRANSFERENCIA">Transferencia</option>
                        <option value="TARJETA_DEBITO">
                          Tarjeta de débito
                        </option>
                        <option value="TARJETA_CREDITO">
                          Tarjeta de crédito
                        </option>
                        <option value="OTRO">Otro</option>
                      </select>
                    </label>
                  </>
                ) : (
                  <label>
                    <span className="text-xs font-semibold">
                      Fecha de vencimiento (opcional)
                    </span>
                    <input
                      className={campo}
                      type="date"
                      value={form.fechaVencimiento}
                      onChange={(e) =>
                        cambiar("fechaVencimiento", e.target.value)
                      }
                    />
                  </label>
                )}
              </div>

              {/* PROVEEDOR */}

              <div className="space-y-2 rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold">Proveedor</h4>

                  <button
                    type="button"
                    onClick={registrarProveedor}
                    className="text-xs font-bold text-blue-700 underline"
                  >
                    + Registrar proveedor
                  </button>
                </div>

                <input
                  className={campo}
                  placeholder="Buscar proveedor..."
                  value={busquedaProveedor}
                  onChange={(e) => setBusquedaProveedor(e.target.value)}
                />

                <select
                  className={campo}
                  value={form.proveedorId}
                  onChange={(e) => cambiar("proveedorId", e.target.value)}
                  required={
                    form.tipoEgreso === "COMPRA" ||
                    form.estadoPago === "PENDIENTE" ||
                    form.tieneFactura
                  }
                >
                  <option value="">
                    Seleccionar proveedor (opcional en gastos pagados)
                  </option>

                  {opcionesProveedor.map((proveedor) => (
                    <option key={proveedor.id} value={proveedor.id}>
                      {proveedor.nombre}
                    </option>
                  ))}
                </select>

                {errorProveedores && (
                  <p className="text-xs text-red-700">{errorProveedores}</p>
                )}
              </div>
            </section>

            {/* CONCEPTOS */}

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-slate-900">
                  3. Conceptos e importes
                </h3>

                {form.tipoEgreso === "COMPRA" && (
                  <button
                    type="button"
                    onClick={() =>
                      setLineas((actuales) => [
                        ...actuales,
                        nuevaLinea("PRODUCTO"),
                      ])
                    }
                    className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    <Plus size={15} />
                    Agregar concepto
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-500">
                Captura el precio final incluyendo el IVA aplicable. El backend
                calculará y validará los importes.
              </p>

              {lineas.map((linea, indice) => (
                <div
                  key={linea.idLocal}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">
                      Concepto {indice + 1}
                    </span>

                    {lineas.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLineas((actuales) =>
                            actuales.filter(
                              (item) => item.idLocal !== linea.idLocal,
                            ),
                          )
                        }
                        className="text-red-700"
                        aria-label="Quitar concepto"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {form.tipoEgreso === "COMPRA" && (
                      <label>
                        <span className="text-xs">Tipo</span>
                        <select
                          className={campo}
                          value={linea.tipoConcepto}
                          onChange={(e) =>
                            cambiarLinea(
                              linea.idLocal,
                              "tipoConcepto",
                              e.target.value,
                            )
                          }
                        >
                          <option value="PRODUCTO">Producto</option>
                          <option value="SERVICIO">Servicio</option>
                        </select>
                      </label>
                    )}

                    <label className="sm:col-span-2">
                      <span className="text-xs">Concepto o descripción</span>

                      <input
                        className={campo}
                        required
                        maxLength={200}
                        placeholder={
                          form.tipoEgreso === "COMPRA"
                            ? "Ej. Martillo"
                            : "Ej. Pago de electricidad"
                        }
                        value={linea.concepto}
                        onChange={(e) =>
                          cambiarLinea(
                            linea.idLocal,
                            "concepto",
                            e.target.value,
                          )
                        }
                      />
                    </label>

                    {form.tipoEgreso === "COMPRA" && (
                      <>
                        <label>
                          <span className="text-xs">Unidad</span>
                          <input
                            className={campo}
                            maxLength={40}
                            value={linea.unidadMedida}
                            onChange={(e) =>
                              cambiarLinea(
                                linea.idLocal,
                                "unidadMedida",
                                e.target.value,
                              )
                            }
                          />
                        </label>

                        <label>
                          <span className="text-xs">Cantidad</span>
                          <input
                            className={campo}
                            type="number"
                            min="0.001"
                            step="0.001"
                            required
                            value={linea.cantidad}
                            onChange={(e) =>
                              cambiarLinea(
                                linea.idLocal,
                                "cantidad",
                                e.target.value,
                              )
                            }
                          />
                        </label>
                      </>
                    )}

                    <label>
                      <span className="text-xs">
                        {form.tipoEgreso === "COMPRA"
                          ? "Precio unitario"
                          : "Monto del gasto"}
                      </span>

                      <input
                        className={campo}
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={linea.precioUnitario}
                        onChange={(e) =>
                          cambiarLinea(
                            linea.idLocal,
                            "precioUnitario",
                            e.target.value,
                          )
                        }
                      />
                    </label>

                    <label>
                      <span className="text-xs">IVA incluido</span>
                      <select
                        className={campo}
                        value={linea.tasaIva}
                        onChange={(e) =>
                          cambiarLinea(linea.idLocal, "tasaIva", e.target.value)
                        }
                      >
                        <option value="0.16">16 %</option>
                        <option value="0">0 %</option>
                      </select>
                    </label>
                  </div>

                  <p className="text-right text-sm font-bold">
                    Total del concepto: {dinero(calcular(linea).total)}
                  </p>
                </div>
              ))}

              <div className="ml-auto max-w-sm space-y-2 rounded-xl bg-blue-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <strong>{dinero(totales.subtotal)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>IVA</span>
                  <strong>{dinero(totales.iva)}</strong>
                </div>

                <div className="flex justify-between border-t border-blue-200 pt-2 text-lg">
                  <strong>Total</strong>
                  <strong>{dinero(totales.total)}</strong>
                </div>
              </div>
            </section>

            {/* FACTURA Y RECURRENCIA */}

            <section className="space-y-3">
              <h3 className="font-bold text-slate-900">
                4. Información adicional
              </h3>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.tieneFactura}
                  onChange={(e) => cambiar("tieneFactura", e.target.checked)}
                />
                Tiene factura externa
              </label>

              {form.tieneFactura && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="text-xs">Número de factura</span>
                    <input
                      className={campo}
                      required
                      maxLength={100}
                      value={form.numeroFactura}
                      onChange={(e) => cambiar("numeroFactura", e.target.value)}
                    />
                  </label>

                  <label>
                    <span className="text-xs">UUID fiscal (opcional)</span>
                    <input
                      className={campo}
                      maxLength={36}
                      value={form.uuidFiscal}
                      onChange={(e) => cambiar("uuidFiscal", e.target.value)}
                    />
                  </label>
                </div>
              )}

              {form.tipoEgreso === "GASTO_OPERATIVO" && (
                <>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.esRecurrente}
                      onChange={(e) =>
                        cambiar("esRecurrente", e.target.checked)
                      }
                    />
                    Es un gasto recurrente
                  </label>

                  {form.esRecurrente && (
                    <label className="block">
                      <span className="text-xs">Periodicidad</span>

                      <select
                        className={campo}
                        value={form.periodicidad}
                        onChange={(e) =>
                          cambiar("periodicidad", e.target.value)
                        }
                      >
                        <option value="MENSUAL">Mensual</option>
                        <option value="BIMESTRAL">Bimestral</option>
                        <option value="TRIMESTRAL">Trimestral</option>
                        <option value="ANUAL">Anual</option>
                        <option value="OTRA">Otra</option>
                      </select>
                    </label>
                  )}
                </>
              )}

              <label className="block">
                <span className="text-xs">Observaciones</span>

                <textarea
                  className={campo}
                  rows={3}
                  maxLength={1000}
                  value={form.observaciones}
                  onChange={(e) => cambiar("observaciones", e.target.value)}
                  placeholder="Información adicional de la operación..."
                />
              </label>
            </section>
          </div>

          {/* ACCIONES */}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t bg-white p-4">
            <strong className="text-lg text-slate-900">
              Total: {dinero(totales.total)}
            </strong>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={guardando}
                onClick={alCerrar}
                className="rounded-xl border px-4 py-3 text-sm"
              >
                Volver
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                {guardando
                  ? "Guardando..."
                  : editando
                    ? "Guardar cambios"
                    : "Registrar egreso"}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
