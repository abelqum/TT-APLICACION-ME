"use client";

import { useState } from "react";
import {
  CalendarDays,
  MapPin,
  Save,
  Trash2,
  Users,
  WalletCards,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import { CATEGORIAS_VIATICOS, formatearMoneda } from "@/lib/datosPruebaTT1";
import {
  calcularDiasViaje,
  calcularPresupuestoTotal,
  redondearMonto,
} from "./reglasViaticos";

function hoyIso() {
  const fecha = new Date();
  return [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function ModalFormularioViaje({
  viaje = null,
  equipo,
  alCerrar,
  alGuardar,
  alEliminar,
}) {
  const editando = Boolean(viaje?.id);

  const [nombre, setNombre] = useState(viaje?.nombre ?? "");
  const [destino, setDestino] = useState(viaje?.destino ?? "");
  const [fechaInicio, setFechaInicio] = useState(
    viaje?.fechaInicio ?? hoyIso(),
  );
  const [fechaFin, setFechaFin] = useState(viaje?.fechaFin ?? hoyIso());
  const [usuariosIds, setUsuariosIds] = useState(() =>
    (viaje?.usuarios ?? []).map((u) => String(u.id)),
  );
  const [presupuesto, setPresupuesto] = useState(() => ({
    alimentos: String(viaje?.presupuesto?.alimentos ?? ""),
    gasolina: String(viaje?.presupuesto?.gasolina ?? ""),
    casetas: String(viaje?.presupuesto?.casetas ?? ""),
    hospedaje: String(viaje?.presupuesto?.hospedaje ?? ""),
    material: String(viaje?.presupuesto?.material ?? ""),
    otros: String(viaje?.presupuesto?.otros ?? ""),
  }));

  const dias = calcularDiasViaje(fechaInicio, fechaFin);
  const presupuestoTotal = calcularPresupuestoTotal(presupuesto);

  function alternarUsuario(id) {
    const clave = String(id);
    setUsuariosIds((actual) =>
      actual.includes(clave)
        ? actual.filter((item) => item !== clave)
        : [...actual, clave],
    );
  }

  function cambiarRubro(campo, valor) {
    setPresupuesto((actual) => ({ ...actual, [campo]: valor }));
  }

  async function enviar(evento) {
    evento.preventDefault();

    if (!nombre.trim() || !destino.trim()) {
      await mostrarAdvertencia(
        "Datos incompletos",
        "Captura el nombre del viaje y el destino.",
      );
      return;
    }

    if (!fechaInicio || !fechaFin || fechaFin < fechaInicio) {
      await mostrarAdvertencia(
        "Fechas inválidas",
        "La fecha de retorno no puede ser anterior a la salida.",
      );
      return;
    }

    if (usuariosIds.length === 0) {
      await mostrarAdvertencia(
        "Personal requerido",
        "Asigna al menos a un integrante al viaje.",
      );
      return;
    }

    if (editando) {
      const gastoFueraRango = (viaje.gastos ?? []).some(
        (gasto) => gasto.fecha < fechaInicio || gasto.fecha > fechaFin,
      );
      if (gastoFueraRango) {
        await mostrarAdvertencia(
          "Rango incompatible",
          "Existen gastos registrados fuera del nuevo periodo de fechas.",
        );
        return;
      }
    }

    const presupuestoLimpio = {};
    for (const categoria of CATEGORIAS_VIATICOS) {
      const numero = Number(presupuesto[categoria.campo] || 0);
      if (!Number.isFinite(numero) || numero < 0) {
        await mostrarAdvertencia(
          "Presupuesto inválido",
          `El rubro ${categoria.etiqueta} no puede ser negativo.`,
        );
        return;
      }
      presupuestoLimpio[categoria.campo] = redondearMonto(numero);
    }

    const usuarios = equipo.filter((persona) =>
      usuariosIds.includes(String(persona.id)),
    );

    alGuardar({
      nombre: nombre.trim(),
      destino: destino.trim(),
      fechaInicio,
      fechaFin,
      usuarios,
      presupuesto: presupuestoLimpio,
    });
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-brand-700";

  return (
    <ModalBase
      titulo={
        editando ? "Editar viaje y presupuesto" : "Nuevo viaje con viáticos"
      }
      subtitulo="Asigna personal autorizado y la bolsa presupuestal por categoría."
      icono={WalletCards}
      ancho="xl"
      alCerrar={alCerrar}
      pie={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div>
            {editando && typeof alEliminar === "function" && (
              <button
                type="button"
                onClick={() => alEliminar(viaje)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-black uppercase text-red-700 hover:bg-red-100"
              >
                <Trash2 size={14} />
                Eliminar viaje
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={alCerrar}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="submit"
              form="formulario-viaje-tt1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
            >
              <Save size={15} />
              {editando ? "Guardar cambios" : "Crear viaje"}
            </button>
          </div>
        </div>
      }
    >
      <form
        id="formulario-viaje-tt1"
        onSubmit={enviar}
        className="grid gap-6 lg:grid-cols-2"
      >
        {/* DATOS GENERALES Y PERSONAL */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700">
            <MapPin size={15} className="text-brand-700" />
            Información del viaje
          </h3>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Nombre del viaje *
            </span>
            <input
              className={campo}
              maxLength={150}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Instalación en Planta Guadalajara"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              Destino *
            </span>
            <input
              className={campo}
              maxLength={150}
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              placeholder="Ej. Guadalajara, Jal."
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-600">
                <CalendarDays size={12} />
                Salida *
              </span>
              <input
                type="date"
                className={campo}
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-600">
                Retorno *
              </span>
              <input
                type="date"
                min={fechaInicio}
                className={campo}
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
              />
            </label>
          </div>

          <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-900">
            Duración estimada: {dias} {dias === 1 ? "día" : "días"}
          </p>

          <div className="border-t border-slate-200 pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
              <Users size={15} className="text-brand-700" />
              Personal asignado ({usuariosIds.length})
            </p>

            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2">
              {equipo.map((persona) => {
                const marcado = usuariosIds.includes(String(persona.id));

                return (
                  <label
                    key={persona.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-sm transition ${
                      marcado
                        ? "border-brand-300 bg-brand-50"
                        : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={() => alternarUsuario(persona.id)}
                      className="h-4 w-4 accent-brand-700"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-800">
                        {persona.nombre}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {persona.rol === "ADMIN" ? "Administrador" : "Empleado"}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRESUPUESTO POR RUBRO */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700">
              <WalletCards size={15} className="text-brand-700" />
              Presupuesto autorizado por categoría
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {CATEGORIAS_VIATICOS.map((categoria) => (
                <label key={categoria.clave} className="block">
                  <span className="mb-1 block text-xs font-bold text-slate-600">
                    {categoria.etiqueta}
                  </span>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={presupuesto[categoria.campo]}
                      onChange={(e) =>
                        cambiarRubro(categoria.campo, e.target.value)
                      }
                      className={`${campo} pl-7`}
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
              Bolsa total autorizada
            </p>
            <p className="mt-1.5 text-3xl font-black text-emerald-950">
              {formatearMoneda(presupuestoTotal)}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Cada gasto comprobado y aprobado descontará del rubro
              correspondiente.
            </p>
          </div>
        </section>
      </form>
    </ModalBase>
  );
}
