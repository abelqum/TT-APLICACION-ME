import { apiGestion } from "@/lib/api/apiGestion";

export const servicioProveedores = {
  // Mantener este método: lo utiliza Egresos.
  listar({ buscar = "", signal } = {}) {
    const parametros = new URLSearchParams({
      buscar,
    });

    return apiGestion(`/proveedores?${parametros}`, { signal });
  },

  // Nuevo: listado completo con paginación.
  obtenerPagina({ buscar = "", page = 0, size = 10, signal } = {}) {
    const parametros = new URLSearchParams({
      buscar,
      page: String(page),
      size: String(size),
    });

    return apiGestion(`/proveedores/pagina?${parametros}`, { signal });
  },

  registrar(datos) {
    return apiGestion("/proveedores", {
      method: "POST",
      body: datos,
    });
  },

  actualizar(id, datos) {
    return apiGestion(`/proveedores/${id}`, {
      method: "PUT",
      body: datos,
    });
  },

  desactivar(id) {
    return apiGestion(`/proveedores/${id}`, {
      method: "DELETE",
    });
  },
};
