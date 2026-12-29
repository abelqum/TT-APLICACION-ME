"use client";

import { Calendar, Filter, LayoutGrid, List, RotateCcw } from "lucide-react";

import { ESTADOS_TAREA } from "./reglasTareas";

export const FILTROS_TAREAS_INICIALES = {
  usuario: "TODAS",
  estado: "TODOS",
  tipoFecha: "TODAS", // TODAS | ANIO_MES | DIA | RANGO | SIN_FECHA
  anio: "",
  mes: "",
  dia: "",
  fechaDesde: "",
  fechaHasta: "",
};

const MESES = [
  { valor: "01", nombre: "Enero" },
  { valor: "02", nombre: "Febrero" },
  { valor: "03", nombre: "Marzo" },
  { valor: "04", nombre: "Abril" },
  { valor: "05", nombre: "Mayo" },
  { valor: "06", nombre: "Junio" },
  { valor: "07", nombre: "Julio" },
  { valor: "08", nombre: "Agosto" },
  { valor: "09", nombre: "Septiembre" },
  { valor: "10", nombre: "Octubre" },
  { valor: "11", nombre: "Noviembre" },
  { valor: "12", nombre: "Diciembre" },
];

export default function FiltrosTareas({
  filtros,
  aniosDisponibles,
  usuario,
  equipo,
  vista,
  totalMostradas,
  totalGeneral,
  alCambiarFiltros,
  alLimpiar,
  alCambiarVista,
}) {
  const hayFiltrosActivos =
    filtros.usuario !== "TODAS" ||
    filtros.estado !== "TODOS" ||
    filtros.tipoFecha !== "TODAS";

  const rangoInvalido =
    filtros.tipoFecha === "RANGO" &&
    Boolean(filtros.fechaDesde) &&
    Boolean(filtros.fechaHasta) &&
    filtros.fechaHasta < filtros.fechaDesde;

  function cambiarTipoFecha(nuevoTipo) {
    alCambiarFiltros({
      tipoFecha: nuevoTipo,
      anio: "",
      mes: "",
      dia: "",
      fechaDesde: "",
      fechaHasta: "",
    });
  }

  const campo =
    "rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none transition focus:border-brand-700 focus:bg-white sm:text-sm";

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* FILA 1: PERSONA, ESTADO Y CAMBIO DE VISTA */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-auto">
          <Filter
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <select
            value={filtros.usuario}
            onChange={(evento) =>
              alCambiarFiltros({ usuario: evento.target.value })
            }
            className={`${campo} w-full pl-9 sm:w-60`}
          >
            <option value="TODAS">Todas las tareas</option>
            <option value="MIS_TAREAS">Lo que me toca hacer</option>
            <option value="ASIGNADAS_POR_MI">Lo que asigné</option>

            {usuario.rol === "ADMIN" && (
              <optgroup label="Por integrante">
                {equipo
                  .filter((p) => String(p.id) !== String(usuario.id))
                  .map((persona) => (
                    <option key={persona.id} value={`USUARIO:${persona.id}`}>
                      Tareas de {persona.nombre}
                    </option>
                  ))}
              </optgroup>
            )}
          </select>
        </div>

        <select
          value={filtros.estado}
          onChange={(evento) =>
            alCambiarFiltros({ estado: evento.target.value })
          }
          className={`${campo} w-full sm:w-48`}
        >
          <option value="TODOS">Todos los estados</option>
          {ESTADOS_TAREA.map((estado) => (
            <option key={estado.id} value={estado.id}>
              {estado.nombre}
            </option>
          ))}
        </select>

        <div className="flex w-full rounded-xl border border-slate-300 bg-slate-50 p-1 sm:ml-auto sm:w-auto">
          <button
            type="button"
            onClick={() => alCambiarVista("MATRIZ")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-black uppercase tracking-wider sm:flex-none ${
              vista === "MATRIZ"
                ? "bg-brand-700 text-white"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutGrid size={15} />
            Matriz
          </button>

          <button
            type="button"
            onClick={() => alCambiarVista("FECHAS")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-black uppercase tracking-wider sm:flex-none ${
              vista === "FECHAS"
                ? "bg-brand-700 text-white"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <List size={15} />
            Por fechas
          </button>
        </div>
      </div>

      {/* FILA 2: FILTROS DE FECHA (AÑO, MES, DIA EXACTO, RANGO DE DIAS) */}
      <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3">
        <div className="w-full sm:w-56">
          <label className="mb-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
            <Calendar size={12} />
            Filtrar fecha límite
          </label>

          <select
            value={filtros.tipoFecha}
            onChange={(evento) => cambiarTipoFecha(evento.target.value)}
            className={`${campo} w-full`}
          >
            <option value="TODAS">Todas las fechas</option>
            <option value="ANIO_MES">Por año y/o mes</option>
            <option value="DIA">Día específico</option>
            <option value="RANGO">De un día a otro (rango)</option>
            <option value="SIN_FECHA">Sin fecha límite</option>
          </select>
        </div>

        {filtros.tipoFecha === "ANIO_MES" && (
          <>
            <div className="w-full sm:w-36">
              <label className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Año
              </label>
              <select
                value={filtros.anio}
                onChange={(evento) =>
                  alCambiarFiltros({ anio: evento.target.value })
                }
                className={`${campo} w-full`}
              >
                <option value="">Todos</option>
                {aniosDisponibles.map((anio) => (
                  <option key={anio} value={String(anio)}>
                    {anio}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-44">
              <label className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Mes
              </label>
              <select
                value={filtros.mes}
                onChange={(evento) =>
                  alCambiarFiltros({ mes: evento.target.value })
                }
                className={`${campo} w-full`}
              >
                <option value="">Todos los meses</option>
                {MESES.map((mes) => (
                  <option key={mes.valor} value={mes.valor}>
                    {mes.nombre}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {filtros.tipoFecha === "DIA" && (
          <div className="w-full sm:w-48">
            <label className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">
              Seleccionar día
            </label>
            <input
              type="date"
              value={filtros.dia}
              onChange={(evento) =>
                alCambiarFiltros({ dia: evento.target.value })
              }
              className={`${campo} w-full`}
            />
          </div>
        )}

        {filtros.tipoFecha === "RANGO" && (
          <>
            <div className="w-full sm:w-44">
              <label className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Desde el día
              </label>
              <input
                type="date"
                value={filtros.fechaDesde}
                onChange={(evento) =>
                  alCambiarFiltros({ fechaDesde: evento.target.value })
                }
                className={`${campo} w-full`}
              />
            </div>

            <div className="w-full sm:w-44">
              <label className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Hasta el día
              </label>
              <input
                type="date"
                min={filtros.fechaDesde || undefined}
                value={filtros.fechaHasta}
                onChange={(evento) =>
                  alCambiarFiltros({ fechaHasta: evento.target.value })
                }
                className={`${campo} w-full`}
              />
            </div>
          </>
        )}

        <div className="flex items-center gap-3 sm:ml-auto">
          <span className="text-xs font-semibold text-slate-500">
            Mostrando{" "}
            <strong className="text-slate-800">{totalMostradas}</strong> de{" "}
            {totalGeneral}
          </span>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={alLimpiar}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-black uppercase text-slate-600 transition hover:bg-slate-100"
            >
              <RotateCcw size={13} />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {rangoInvalido && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
          {
            'La fecha final ("Hasta el día") no puede ser anterior a la fecha inicial ("Desde el día").'
          }
        </p>
      )}
    </section>
  );
}
