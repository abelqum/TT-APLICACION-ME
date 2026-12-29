"use client";

import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock3,
  Eye,
  MessageSquareWarning,
  Paperclip,
  Play,
  Send,
  User,
  Users,
} from "lucide-react";

import { obtenerPrioridad } from "./reglasTareas";

const ESTILOS_ESTADO = {
  PENDIENTE: {
    nombre: "Por hacer",
    icono: Circle,
    clase: "bg-slate-100 text-slate-700",
  },
  EN_PROGRESO: {
    nombre: "En progreso",
    icono: Clock3,
    clase: "bg-blue-100 text-blue-700",
  },
  REVISION: {
    nombre: "En revisión",
    icono: Eye,
    clase: "bg-violet-100 text-violet-700",
  },
  COMPLETADA: {
    nombre: "Completada",
    icono: CheckCircle2,
    clase: "bg-emerald-100 text-emerald-700",
  },
};

function formatearFechaCorta(fecha) {
  if (!fecha) return "Sin fecha límite";

  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "Sin fecha límite";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(valor);
}

export default function TarjetaTarea({
  tarea,
  permisos,
  variante = "normal",
  alAbrir,
  alCambiarEstado,
}) {
  const estado = ESTILOS_ESTADO[tarea.estado] ?? ESTILOS_ESTADO.PENDIENTE;
  const prioridad = obtenerPrioridad(tarea.prioridad);
  const IconoEstado = estado.icono;
  const compacta = variante === "matriz";

  const asignados = (tarea.asignados ?? [])
    .map((persona) => persona.nombre)
    .join(", ");

  const puedeIniciar =
    tarea.estado === "PENDIENTE" &&
    permisos.estadosPermitidos.includes("EN_PROGRESO");

  const puedeEnviarRevision =
    tarea.estado === "EN_PROGRESO" &&
    permisos.estadosPermitidos.includes("REVISION");

  const puedeRevisar = tarea.estado === "REVISION" && permisos.aprobar;

  function ejecutar(evento, nuevoEstado) {
    evento.stopPropagation();
    alCambiarEstado?.(nuevoEstado);
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={alAbrir}
      onKeyDown={(evento) => {
        if (
          evento.target === evento.currentTarget &&
          (evento.key === "Enter" || evento.key === " ")
        ) {
          evento.preventDefault();
          alAbrir?.();
        }
      }}
      className={`group cursor-pointer rounded-2xl border border-slate-200 bg-white transition hover:border-brand-300 hover:shadow-md ${
        compacta ? "p-3" : "p-5"
      } ${tarea.estado === "COMPLETADA" ? "opacity-80" : ""}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span
            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${prioridad.punto}`}
            title={prioridad.nombre}
          />

          <h3
            className={`line-clamp-2 font-black leading-snug text-slate-800 ${
              compacta ? "text-xs" : "text-sm sm:text-base"
            } ${
              tarea.estado === "COMPLETADA" ? "text-slate-500 line-through" : ""
            }`}
          >
            {tarea.titulo}
          </h3>
        </div>

        {!compacta && (
          <span
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black ${estado.clase}`}
          >
            <IconoEstado size={12} />
            {estado.nombre}
          </span>
        )}
      </div>

      {!compacta && tarea.descripcion && (
        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
          {tarea.descripcion}
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {tarea.modulo && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            Módulo: {tarea.modulo}
          </span>
        )}

        {!compacta && (
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${prioridad.etiqueta}`}
          >
            {prioridad.nombre}
          </span>
        )}

        {(tarea.evidencias?.length ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
            <Paperclip size={11} />
            {tarea.evidencias.length}
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Calendar size={13} className="shrink-0" />
          <span>{formatearFechaCorta(tarea.fechaLimite)}</span>
        </p>

        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          {(tarea.asignados?.length ?? 0) > 1 ? (
            <Users size={13} className="shrink-0" />
          ) : (
            <User size={13} className="shrink-0" />
          )}
          <span className="truncate">{asignados || "Sin asignar"}</span>
        </p>
      </div>

      {tarea.retroalimentacion && tarea.estado !== "COMPLETADA" && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-amber-900">
          <MessageSquareWarning size={14} className="mt-0.5 shrink-0" />
          <p className="line-clamp-2 text-[11px] font-semibold">
            {tarea.retroalimentacion}
          </p>
        </div>
      )}

      {(puedeIniciar || puedeEnviarRevision || puedeRevisar) && (
        <div className="mt-3 border-t border-slate-100 pt-2.5">
          {puedeIniciar && (
            <button
              type="button"
              onClick={(evento) => ejecutar(evento, "EN_PROGRESO")}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-blue-700 hover:bg-blue-100"
            >
              <Play size={12} />
              Iniciar
            </button>
          )}

          {puedeEnviarRevision && (
            <button
              type="button"
              onClick={(evento) => ejecutar(evento, "REVISION")}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-violet-700 hover:bg-violet-100"
            >
              <Send size={12} />
              Enviar a revisión
            </button>
          )}

          {puedeRevisar && (
            <button
              type="button"
              onClick={(evento) => {
                evento.stopPropagation();
                alAbrir?.();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 hover:bg-emerald-100"
            >
              <CheckCircle2 size={12} />
              Revisar avance
            </button>
          )}
        </div>
      )}
    </article>
  );
}
