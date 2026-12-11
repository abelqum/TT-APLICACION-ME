"use client";

import { useState } from "react";
import { Building2, Contact, Mail, Phone, Save, Truck, X } from "lucide-react";

import Swal from "sweetalert2";
import { servicioProveedores } from "@/servicios/servicioProveedores";

const RFC_REGEX = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;

function crearEstadoInicial(proveedor) {
  return {
    nombre: proveedor?.nombre ?? "",
    rfc: proveedor?.rfc ?? "",
    correo: proveedor?.correo ?? "",
    telefono: proveedor?.telefono ?? "",
  };
}

export default function ProveedorFormularioModal({
  proveedor = null,
  onClose,
  onSaved,
}) {
  const [formData, setFormData] = useState(() => crearEstadoInicial(proveedor));

  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const editando = Boolean(proveedor?.id);

  function actualizarCampo(campo, valor) {
    setFormData((actual) => ({
      ...actual,
      [campo]: valor,
    }));

    setErrores((actual) => ({
      ...actual,
      [campo]: "",
    }));
  }

  function validar() {
    const nuevosErrores = {};

    const nombre = formData.nombre.trim();
    const rfc = formData.rfc.trim().toUpperCase();
    const correo = formData.correo.trim();
    const telefono = formData.telefono.trim();

    if (!nombre) {
      nuevosErrores.nombre = "El nombre o razón social es obligatorio.";
    } else if (nombre.length > 200) {
      nuevosErrores.nombre = "El nombre no puede superar 200 caracteres.";
    }

    if (rfc && !RFC_REGEX.test(rfc)) {
      nuevosErrores.rfc =
        "El RFC debe tener 12 o 13 caracteres y un formato válido.";
    }

    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      nuevosErrores.correo = "Introduce un correo electrónico válido.";
    }

    if (telefono && !/^[0-9+\-\s()]{7,30}$/.test(telefono)) {
      nuevosErrores.telefono = "Introduce un teléfono válido.";
    }

    setErrores(nuevosErrores);

    return Object.keys(nuevosErrores).length === 0;
  }

  async function guardar(evento) {
    evento.preventDefault();

    if (guardando || !validar()) {
      return;
    }

    const datos = {
      nombre: formData.nombre.trim(),

      rfc: formData.rfc.trim() ? formData.rfc.trim().toUpperCase() : null,

      correo: formData.correo.trim() || null,
      telefono: formData.telefono.trim() || null,
    };

    setGuardando(true);

    try {
      if (editando) {
        await servicioProveedores.actualizar(proveedor.id, datos);
      } else {
        await servicioProveedores.registrar(datos);
      }

      await Swal.fire({
        icon: "success",
        title: editando ? "Proveedor actualizado" : "Proveedor registrado",
        timer: 1500,
        showConfirmButton: false,
      });

      onSaved?.();
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo guardar el proveedor",
        text: error.message || "Ocurrió un error inesperado.",
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setGuardando(false);
    }
  }

  const campo =
    "w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800 outline-none transition-all focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  const etiqueta =
    "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600";

  function mostrarError(nombre) {
    return errores[nombre] ? (
      <p className="mt-1.5 text-xs font-semibold text-red-600">
        {errores[nombre]}
      </p>
    ) : null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !guardando) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl">
        {/* ENCABEZADO */}

        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-3 text-xl font-bold text-slate-800">
            <span className="rounded-lg bg-brand-50 p-2 text-brand-700">
              <Truck size={20} />
            </span>

            {editando ? "Editar Proveedor" : "Nuevo Proveedor"}
          </h2>

          <button
            type="button"
            disabled={guardando}
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* FORMULARIO */}

        <form
          id="provider-form"
          onSubmit={guardar}
          className="space-y-6 overflow-y-auto p-6"
        >
          {/* DATOS GENERALES */}

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Building2 size={16} className="text-slate-400" />
              Datos generales
            </h3>

            <div className="grid grid-cols-1 gap-5">
              <div>
                <label htmlFor="proveedor-nombre" className={etiqueta}>
                  Nombre o razón social *
                </label>

                <input
                  id="proveedor-nombre"
                  className={campo}
                  value={formData.nombre}
                  onChange={(e) => actualizarCampo("nombre", e.target.value)}
                  placeholder="Ej. Distribuidora de Herramientas"
                  maxLength={200}
                  required
                  disabled={guardando}
                />

                {mostrarError("nombre")}
              </div>

              <div>
                <label htmlFor="proveedor-rfc" className={etiqueta}>
                  RFC (opcional)
                </label>

                <input
                  id="proveedor-rfc"
                  className={`${campo} font-mono uppercase`}
                  value={formData.rfc}
                  onChange={(e) =>
                    actualizarCampo("rfc", e.target.value.toUpperCase())
                  }
                  placeholder="Ej. ABC010101XX1"
                  maxLength={13}
                  disabled={guardando}
                />

                <p className="mt-1 text-[11px] text-slate-400">
                  Solo cuando se conozca. Se utiliza como referencia fiscal.
                </p>

                {mostrarError("rfc")}
              </div>
            </div>
          </section>

          {/* CONTACTO */}

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Contact size={16} className="text-slate-400" />
              Contacto
            </h3>

            <div className="grid grid-cols-1 gap-5">
              <div>
                <label
                  htmlFor="proveedor-telefono"
                  className={`flex items-center gap-2 ${etiqueta}`}
                >
                  <Phone size={14} />
                  Teléfono (opcional)
                </label>

                <input
                  id="proveedor-telefono"
                  type="tel"
                  className={campo}
                  value={formData.telefono}
                  onChange={(e) => actualizarCampo("telefono", e.target.value)}
                  placeholder="Ej. 55 1234 5678"
                  maxLength={30}
                  disabled={guardando}
                />

                {mostrarError("telefono")}
              </div>

              <div>
                <label
                  htmlFor="proveedor-correo"
                  className={`flex items-center gap-2 ${etiqueta}`}
                >
                  <Mail size={14} />
                  Correo electrónico (opcional)
                </label>

                <input
                  id="proveedor-correo"
                  type="email"
                  className={campo}
                  value={formData.correo}
                  onChange={(e) => actualizarCampo("correo", e.target.value)}
                  placeholder="contacto@proveedor.com"
                  maxLength={200}
                  disabled={guardando}
                />

                {mostrarError("correo")}
              </div>
            </div>
          </section>

          <p className="text-xs text-slate-400">
            Los campos marcados con * son obligatorios.
          </p>
        </form>

        {/* ACCIONES */}

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <button
            type="button"
            disabled={guardando}
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="submit"
            form="provider-form"
            disabled={guardando}
            className="flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-brand-800 disabled:opacity-50"
          >
            <Save size={16} />

            {guardando
              ? "Guardando..."
              : editando
                ? "Guardar cambios"
                : "Registrar proveedor"}
          </button>
        </div>
      </div>
    </div>
  );
}
