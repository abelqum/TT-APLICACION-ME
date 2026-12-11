"use client";

import { Mail, Phone, Pencil, Trash2, Truck, UserRound } from "lucide-react";

export default function TablaContactos({
  registros = [],
  tipo = "cliente",
  cargando = false,
  onEditar,
  onEliminar,
}) {
  const esProveedor = tipo === "proveedor";

  const Icono = esProveedor ? Truck : UserRound;

  if (cargando) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-700 border-t-transparent" />

        <p className="text-sm text-slate-500">
          Cargando {esProveedor ? "proveedores" : "clientes"}...
        </p>
      </div>
    );
  }

  if (registros.length === 0) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
          <Icono size={27} />
        </div>

        <h3 className="font-bold text-slate-700">
          No se encontraron {esProveedor ? "proveedores" : "clientes"}
        </h3>

        <p className="text-sm text-slate-400">
          Prueba con otra búsqueda o modifica los filtros.
        </p>
      </div>
    );
  }

  const mostrarAcciones =
    typeof onEditar === "function" || typeof onEliminar === "function";

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="p-4">Nombre o razón social</th>

            <th className="p-4">RFC</th>

            <th className="p-4">Correo</th>

            <th className="p-4">Teléfono</th>

            {mostrarAcciones && <th className="p-4 text-center">Acciones</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {registros.map((registro) => {
            const nombre =
              registro.nombre ?? registro.razonSocial ?? "Sin nombre";

            return (
              <tr
                key={registro.id}
                className="transition-colors hover:bg-slate-50"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`shrink-0 rounded-lg p-2 ${
                        esProveedor
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      <Icono size={18} />
                    </div>

                    <span className="max-w-[260px] truncate font-bold text-slate-800">
                      {nombre}
                    </span>
                  </div>
                </td>

                <td className="p-4 font-mono text-xs font-medium uppercase text-slate-600">
                  {registro.rfc || "—"}
                </td>

                <td className="p-4">
                  {registro.correo ? (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Mail size={14} className="shrink-0 text-slate-400" />
                      <span>{registro.correo}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Sin correo</span>
                  )}
                </td>

                <td className="p-4">
                  {registro.telefono ? (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Phone size={14} className="shrink-0 text-slate-400" />
                      <span>{registro.telefono}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Sin teléfono</span>
                  )}
                </td>

                {mostrarAcciones && (
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2">
                      {typeof onEditar === "function" && (
                        <button
                          type="button"
                          onClick={() => onEditar(registro)}
                          title="Editar"
                          aria-label={`Editar ${nombre}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-brand-700"
                        >
                          <Pencil size={17} />
                        </button>
                      )}

                      {typeof onEliminar === "function" && (
                        <button
                          type="button"
                          onClick={() => onEliminar(registro)}
                          title="Desactivar"
                          aria-label={`Desactivar ${nombre}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
