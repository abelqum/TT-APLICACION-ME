"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Eye,
  GripVertical,
  ListChecks,
  PlayCircle,
} from "lucide-react";

import TarjetaTarea from "./TarjetaTarea";
import {
  calcularPermisosTarea,
  ESTADOS_TAREA,
  PRIORIDADES_TAREA,
} from "./reglasTareas";

const ICONOS_ESTADO = {
  PENDIENTE: ListChecks,
  EN_PROGRESO: PlayCircle,
  REVISION: Eye,
  COMPLETADA: CheckCircle2,
};

const ICONOS_PRIORIDAD = {
  URGENTE_IMPORTANTE: AlertCircle,
  IMPORTANTE_NO_URGENTE: CalendarClock,
  URGENTE_NO_IMPORTANTE: Clock3,
  NO_URGENTE_NO_IMPORTANTE: CheckCircle2,
};

const LIMITE_INICIAL = 3;

export default function MatrizTareas({
  tareas,
  usuarioActual,
  alAbrirDetalle,
  alCambiarEstado,
  alMoverTarea,
}) {
  const [limitesPorCelda, setLimitesPorCelda] = useState({});
  const [tareaArrastrada, setTareaArrastrada] = useState(null);
  const [celdaActiva, setCeldaActiva] = useState(null);

  const tareasPorCelda = useMemo(() => {
    const mapa = Object.fromEntries(
      PRIORIDADES_TAREA.flatMap((prioridad) =>
        ESTADOS_TAREA.map((estado) => [`${prioridad.id}-${estado.id}`, []]),
      ),
    );

    tareas.forEach((tarea) => {
      const clave = `${tarea.prioridad}-${tarea.estado}`;
      mapa[clave]?.push(tarea);
    });

    return mapa;
  }, [tareas]);

  function cambioPermitido(tarea, nuevaPrioridad, nuevoEstado) {
    const permisos = calcularPermisosTarea(tarea, usuarioActual);
    const prioridadOk =
      tarea.prioridad === nuevaPrioridad || permisos.cambiarPrioridad;
    const estadoOk =
      tarea.estado === nuevoEstado ||
      permisos.estadosPermitidos.includes(nuevoEstado);

    return prioridadOk && estadoOk;
  }

  function puedeArrastrar(tarea) {
    const permisos = calcularPermisosTarea(tarea, usuarioActual);
    return permisos.cambiarPrioridad || permisos.estadosPermitidos.length > 0;
  }

  function iniciarArrastre(evento, tarea) {
    if (!puedeArrastrar(tarea)) {
      evento.preventDefault();
      return;
    }

    setTareaArrastrada(tarea);
    evento.dataTransfer.effectAllowed = "move";
    evento.dataTransfer.setData("text/plain", String(tarea.id));
  }

  function permitirSoltar(evento, prioridadId, estadoId) {
    if (
      !tareaArrastrada ||
      !cambioPermitido(tareaArrastrada, prioridadId, estadoId)
    ) {
      evento.dataTransfer.dropEffect = "none";
      return;
    }

    evento.preventDefault();
    evento.dataTransfer.dropEffect = "move";

    const clave = `${prioridadId}-${estadoId}`;
    if (celdaActiva !== clave) setCeldaActiva(clave);
  }

  function soltar(evento, prioridadId, estadoId) {
    evento.preventDefault();
    const tarea = tareaArrastrada;
    setTareaArrastrada(null);
    setCeldaActiva(null);

    if (!tarea) return;

    const sinCambios =
      tarea.prioridad === prioridadId && tarea.estado === estadoId;

    if (sinCambios || !cambioPermitido(tarea, prioridadId, estadoId)) return;

    alMoverTarea?.(tarea, { prioridad: prioridadId, estado: estadoId });
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-blue-50 px-5 py-3">
        <p className="flex items-center gap-2 text-xs font-bold text-blue-900 sm:text-sm">
          <GripVertical size={17} />
          Arrastra una tarjeta entre filas (prioridad Eisenhower) o columnas
          (flujo Kanban) según tus permisos.
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[1360px]">
          {/* ENCABEZADO DE COLUMNAS KANBAN */}
          <div className="grid grid-cols-[250px_repeat(4,minmax(270px,1fr))] border-b border-slate-200 bg-slate-50">
            <div className="border-r border-slate-200 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                Prioridad \ Estado
              </p>
            </div>

            {ESTADOS_TAREA.map((estado) => {
              const Icono = ICONOS_ESTADO[estado.id];
              const cantidad = tareas.filter(
                (item) => item.estado === estado.id,
              ).length;

              return (
                <div
                  key={estado.id}
                  className="flex items-center justify-center gap-2 border-r border-slate-200 p-4 last:border-r-0"
                >
                  <Icono size={18} className="text-slate-500" />
                  <h3 className="text-sm font-black text-slate-800">
                    {estado.nombre}
                  </h3>
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-black text-slate-600">
                    {cantidad}
                  </span>
                </div>
              );
            })}
          </div>

          {/* FILAS DE PRIORIDAD EISENHOWER */}
          {PRIORIDADES_TAREA.map((prioridad) => {
            const IconoPrioridad = ICONOS_PRIORIDAD[prioridad.id];

            return (
              <div
                key={prioridad.id}
                className="grid grid-cols-[250px_repeat(4,minmax(270px,1fr))] border-b border-slate-200 last:border-b-0"
              >
                <div
                  className={`border-r border-slate-200 p-5 ${prioridad.encabezado}`}
                >
                  <div className="flex gap-3">
                    <IconoPrioridad size={28} className="shrink-0" />
                    <div>
                      <h3 className="text-sm font-black leading-tight">
                        {prioridad.nombre}
                      </h3>
                      <p className="mt-1.5 text-xs font-black text-slate-700">
                        {prioridad.accion}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {prioridad.descripcion}
                      </p>
                    </div>
                  </div>
                </div>

                {ESTADOS_TAREA.map((estado) => {
                  const clave = `${prioridad.id}-${estado.id}`;
                  const tareasCelda = tareasPorCelda[clave] ?? [];
                  const limite = limitesPorCelda[clave] ?? LIMITE_INICIAL;
                  const mostradas = tareasCelda.slice(0, limite);
                  const restantes = Math.max(tareasCelda.length - limite, 0);
                  const activa = celdaActiva === clave;

                  return (
                    <div
                      key={clave}
                      onDragOver={(evento) =>
                        permitirSoltar(evento, prioridad.id, estado.id)
                      }
                      onDragLeave={(evento) => {
                        if (
                          !evento.currentTarget.contains(evento.relatedTarget)
                        ) {
                          setCeldaActiva(null);
                        }
                      }}
                      onDrop={(evento) =>
                        soltar(evento, prioridad.id, estado.id)
                      }
                      className={`min-h-[240px] space-y-3 border-r border-slate-200 p-3.5 transition last:border-r-0 ${
                        prioridad.celda
                      } ${
                        activa
                          ? `border-2 border-dashed ${prioridad.bordeActivo}`
                          : ""
                      }`}
                    >
                      {mostradas.map((tarea) => {
                        const permisos = calcularPermisosTarea(
                          tarea,
                          usuarioActual,
                        );
                        const arrastrable = puedeArrastrar(tarea);

                        return (
                          <div
                            key={tarea.id}
                            draggable={arrastrable}
                            onDragStart={(evento) =>
                              iniciarArrastre(evento, tarea)
                            }
                            onDragEnd={() => {
                              setTareaArrastrada(null);
                              setCeldaActiva(null);
                            }}
                            className={`group relative ${
                              tareaArrastrada?.id === tarea.id
                                ? "opacity-40"
                                : ""
                            }`}
                          >
                            {arrastrable && (
                              <div className="pointer-events-none absolute right-2 top-2 z-10 rounded bg-slate-100 p-1 text-slate-400 opacity-0 transition group-hover:opacity-100">
                                <GripVertical size={14} />
                              </div>
                            )}

                            <TarjetaTarea
                              tarea={tarea}
                              permisos={permisos}
                              variante="matriz"
                              alAbrir={() => alAbrirDetalle(tarea)}
                              alCambiarEstado={(nuevoEstado) =>
                                alCambiarEstado(tarea, nuevoEstado)
                              }
                            />
                          </div>
                        );
                      })}

                      {tareasCelda.length === 0 && (
                        <div
                          className={`flex min-h-40 items-center justify-center rounded-xl border border-dashed p-3 text-center ${
                            activa
                              ? "border-blue-400 bg-white/80"
                              : "border-slate-200 bg-white/40"
                          }`}
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {activa ? "Suelta la tarea aquí" : "Sin tareas"}
                          </p>
                        </div>
                      )}

                      {(restantes > 0 || limite > LIMITE_INICIAL) && (
                        <div className="flex flex-col gap-1.5 pt-1">
                          {restantes > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setLimitesPorCelda((actual) => ({
                                  ...actual,
                                  [clave]: limite + LIMITE_INICIAL,
                                }))
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-black uppercase text-blue-700 hover:bg-blue-50"
                            >
                              <ChevronDown size={14} />
                              Ver más ({restantes})
                            </button>
                          )}

                          {limite > LIMITE_INICIAL && (
                            <button
                              type="button"
                              onClick={() =>
                                setLimitesPorCelda((actual) => ({
                                  ...actual,
                                  [clave]: LIMITE_INICIAL,
                                }))
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-black uppercase text-slate-600 hover:bg-slate-100"
                            >
                              <ChevronUp size={14} />
                              Mostrar solo {LIMITE_INICIAL}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* RESUMEN INFERIOR */}
      <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-slate-50 p-4 md:grid-cols-5">
        <div className="rounded-xl bg-white p-3.5 shadow-xs">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
            Total de tareas
          </p>
          <p className="mt-1 text-xl font-black text-slate-900">
            {tareas.length}
          </p>
        </div>

        {PRIORIDADES_TAREA.map((prioridad) => (
          <div
            key={prioridad.id}
            className="rounded-xl bg-white p-3.5 shadow-xs"
          >
            <p className="line-clamp-1 text-[11px] font-black uppercase tracking-wider text-slate-400">
              {prioridad.nombre}
            </p>
            <p className="mt-1 text-xl font-black text-slate-900">
              {tareas.filter((item) => item.prioridad === prioridad.id).length}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
