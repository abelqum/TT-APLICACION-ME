"use client";

import { Search, FilterX } from "lucide-react";

const CLASE_SELECT =
  "w-full rounded-xl border border-slate-200 bg-slate-50 " +
  "px-3 py-2.5 text-sm font-medium text-slate-700 outline-none " +
  "focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

export const FILTROS_CONTACTOS_INICIALES = {
  rfc: "TODOS",
  contacto: "TODOS",
  orden: "AZ",
};

export default function BarraFiltrosContactos({
  busqueda,
  onBusqueda,
  filtros,
  onFiltros,
  placeholder = "Buscar por nombre o RFC...",
}) {
  function cambiarFiltro(campo, valor) {
    onFiltros({
      ...filtros,
      [campo]: valor,
    });
  }

  function limpiar() {
    onBusqueda("");
    onFiltros({ ...FILTROS_CONTACTOS_INICIALES });
  }

  const hayFiltros =
    busqueda.trim() !== "" ||
    filtros.rfc !== "TODOS" ||
    filtros.contacto !== "TODOS" ||
    filtros.orden !== "AZ";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        {/* BUSQUEDA A LA IZQUIERDA */}

        <div className="relative w-full xl:max-w-md xl:flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={busqueda}
            onChange={(evento) => onBusqueda(evento.target.value)}
            placeholder={placeholder}
            aria-label="Buscar contactos"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
          />
        </div>

        {/* FILTROS A LA DERECHA */}

        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4 xl:ml-auto xl:w-auto">
          <label>
            <span className="sr-only">Filtrar por RFC</span>

            <select
              className={CLASE_SELECT}
              value={filtros.rfc}
              onChange={(evento) => cambiarFiltro("rfc", evento.target.value)}
            >
              <option value="TODOS">RFC: Todos</option>
              <option value="CON">Con RFC</option>
              <option value="SIN">Sin RFC</option>
            </select>
          </label>

          <label>
            <span className="sr-only">Filtrar por contacto</span>

            <select
              className={CLASE_SELECT}
              value={filtros.contacto}
              onChange={(evento) =>
                cambiarFiltro("contacto", evento.target.value)
              }
            >
              <option value="TODOS">Contacto: Todos</option>
              <option value="CORREO">Con correo</option>
              <option value="TELEFONO">Con teléfono</option>
              <option value="SIN">Sin contacto</option>
            </select>
          </label>

          <label>
            <span className="sr-only">Ordenar registros</span>

            <select
              className={CLASE_SELECT}
              value={filtros.orden}
              onChange={(evento) => cambiarFiltro("orden", evento.target.value)}
            >
              <option value="AZ">Nombre: A-Z</option>
              <option value="ZA">Nombre: Z-A</option>
            </select>
          </label>

          <button
            type="button"
            onClick={limpiar}
            disabled={!hayFiltros}
            title="Limpiar búsqueda y filtros"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FilterX size={16} />
            Limpiar
          </button>
        </div>
      </div>
    </section>
  );
}
