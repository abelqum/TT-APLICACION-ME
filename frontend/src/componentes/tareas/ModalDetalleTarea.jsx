"use client";

import { useState } from "react";
import {
  AlignLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  FileImage,
  MessageSquareWarning,
  Play,
  Send,
  Trash2,
  Upload,
  Users,
} from "lucide-react";

import ModalBase from "@/componentes/comun/ModalBase";
import { mostrarAdvertencia } from "@/lib/alertas";
import {
  calcularPermisosTarea,
  obtenerNombreEstado,
  obtenerPrioridad,
} from "./reglasTareas";

function formatearFechaLarga(fecha) {
  if (!fecha) return "Sin fecha límite";
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "Sin fecha límite";

  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(valor);
}

export default function ModalDetalleTarea({
  tarea,
  usuarioActual,
  alCerrar,
  alAbrirEdicion,
  alCambiarEstado,
  alRetroalimentar,
  alAgregarEvidencia,
  alEliminarEvidencia,
  alEliminar,
}) {
  const [mostrandoRetro, setMostrandoRetro] = useState(false);
  const [comentario, setComentario] = useState("");

  const permisos = calcularPermisosTarea(tarea, usuarioActual);
  const prioridad = obtenerPrioridad(tarea.prioridad);

  async function enviarRetro() {
    if (!comentario.trim()) {
      await mostrarAdvertencia(
        "Retroalimentación requerida",
        "Indica qué debe corregirse antes de devolver la tarea.",
      );
      return;
    }

    alRetroalimentar(tarea, comentario.trim());
    setComentario("");
    setMostrandoRetro(false);
  }

  function manejarEvidencias(evento) {
    const archivos = Array.from(evento.target.files ?? []);
    if (!archivos.length) return;

    archivos.forEach((archivo) => {
      alAgregarEvidencia(tarea.id, {
        id: Date.now() + Math.random(),
        nombreOriginal: archivo.name,
        tamanoTexto: `${Math.max(1, Math.round(archivo.size / 1024))} KB`,
        autor: usuarioActual?.nombre || "Usuario",
        creadoEn: "Justo ahora",
      });
    });

    evento.target.value = "";
  }

  return (
    <ModalBase
      titulo={tarea.titulo}
      subtitulo={`Creada por ${tarea.creador?.nombre || "Usuario"} · Módulo ${tarea.modulo || "General"}`}
      ancho="xl"
      alCerrar={alCerrar}
      pie={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {permisos.editar && (
              <button
                type="button"
                onClick={() => alAbrirEdicion(tarea)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-slate-700 hover:bg-slate-100"
              >
                <Edit3 size={14} />
                Editar
              </button>
            )}

            {permisos.eliminar && (
              <button
                type="button"
                onClick={() => alEliminar(tarea)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-black uppercase text-red-700 hover:bg-red-100"
              >
                <Trash2 size={14} />
                Eliminar
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {tarea.estado === "PENDIENTE" &&
              permisos.estadosPermitidos.includes("EN_PROGRESO") && (
                <button
                  type="button"
                  onClick={() => alCambiarEstado(tarea, "EN_PROGRESO")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-brand-800"
                >
                  <Play size={14} />
                  Iniciar tarea
                </button>
              )}

            {tarea.estado === "EN_PROGRESO" &&
              permisos.estadosPermitidos.includes("REVISION") && (
                <button
                  type="button"
                  onClick={() => alCambiarEstado(tarea, "REVISION")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-violet-800"
                >
                  <Send size={14} />
                  Enviar a revisión
                </button>
              )}

            {permisos.retroalimentar && (
              <button
                type="button"
                onClick={() => setMostrandoRetro(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-4 py-2.5 text-xs font-black uppercase text-amber-900 hover:bg-amber-200"
              >
                <MessageSquareWarning size={14} />
                Devolver con observaciones
              </button>
            )}

            {permisos.aprobar && (
              <button
                type="button"
                onClick={() => alCambiarEstado(tarea, "COMPLETADA")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-emerald-700"
              >
                <CheckCircle2 size={14} />
                Aprobar y completar
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-black uppercase text-blue-800">
            {obtenerNombreEstado(tarea.estado)}
          </span>

          <span
            className={`rounded-lg border px-3 py-1 text-xs font-black uppercase ${prioridad.etiqueta}`}
          >
            {prioridad.nombre} · {prioridad.accion}
          </span>
        </div>

        {tarea.estado === "REVISION" && usuarioActual?.rol !== "ADMIN" && (
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-3.5 text-xs font-semibold text-violet-900">
            Esta tarea se encuentra en revisión. Solo un administrador puede
            aprobar su cierre o solicitar correcciones.
          </div>
        )}

        {tarea.retroalimentacion && tarea.estado !== "COMPLETADA" && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-800">
              <MessageSquareWarning size={16} />
              Retroalimentación del administrador
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-amber-950">
              {tarea.retroalimentacion}
            </p>
          </section>
        )}

        <section>
          <h3 className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600">
            <AlignLeft size={15} />
            Descripción
          </h3>
          <p className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
            {tarea.descripcion || "Sin instrucciones adicionales."}
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-500">
              <Calendar size={15} className="text-orange-600" />
              Fecha límite
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {formatearFechaLarga(tarea.fechaLimite)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-500">
              <Users size={15} className="text-brand-700" />
              Responsables asignados
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {(tarea.asignados ?? []).map((p) => p.nombre).join(", ") ||
                "Sin asignar"}
            </p>
          </div>
        </section>

        {/* EVIDENCIAS SIMULADAS */}
        <section className="rounded-2xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700">
              <FileImage size={16} className="text-brand-700" />
              Evidencias de avance ({tarea.evidencias?.length ?? 0})
            </h3>

            {permisos.subirEvidencias && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-black text-white hover:bg-brand-800">
                <Upload size={14} />
                Adjuntar evidencia
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={manejarEvidencias}
                />
              </label>
            )}
          </div>

          {!tarea.evidencias?.length ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs font-semibold text-slate-400">
              Sin evidencias adjuntas todavía.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {tarea.evidencias.map((evidencia) => (
                <div
                  key={evidencia.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-800">
                      {evidencia.nombreOriginal}
                    </p>
                    <p className="text-slate-500">
                      {evidencia.tamanoTexto} · {evidencia.autor} ·{" "}
                      {evidencia.creadoEn}
                    </p>
                  </div>

                  {permisos.subirEvidencias && (
                    <button
                      type="button"
                      onClick={() =>
                        alEliminarEvidencia(tarea.id, evidencia.id)
                      }
                      aria-label="Quitar evidencia"
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CAJA DE RETROALIMENTACION (SOLO ADMIN) */}
        {mostrandoRetro && (
          <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <label className="block">
              <span className="text-xs font-black uppercase tracking-wider text-amber-900">
                Observaciones para corrección (la tarea regresará a Por hacer)
              </span>
              <textarea
                rows={3}
                value={comentario}
                onChange={(evento) => setComentario(evento.target.value)}
                placeholder="Describe qué falta o qué debe ajustarse..."
                className="mt-2 w-full resize-none rounded-xl border border-amber-300 bg-white p-3 text-sm outline-none focus:border-amber-600"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMostrandoRetro(false)}
                className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-black text-amber-900"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={enviarRetro}
                className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-black text-white hover:bg-amber-700"
              >
                Enviar observaciones
              </button>
            </div>
          </section>
        )}
      </div>
    </ModalBase>
  );
}
