"use client";

import DirectorioContactos from "@/componentes/contactos/DirectorioContactos";

import { servicioClientes } from "@/servicios/servicioClientes";

// Adaptador al contrato del Incremento 2.
// Conservamos los nombres pagina y tamano
// utilizados por servicioClientes.listar().

async function obtenerPaginaClientes({
  buscar = "",
  page = 0,
  size = 100,
  signal,
}) {
  return servicioClientes.listar({
    buscar,
    pagina: page,
    tamano: size,
    signal,
  });
}

// No agregamos PUT ni DELETE porque
// todavía no hemos confirmado que
// existan en el backend actual.

const accionesClientes = {
  registrar: (datos) => servicioClientes.registrar(datos),
};

export default function PaginaClientes() {
  return (
    <DirectorioContactos
      tipo="cliente"
      descripcion="Administra los clientes registrados para utilizarlos en Ingresos."
      obtenerPagina={obtenerPaginaClientes}
      acciones={accionesClientes}
    />
  );
}
