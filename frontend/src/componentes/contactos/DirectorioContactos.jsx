"use client";

import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Truck,
  UsersRound,
} from "lucide-react";

import BarraFiltrosContactos, {
  FILTROS_CONTACTOS_INICIALES,
} from "./BarraFiltrosContactos";

import TablaContactos from "./TablaContactos";
import FormularioContactoModal from "./FormularioContactoModal";

const ELEMENTOS_POR_PAGINA = 10;
const TAMANO_CONSULTA = 30;
const MAXIMO_PAGINAS_CONSULTA = 100;

export default function DirectorioContactos({
  tipo,
  descripcion,
  obtenerPagina,
  acciones,
}) {
  const esProveedor = tipo === "proveedor";
  const Icono = esProveedor ? Truck : UsersRound;

  const titulo = esProveedor ? "Proveedores" : "Clientes";
  const singular = esProveedor ? "proveedor" : "cliente";

  const [registros, setRegistros] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");

  const [filtros, setFiltros] = useState({
    ...FILTROS_CONTACTOS_INICIALES,
  });

  const [paginaActual, setPaginaActual] = useState(0);
  const [revision, setRevision] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [seleccionado, setSeleccionado] = useState(null);

  // ==========================================
  // BUSQUEDA CON DEBOUNCE
  // ==========================================

  useEffect(() => {
    const temporizador = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim());
    }, 300);

    return () => clearTimeout(temporizador);
  }, [busqueda]);

  // ==========================================
  // OBTENER LOS REGISTROS
  // ==========================================

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const primera = await obtenerPagina({
          buscar: busquedaAplicada,
          page: 0,
          size: TAMANO_CONSULTA,
          signal: controlador.signal,
        });

        if (!Array.isArray(primera?.content)) {
          throw new Error("El servidor no devolvió una página válida.");
        }

        const totalPaginas = Number(primera.totalPages ?? 1);

        if (!Number.isInteger(totalPaginas) || totalPaginas < 0) {
          throw new Error("La paginación recibida no es válida.");
        }

        if (totalPaginas > MAXIMO_PAGINAS_CONSULTA) {
          throw new Error(
            "Hay demasiados registros para esta vista. " +
              "Escribe una búsqueda más específica.",
          );
        }

        const todos = [...primera.content];

        // Cargar las demás páginas para aplicar
        // filtros y orden globales, no únicamente
        // sobre los primeros 10 registros.

        for (let numero = 1; numero < totalPaginas; numero++) {
          if (controlador.signal.aborted) return;

          const resultado = await obtenerPagina({
            buscar: busquedaAplicada,
            page: numero,
            size: TAMANO_CONSULTA,
            signal: controlador.signal,
          });

          if (!Array.isArray(resultado?.content)) {
            throw new Error("No se pudieron consultar todos los registros.");
          }

          todos.push(...resultado.content);
        }

        if (!controlador.signal.aborted) {
          setRegistros(todos);
          setPaginaActual(0);
          setError("");
        }
      } catch (excepcion) {
        if (controlador.signal.aborted) return;

        setRegistros([]);
        setError(excepcion.message || "No se pudieron cargar los registros.");
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => controlador.abort();
  }, [obtenerPagina, busquedaAplicada, revision]);

  // ==========================================
  // FILTRAR Y ORDENAR
  // ==========================================

  const registrosFiltrados = useMemo(() => {
    const resultado = registros.filter((registro) => {
      const tieneRFC = Boolean(String(registro.rfc ?? "").trim());

      const tieneCorreo = Boolean(String(registro.correo ?? "").trim());

      const tieneTelefono = Boolean(String(registro.telefono ?? "").trim());

      // FILTRO RFC

      if (filtros.rfc === "CON" && !tieneRFC) {
        return false;
      }

      if (filtros.rfc === "SIN" && tieneRFC) {
        return false;
      }

      // FILTRO CONTACTO

      if (filtros.contacto === "CORREO" && !tieneCorreo) {
        return false;
      }

      if (filtros.contacto === "TELEFONO" && !tieneTelefono) {
        return false;
      }

      if (filtros.contacto === "SIN" && (tieneCorreo || tieneTelefono)) {
        return false;
      }

      return true;
    });

    const comparador = new Intl.Collator("es-MX", {
      sensitivity: "base",
      numeric: true,
    });

    resultado.sort((a, b) => {
      const nombreA = String(a.nombre ?? a.razonSocial ?? "");

      const nombreB = String(b.nombre ?? b.razonSocial ?? "");

      const comparacion = comparador.compare(nombreA, nombreB);

      return filtros.orden === "ZA" ? -comparacion : comparacion;
    });

    return resultado;
  }, [registros, filtros]);

  // ==========================================
  // PAGINACION LOCAL DE REGISTROS FILTRADOS
  // ==========================================

  const totalRegistros = registrosFiltrados.length;

  const totalPaginas = Math.ceil(totalRegistros / ELEMENTOS_POR_PAGINA);

  const registrosPagina = useMemo(() => {
    const inicio = paginaActual * ELEMENTOS_POR_PAGINA;

    return registrosFiltrados.slice(inicio, inicio + ELEMENTOS_POR_PAGINA);
  }, [registrosFiltrados, paginaActual]);

  function cambiarBusqueda(valor) {
    setBusqueda(valor);
    setPaginaActual(0);
  }

  function cambiarFiltros(nuevosFiltros) {
    setFiltros(nuevosFiltros);
    setPaginaActual(0);
  }

  // ==========================================
  // FORMULARIO
  // ==========================================

  function nuevo() {
    setSeleccionado(null);
    setModalAbierto(true);
  }

  function editar(registro) {
    setSeleccionado(registro);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setSeleccionado(null);
    setModalAbierto(false);
  }

  function guardado() {
    cerrarModal();
    setRevision((valor) => valor + 1);
  }

  // ==========================================
  // DESACTIVAR
  // ==========================================

  async function desactivar(registro) {
    if (typeof acciones.desactivar !== "function") {
      return;
    }

    const nombre = registro.nombre ?? registro.razonSocial ?? singular;

    const confirmacion = await Swal.fire({
      icon: "warning",
      title: `¿Desactivar ${singular}?`,
      text:
        `Se desactivará a ${nombre}. ` +
        "El historial relacionado se conservará.",
      showCancelButton: true,
      confirmButtonText: "Sí, desactivar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await acciones.desactivar(registro.id);

      await Swal.fire({
        icon: "success",
        title: "Registro desactivado",
        timer: 1300,
        showConfirmButton: false,
      });

      setRevision((valor) => valor + 1);
    } catch (excepcion) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo desactivar",
        text: excepcion.message,
      });
    }
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <>
      <div className="mx-auto max-w-[90rem] space-y-6">
        {/* ENCABEZADO */}

        <header className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800">
              <Icono size={26} className="text-brand-700" />
              {titulo}
            </h1>

            <p className="mt-1 text-sm font-medium text-slate-500">
              {descripcion}
            </p>
          </div>

          <button
            type="button"
            onClick={nuevo}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-md transition hover:bg-brand-800 sm:w-auto"
          >
            <Plus size={17} />
            Nuevo {singular}
          </button>
        </header>

        {/* BARRA COMPARTIDA */}

        <BarraFiltrosContactos
          busqueda={busqueda}
          onBusqueda={cambiarBusqueda}
          filtros={filtros}
          onFiltros={cambiarFiltros}
          placeholder="Buscar por nombre o RFC..."
        />

        {/* TABLA COMPARTIDA */}

        <section className="flex min-h-[50vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {error && (
            <p
              role="alert"
              className="border-b border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex-1">
            <TablaContactos
              tipo={tipo}
              registros={registrosPagina}
              cargando={cargando}
              onEditar={
                typeof acciones.actualizar === "function" ? editar : undefined
              }
              onEliminar={
                typeof acciones.desactivar === "function"
                  ? desactivar
                  : undefined
              }
            />
          </div>

          {/* PAGINACION */}

          {!cargando && (
            <footer className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-slate-500">
                {totalRegistros}{" "}
                {totalRegistros === 1 ? "registro" : "registros"}
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={paginaActual <= 0}
                  onClick={() => setPaginaActual((actual) => actual - 1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Anterior
                </button>

                <span className="text-xs font-bold text-slate-600">
                  Página {totalPaginas ? paginaActual + 1 : 0} de {totalPaginas}
                </span>

                <button
                  type="button"
                  disabled={paginaActual + 1 >= totalPaginas}
                  onClick={() => setPaginaActual((actual) => actual + 1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >
                  Siguiente
                  <ChevronRight size={16} />
                </button>
              </div>
            </footer>
          )}
        </section>
      </div>

      {/* MODAL COMPARTIDO */}

      {modalAbierto && (
        <FormularioContactoModal
          key={`${tipo}-${seleccionado?.id ?? "nuevo"}`}
          tipo={tipo}
          registro={seleccionado}
          acciones={acciones}
          onCerrar={cerrarModal}
          onGuardado={guardado}
        />
      )}
    </>
  );
}
