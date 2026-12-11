"use client";

import DirectorioContactos from "@/componentes/contactos/DirectorioContactos";

import { servicioProveedores } from "@/servicios/servicioProveedores";

// Adaptador a la paginación del
// Incremento 3.

async function obtenerPaginaProveedores({
  buscar = "",
  page = 0,
  size = 100,
  signal,
}) {
  return servicioProveedores.obtenerPagina({
    buscar,
    page,
    size,
    signal,
  });
}

const accionesProveedores = {
  registrar: (datos) => servicioProveedores.registrar(datos),

  actualizar: (id, datos) => servicioProveedores.actualizar(id, datos),

  desactivar: (id) => servicioProveedores.desactivar(id),
};

export default function PaginaProveedores() {
  return (
    <DirectorioContactos
      tipo="proveedor"
      descripcion="Administra los proveedores utilizados en las compras y egresos de tu empresa."
      obtenerPagina={obtenerPaginaProveedores}
      acciones={accionesProveedores}
    />
  );
}
