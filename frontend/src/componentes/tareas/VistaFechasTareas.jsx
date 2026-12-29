"use client";

import { useMemo, useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp } from "lucide-react";

import TarjetaTarea from "./TarjetaTarea";
import { calcularPermisosTarea } from "./reglasTareas";

const LIMITE_TAREAS = 6;
const LIMITE_FECHAS = 4;

function claveFecha(fechaIso) {
  if (!fechaIso) return "sin_fecha";
  const valor = new Date(fechaIso);
  if (Number.isNaN(valor.getTime())) return "sin_fecha";

  return [
    valor.getFullYear(),
    String(valor.getMonth() + 1).padStart(2, "0"),
    String(valor.getDate()).padStart(2, "0"),
  ].join("-");
}

function describirFecha(clave) {
  if (clave === "sin_fecha") {
    return {
      titulo: "Sin fecha límite",
      subtitulo: "Actividades o avisos sin fecha definida",
    };
  }

  const [anio, mes, dia] = clave.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const manana = new Date(hoy);
  manana.setDate(manana.getDate() + 1);

  const texto = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(fecha);

  if (fecha.getTime() === hoy.getTime()) {
    return { titulo: "Hoy", subtitulo: texto };
  }

  if (fecha.getTime() === manana.getTime()) {
    return { titulo: "Mañana", subtitulo: texto };
  }

  return { titulo: texto, subtitulo: "" };
}

export default function VistaFechasTareas({
  tareas,
  usuarioActual,
  alAbrirDetalle,
  alCambiarEstado,
}) {
  const [limiteFechas, setLimiteFechas] = useState(LIMITE_FECHAS);
  const [limitesPorFecha, setLimitesPorFecha] = useState({});

  const grupos = useMemo(() => {
    const mapa = new Map();

    tareas.forEach((tarea) => {
      const clave = claveFecha(tarea.fechaLimite);
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(tarea);
    });

    return [...mapa.entries()].sort(([a], [b]) => {
      if (a === "sin_fecha") return 1;
      if (b === "sin_fecha") return -1;
      return a.localeCompare(b);
    });
  }, [tareas]);

  const visibles = grupos.slice(0, limiteFechas);
  const fechasRestantes = Math.max(grupos.length - limiteFechas, 0);

  return (
    <div className="space-y-6">
      {visibles.map(([clave, lista]) => {
        const encabezado = describirFecha(clave);
        const limite = limitesPorFecha[clave] ?? LIMITE_TAREAS;
        const mostradas = lista.slice(0, limite);
        const restantes = Math.max(lista.length - limite, 0);

        return (
          <section
            key={clave}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                <CalendarClock size={20} />
              </div>

              <div>
                <h2 className="text-base font-black capitalize text-slate-800 sm:text-lg">
                  {encabezado.titulo}
                </h2>

                {encabezado.subtitulo && (
                  <p className="text-xs font-semibold capitalize text-slate-400">
                    {encabezado.subtitulo}
                  </p>
                )}
              </div>

              <span className="ml-auto rounded-full bg-slate-200 px-3 py-1 text-xs font-black text-slate-600">
                {lista.length} {lista.length === 1 ? "tarea" : "tareas"}
              </span>
            </header>

            <div className="p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {mostradas.map((tarea) => (
                  <TarjetaTarea
                    key={tarea.id}
                    tarea={tarea}
                    permisos={calcularPermisosTarea(tarea, usuarioActual)}
                    alAbrir={() => alAbrirDetalle(tarea)}
                    alCambiarEstado={(nuevoEstado) =>
                      alCambiarEstado(tarea, nuevoEstado)
                    }
                  />
                ))}
              </div>

              {(restantes > 0 || limite > LIMITE_TAREAS) && (
                <div className="mt-5 flex justify-center gap-3 border-t border-slate-100 pt-4">
                  {restantes > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setLimitesPorFecha((actual) => ({
                          ...actual,
                          [clave]: limite + LIMITE_TAREAS,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2 text-xs font-black uppercase tracking-wider text-blue-700"
                    >
                      <ChevronDown size={15} />
                      Ver más ({restantes})
                    </button>
                  )}

                  {limite > LIMITE_TAREAS && (
                    <button
                      type="button"
                      onClick={() =>
                        setLimitesPorFecha((actual) => ({
                          ...actual,
                          [clave]: LIMITE_TAREAS,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-600"
                    >
                      <ChevronUp size={15} />
                      Mostrar menos
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}

      {(fechasRestantes > 0 || limiteFechas > LIMITE_FECHAS) && (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          {fechasRestantes > 0 && (
            <button
              type="button"
              onClick={() =>
                setLimiteFechas((actual) => actual + LIMITE_FECHAS)
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white"
            >
              <ChevronDown size={15} />
              Ver más fechas ({fechasRestantes})
            </button>
          )}

          {limiteFechas > LIMITE_FECHAS && (
            <button
              type="button"
              onClick={() => setLimiteFechas(LIMITE_FECHAS)}
              className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-500"
            >
              <ChevronUp size={15} />
              Mostrar menos
            </button>
          )}
        </div>
      )}
    </div>
  );
}
