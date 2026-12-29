"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ListTodo, Plus } from "lucide-react";

import AvisoPrototipo from "@/componentes/comun/AvisoPrototipo";
import EncabezadoModulo from "@/componentes/comun/EncabezadoModulo";
import FiltrosTareas, {
  FILTROS_TAREAS_INICIALES,
} from "@/componentes/tareas/FiltrosTareas";
import MatrizTareas from "@/componentes/tareas/MatrizTareas";
import ModalDetalleTarea from "@/componentes/tareas/ModalDetalleTarea";
import ModalFormularioTarea from "@/componentes/tareas/ModalFormularioTarea";
import VistaFechasTareas from "@/componentes/tareas/VistaFechasTareas";
import { useSesionDashboard } from "@/contextos/ContextoSesionDashboard";
import { confirmarAccion, mostrarExito } from "@/lib/alertas";
import { crearTareasDemo, obtenerEquipoConSesion } from "@/lib/datosPruebaTT1";

function extraerSoloFecha(fechaIso) {
  if (!fechaIso) return "";
  const texto = String(fechaIso).trim();
  const coincidencia = texto.match(/^(\d{4}-\d{2}-\d{2})/);
  return coincidencia ? coincidencia[1] : "";
}

function cumpleFiltroFecha(tarea, filtros) {
  const soloFecha = extraerSoloFecha(tarea.fechaLimite);

  switch (filtros.tipoFecha) {
    case "TODAS":
      return true;

    case "SIN_FECHA":
      return !soloFecha;

    case "ANIO_MES": {
      if (!filtros.anio && !filtros.mes) return true;
      if (!soloFecha) return false;

      const anioTarea = soloFecha.slice(0, 4);
      const mesTarea = soloFecha.slice(5, 7);

      if (filtros.anio && anioTarea !== filtros.anio) return false;
      if (filtros.mes && mesTarea !== filtros.mes) return false;
      return true;
    }

    case "DIA":
      if (!filtros.dia) return true;
      return soloFecha === filtros.dia;

    case "RANGO": {
      if (!filtros.fechaDesde && !filtros.fechaHasta) return true;
      if (
        filtros.fechaDesde &&
        filtros.fechaHasta &&
        filtros.fechaHasta < filtros.fechaDesde
      ) {
        return false;
      }
      if (!soloFecha) return false;
      if (filtros.fechaDesde && soloFecha < filtros.fechaDesde) return false;
      if (filtros.fechaHasta && soloFecha > filtros.fechaHasta) return false;
      return true;
    }

    default:
      return true;
  }
}

