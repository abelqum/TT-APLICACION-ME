import { apiGestion } from "@/lib/api/apiGestion";

function crearParametros(filtros = {}) {
  const parametros = new URLSearchParams();

  for (const [nombre, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && String(valor).trim() !== "") {
      parametros.set(nombre, String(valor).trim());
    }
  }

  return parametros;
}

export const servicioEgresos = {
  registrar(datos) {
    return apiGestion("/egresos", {
      method: "POST",
      body: datos,
    });
  },

  listar({ filtros = {}, pagina = 0, tamano = 20, signal } = {}) {
    const parametros = crearParametros(filtros);

    parametros.set("page", String(pagina));
    parametros.set("size", String(tamano));

    return apiGestion(`/egresos?${parametros}`, { signal });
  },

  resumen({ filtros = {}, signal } = {}) {
    return apiGestion(`/egresos/resumen?${crearParametros(filtros)}`, {
      signal,
    });
  },

  reporte({ filtros = {}, signal } = {}) {
    return apiGestion(`/egresos/reporte?${crearParametros(filtros)}`, {
      signal,
    });
  },

  consultar(id) {
    return apiGestion(`/egresos/${id}`);
  },

  actualizar(id, datos) {
    return apiGestion(`/egresos/${id}`, {
      method: "PUT",
      body: datos,
    });
  },

  cancelar(id) {
    return apiGestion(`/egresos/${id}/cancelar`, { method: "POST" });
  },
};
