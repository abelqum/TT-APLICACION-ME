"use client";

import { useState } from "react";
import Swal from "sweetalert2";

import {
  Building2,
  Mail,
  Phone,
  Save,
  Truck,
  UserRound,
  X,
} from "lucide-react";

const RFC_REGEX = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;

export default function FormularioContactoModal({
  tipo = "cliente",
  registro = null,
  acciones,
  onCerrar,
  onGuardado,
}) {
  const esProveedor = tipo === "proveedor";
  const editando = Boolean(registro?.id);

  const [datos, setDatos] = useState({
    nombre: registro?.nombre ?? registro?.razonSocial ?? "",
    rfc: registro?.rfc ?? "",
    correo: registro?.correo ?? "",
    telefono: registro?.telefono ?? "",
  });

  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState({});

  const Icono = esProveedor ? Truck : UserRound;
  const sustantivo = esProveedor ? "proveedor" : "cliente";

  function cambiar(campo, valor) {
    setDatos((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));

    setErrores((anterior) => ({
      ...anterior,
      [campo]: "",
    }));
  }

  function validar() {
    const resultado = {};

    const nombre = datos.nombre.trim();
    const rfc = datos.rfc.trim().toUpperCase();
    const correo = datos.correo.trim();
    const telefono = datos.telefono.trim();

    if (!nombre) {
      resultado.nombre = "El nombre es obligatorio.";
    } else if (nombre.length > 200) {
      resultado.nombre = "Máximo 200 caracteres.";
    }

    if (rfc && !RFC_REGEX.test(rfc)) {
      resultado.rfc = "El RFC debe tener un formato válido.";
    }

    if (correo) {
      if (correo.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        resultado.correo = "Correo electrónico inválido.";
      }
    }

    if (telefono.length > 30) {
      resultado.telefono = "Máximo 30 caracteres.";
    }

    setErrores(resultado);

    return Object.keys(resultado).length === 0;
  }

  async function guardar(evento) {
    evento.preventDefault();

    if (guardando || !validar()) return;

    const solicitud = {
      nombre: datos.nombre.trim(),
      rfc: datos.rfc.trim().toUpperCase() || null,
      correo: datos.correo.trim() || null,
      telefono: datos.telefono.trim() || null,
    };

    setGuardando(true);

    try {
      if (editando) {
        if (typeof acciones.actualizar !== "function") {
          throw new Error("Este módulo no tiene habilitada la edición.");
        }

        await acciones.actualizar(registro.id, solicitud);
      } else {
        await acciones.registrar(solicitud);
      }

      await Swal.fire({
        icon: "success",
        title: editando
          ? "Registro actualizado"
          : `${esProveedor ? "Proveedor" : "Cliente"} registrado`,
        timer: 1300,
        showConfirmButton: false,
      });

      onGuardado();
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo guardar",
        text: error.message || "Error inesperado.",
      });
    } finally {
      setGuardando(false);
    }
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white " +
    "px-3 py-3 text-sm text-slate-800 outline-none " +
    "focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  function mostrarError(nombre) {
    return errores[nombre] ? (
      <p className="mt-1 text-xs font-medium text-red-600">{errores[nombre]}</p>
    ) : null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !guardando) {
          onCerrar();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="contacto-titulo"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-brand-700">
              <Icono size={21} />
            </div>

            <div>
              <h2
                id="contacto-titulo"
                className="text-xl font-black text-slate-900"
              >
                {editando ? "Editar" : "Nuevo"} {sustantivo}
              </h2>

              <p className="text-xs text-slate-500">
                Datos generales y de contacto
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label="Cerrar formulario"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </header>

        <form
          id="form-contacto"
          onSubmit={guardar}
          className="space-y-5 overflow-y-auto p-6"
        >
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Building2 size={17} className="text-slate-500" />
              Datos generales
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  Nombre o razón social *
                </span>

                <input
                  className={campo}
                  required
                  maxLength={200}
                  value={datos.nombre}
                  onChange={(e) => cambiar("nombre", e.target.value)}
                  placeholder="Nombre o razón social"
                  disabled={guardando}
                />

                {mostrarError("nombre")}
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  RFC (opcional)
                </span>

                <input
                  className={`${campo} uppercase`}
                  maxLength={13}
                  value={datos.rfc}
                  onChange={(e) => cambiar("rfc", e.target.value.toUpperCase())}
                  placeholder="RFC de 12 o 13 caracteres"
                  disabled={guardando}
                />

                {mostrarError("rfc")}
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Phone size={17} className="text-slate-500" />
              Información de contacto
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <Mail size={13} />
                  Correo electrónico
                </span>

                <input
                  className={campo}
                  type="email"
                  maxLength={200}
                  value={datos.correo}
                  onChange={(e) => cambiar("correo", e.target.value)}
                  placeholder="contacto@ejemplo.com"
                  disabled={guardando}
                />

                {mostrarError("correo")}
              </label>

              <label className="block">
                <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <Phone size={13} />
                  Teléfono
                </span>

                <input
                  className={campo}
                  type="tel"
                  maxLength={30}
                  value={datos.telefono}
                  onChange={(e) => cambiar("telefono", e.target.value)}
                  placeholder="Número de contacto"
                  disabled={guardando}
                />

                {mostrarError("telefono")}
              </label>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Solo el nombre o razón social es obligatorio.
          </p>
        </form>

        <footer className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 p-5">
          <button
            type="button"
            disabled={guardando}
            onClick={onCerrar}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
          >
            Cancelar
          </button>

          <button
            type="submit"
            form="form-contacto"
            disabled={guardando}
            className="flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            <Save size={16} />
            {guardando
              ? "Guardando..."
              : editando
                ? "Guardar cambios"
                : `Registrar ${sustantivo}`}
          </button>
        </footer>
      </div>
    </div>
  );
}