export default function PaginaTareas() {
  const { usuario } = useSesionDashboard();
  const equipo = useMemo(() => obtenerEquipoConSesion(usuario), [usuario]);

  const [tareas, setTareas] = useState(() => crearTareasDemo(usuario));
  const [vista, setVista] = useState("MATRIZ");
  const [filtros, setFiltros] = useState(FILTROS_TAREAS_INICIALES);

  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [tareaEdicion, setTareaEdicion] = useState(null);
  const [tareaDetalleId, setTareaDetalleId] = useState(null);

  const aniosDisponibles = useMemo(() => {
    const anioActual = new Date().getFullYear();
    const conjunto = new Set([anioActual, anioActual + 1]);

    tareas.forEach((tarea) => {
      const soloFecha = extraerSoloFecha(tarea.fechaLimite);
      if (soloFecha) {
        conjunto.add(Number(soloFecha.slice(0, 4)));
      }
    });

    return [...conjunto].sort((a, b) => b - a);
  }, [tareas]);

  const tareaDetalle = useMemo(
    () => tareas.find((item) => item.id === tareaDetalleId) ?? null,
    [tareas, tareaDetalleId],
  );

  const tareasFiltradas = useMemo(() => {
    return tareas.filter((tarea) => {
      if (filtros.estado !== "TODOS" && tarea.estado !== filtros.estado) {
        return false;
      }

      if (filtros.usuario === "MIS_TAREAS") {
        const asignado = (tarea.asignados ?? []).some(
          (persona) => String(persona.id) === String(usuario.id),
        );
        if (!asignado) return false;
      } else if (filtros.usuario === "ASIGNADAS_POR_MI") {
        if (String(tarea.creador?.id) !== String(usuario.id)) return false;
      } else if (filtros.usuario.startsWith("USUARIO:")) {
        const idBuscado = filtros.usuario.replace("USUARIO:", "");
        const asignado = (tarea.asignados ?? []).some(
          (persona) => String(persona.id) === idBuscado,
        );
        if (!asignado) return false;
      }

      return cumpleFiltroFecha(tarea, filtros);
    });
  }, [tareas, filtros, usuario.id]);

  function actualizarFiltros(cambios) {
    setFiltros((actual) => ({ ...actual, ...cambios }));
  }

  async function guardarNuevaTarea(datos) {
    const nueva = {
      id: Date.now(),
      ...datos,
      estado: "PENDIENTE",
      creador: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
      },
      retroalimentacion: null,
      evidencias: [],
    };

    setTareas((actual) => [nueva, ...actual]);
    setModalCrearAbierto(false);
    await mostrarExito("Tarea creada", "Se agregó al tablero de demostración.");
  }

  async function guardarEdicionTarea(datos) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tareaEdicion.id ? { ...item, ...datos } : item,
      ),
    );
    setTareaEdicion(null);
    await mostrarExito("Tarea actualizada");
  }

  async function cambiarEstado(tarea, nuevoEstado) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tarea.id ? { ...item, estado: nuevoEstado } : item,
      ),
    );

    if (nuevoEstado === "REVISION") {
      await mostrarExito(
        "Enviada a revisión",
        "Un administrador revisará tu avance.",
      );
    } else if (nuevoEstado === "COMPLETADA") {
      await mostrarExito("Tarea aprobada y completada");
    }
  }

  async function moverTarea(tarea, destino) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tarea.id
          ? {
              ...item,
              prioridad: destino.prioridad,
              estado: destino.estado,
            }
          : item,
      ),
    );
  }

  async function retroalimentar(tarea, comentario) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tarea.id
          ? {
              ...item,
              estado: "PENDIENTE",
              retroalimentacion: comentario,
            }
          : item,
      ),
    );

    await mostrarExito(
      "Observaciones enviadas",
      "La tarea regresó a Por hacer con tu retroalimentación.",
    );
  }

  function agregarEvidencia(tareaId, evidencia) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tareaId
          ? { ...item, evidencias: [evidencia, ...(item.evidencias ?? [])] }
          : item,
      ),
    );
  }

  function eliminarEvidencia(tareaId, evidenciaId) {
    setTareas((actual) =>
      actual.map((item) =>
        item.id === tareaId
          ? {
              ...item,
              evidencias: (item.evidencias ?? []).filter(
                (ev) => ev.id !== evidenciaId,
              ),
            }
          : item,
      ),
    );
  }

  async function eliminarTarea(tarea) {
    const confirmado = await confirmarAccion({
      titulo: "¿Eliminar tarea?",
      texto: `Se quitará "${tarea.titulo}" del tablero actual.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });

    if (!confirmado) return;

    setTareas((actual) => actual.filter((item) => item.id !== tarea.id));
    setTareaDetalleId(null);
    await mostrarExito("Tarea eliminada");
  }

  return (
    <div className="mx-auto max-w-[95rem] space-y-6 pb-12">
      <AvisoPrototipo
        modulo="Gestión de Tareas"
        alRestaurar={() => {
          setTareas(crearTareasDemo(usuario));
          setFiltros(FILTROS_TAREAS_INICIALES);
          setTareaDetalleId(null);
        }}
      />

      <EncabezadoModulo
        icono={ListTodo}
        titulo="Control de Tareas (Eisenhower + Kanban)"
        descripcion="Organiza actividades por prioridad y estado. Todo el equipo puede asignar tareas; el administrador valida y aprueba cierres."
        acciones={
          <button
            type="button"
            onClick={() => setModalCrearAbierto(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm hover:bg-brand-800"
          >
            <Plus size={17} />
            Nueva tarea
          </button>
        }
      />

      <FiltrosTareas
        filtros={filtros}
        aniosDisponibles={aniosDisponibles}
        usuario={usuario}
        equipo={equipo}
        vista={vista}
        totalMostradas={tareasFiltradas.length}
        totalGeneral={tareas.length}
        alCambiarFiltros={actualizarFiltros}
        alLimpiar={() => setFiltros(FILTROS_TAREAS_INICIALES)}
        alCambiarVista={setVista}
      />

      {tareasFiltradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CheckCircle2 size={42} className="mx-auto text-emerald-500" />
          <p className="mt-3 text-base font-black text-slate-700">
            No hay tareas para los filtros seleccionados
          </p>
        </div>
      ) : vista === "MATRIZ" ? (
        <MatrizTareas
          tareas={tareasFiltradas}
          usuarioActual={usuario}
          alAbrirDetalle={(tarea) => setTareaDetalleId(tarea.id)}
          alCambiarEstado={cambiarEstado}
          alMoverTarea={moverTarea}
        />
      ) : (
        <VistaFechasTareas
          tareas={tareasFiltradas}
          usuarioActual={usuario}
          alAbrirDetalle={(tarea) => setTareaDetalleId(tarea.id)}
          alCambiarEstado={cambiarEstado}
        />
      )}

      {modalCrearAbierto && (
        <ModalFormularioTarea
          usuarioActual={usuario}
          equipo={equipo}
          alCerrar={() => setModalCrearAbierto(false)}
          alGuardar={guardarNuevaTarea}
        />
      )}

      {tareaEdicion && (
        <ModalFormularioTarea
          key={tareaEdicion.id}
          tarea={tareaEdicion}
          usuarioActual={usuario}
          equipo={equipo}
          alCerrar={() => setTareaEdicion(null)}
          alGuardar={guardarEdicionTarea}
        />
      )}

      {tareaDetalle && (
        <ModalDetalleTarea
          key={tareaDetalle.id}
          tarea={tareaDetalle}
          usuarioActual={usuario}
          alCerrar={() => setTareaDetalleId(null)}
          alAbrirEdicion={(tarea) => {
            setTareaDetalleId(null);
            setTareaEdicion(tarea);
          }}
          alCambiarEstado={cambiarEstado}
          alRetroalimentar={retroalimentar}
          alAgregarEvidencia={agregarEvidencia}
          alEliminarEvidencia={eliminarEvidencia}
          alEliminar={eliminarTarea}
        />
      )}
    </div>
  );
}
