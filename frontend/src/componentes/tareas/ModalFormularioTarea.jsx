"use client";

import { useState } from "react";
import { CalendarDays, Save, UserRoundPlus } from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import { MODULOS_TAREAS } from "@/lib/datosPruebaTT1";
import { PRIORIDADES_TAREA } from "./reglasTareas";

function aInputFechaHora(fechaIso) {
  if (!fechaIso) return "";
  return String(fechaIso).slice(0, 16);
}

export default function ModalFormularioTarea({
  tarea = null,
  usuarioActual,
  equipo,
  alCerrar,
  alGuardar,
}) {
  const editando = Boolean(tarea?.id);

  const [titulo, setTitulo] = useState(tarea?.titulo ?? "");
  const [descripcion, setDescripcion] = useState(tarea?.descripcion ?? "");
  const [modulo, setModulo] = useState(tarea?.modulo ?? "Inventario");
  const [fechaLimite, setFechaLimite] = useState(
    aInputFechaHora(tarea?.fechaLimite),
  );
  const [prioridad, setPrioridad] = useState(
    tarea?.prioridad ?? "IMPORTANTE_NO_URGENTE",
  );
  const [asignadosIds, setAsignadosIds] = useState(() =>
    tarea?.asignados?.length
      ? tarea.asignados.map((persona) => String(persona.id))
      : usuarioActual?.id
        ? [String(usuarioActual.id)]
        : [],
  );

  function alternarPersona(id) {
    const clave = String(id);
    setAsignadosIds((actual) =>
      actual.includes(clave)
        ? actual.filter((item) => item !== clave)
        : [...actual, clave],
    );
  }

  async function enviar(evento) {
    evento.preventDefault();

    if (!titulo.trim()) {
      await mostrarAdvertencia(
        "Título requerido",
        "Escribe el título de la tarea.",
      );
      return;
    }

    if (asignadosIds.length === 0) {
      await mostrarAdvertencia(
        "Responsable requerido",
        "Selecciona al menos a una persona del equipo.",
      );
      return;
    }

    const asignados = equipo.filter((persona) =>
      asignadosIds.includes(String(persona.id)),
    );

    alGuardar({
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      modulo,
      fechaLimite: fechaLimite ? `${fechaLimite}:00` : "",
      prioridad,
      asignados,
    });
  }

  const campo =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-brand-700";

  return (
    <ModalBase
      titulo={editando ? "Editar tarea" : "Nueva tarea o aviso interno"}
      subtitulo="Asigna prioridad Eisenhower, módulo relacionado y responsables del equipo."
      icono={UserRoundPlus}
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
            form="formulario-tarea-tt1"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
          >
            <Save size={15} />
            {editando ? "Guardar cambios" : "Crear tarea"}
          </button>
        </>
      }
    >
      <form id="formulario-tarea-tt1" onSubmit={enviar} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-600">
            Título *
          </span>
          <input
            className={campo}
            maxLength={150}
            value={titulo}
            onChange={(evento) => setTitulo(evento.target.value)}
            placeholder="Ej. Verificar existencias antes de surtir pedido"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-600">
            Descripción / instrucciones
          </span>
          <textarea
            rows={3}
            maxLength={1000}
            className={`${campo} resize-none`}
            value={descripcion}
            onChange={(evento) => setDescripcion(evento.target.value)}
            placeholder="Detalle operativo, referencia de cliente o folio..."
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-600">
              Prioridad Eisenhower
            </span>
            <select
              className={campo}
              value={prioridad}
              onChange={(evento) => setPrioridad(evento.target.value)}
            >
              {PRIORIDADES_TAREA.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-600">
              Módulo relacionado
            </span>
            <select
              className={campo}
              value={modulo}
              onChange={(evento) => setModulo(evento.target.value)}
            >
              {MODULOS_TAREAS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-black uppercase tracking-wider text-slate-600">
              <CalendarDays size={13} />
              Fecha límite
            </span>
            <input
              type="datetime-local"
              className={campo}
              value={fechaLimite}
              onChange={(evento) => setFechaLimite(evento.target.value)}
            />
          </label>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600">
              Asignar a ({asignadosIds.length} seleccionados)
            </span>
          </div>

          <div className="grid max-h-52 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-2">
            {equipo.map((persona) => {
              const marcada = asignadosIds.includes(String(persona.id));
              const esSesion = String(persona.id) === String(usuarioActual?.id);

              return (
                <label
                  key={persona.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                    marcada
                      ? "border-brand-300 bg-brand-50"
                      : "border-transparent bg-white hover:bg-slate-100"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={marcada}
                    onChange={() => alternarPersona(persona.id)}
                    className="h-4 w-4 accent-brand-700"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {persona.nombre}{" "}
                      {esSesion && (
                        <span className="text-[10px] font-black uppercase text-brand-700">
                          (Tú)
                        </span>
                      )}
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
      </form>
    </ModalBase>
  );
}
