"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Plane,
  Plus,
  Search,
  WalletCards,
} from "lucide-react";

import AvisoPrototipo from "@/componentes/comun/AvisoPrototipo";
import EncabezadoModulo from "@/componentes/comun/EncabezadoModulo";
import TarjetaIndicador from "@/componentes/comun/TarjetaIndicador";
import ModalDetalleViaje from "@/componentes/viaticos/ModalDetalleViaje";
import ModalFormularioViaje from "@/componentes/viaticos/ModalFormularioViaje";
import TarjetaViaje from "@/componentes/viaticos/TarjetaViaje";
import {
  calcularResumenViaje,
  exportarLiquidacionViajePdf,
} from "@/componentes/viaticos/reglasViaticos";
import { useSesionDashboard } from "@/contextos/ContextoSesionDashboard";
import { confirmarAccion, mostrarError, mostrarExito } from "@/lib/alertas";
import {
  crearViajesDemo,
  formatearMoneda,
  obtenerEquipoConSesion,
} from "@/lib/datosPruebaTT1";

export default function PaginaViaticos() {
  const { usuario } = useSesionDashboard();
  const esAdmin = usuario.rol === "ADMIN";
  const equipo = useMemo(() => obtenerEquipoConSesion(usuario), [usuario]);

  const [viajes, setViajes] = useState(() => crearViajesDemo(usuario));
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstatus, setFiltroEstatus] = useState("TODOS");

  const [modalCrear, setModalCrear] = useState(false);
  const [viajeEdicion, setViajeEdicion] = useState(null);
  const [viajeDetalleId, setViajeDetalleId] = useState(null);

  const viajesVisibles = useMemo(() => {
    const porRol = esAdmin
      ? viajes
      : viajes.filter((viaje) =>
          (viaje.usuarios ?? []).some(
            (persona) => String(persona.id) === String(usuario.id),
          ),
        );

    const texto = busqueda.trim().toLowerCase();

    return porRol.filter((viaje) => {
      if (filtroEstatus !== "TODOS" && viaje.estatus !== filtroEstatus) {
        return false;
      }

      if (texto) {
        return (
          viaje.nombre.toLowerCase().includes(texto) ||
          viaje.destino.toLowerCase().includes(texto)
        );
      }

      return true;
    });
  }, [viajes, esAdmin, usuario.id, busqueda, filtroEstatus]);

  const indicadores = useMemo(() => {
    let activos = 0;
    let fondoTotal = 0;
    let aprobadoTotal = 0;
    let pendientesRevision = 0;

    viajesVisibles.forEach((viaje) => {
      const resumen = calcularResumenViaje(viaje);
      if (viaje.estatus === "ACTIVO") activos += 1;
      fondoTotal += resumen.presupuestoTotal;
      aprobadoTotal += resumen.gastadoAprobado;
      pendientesRevision += resumen.gastosPendientes;
    });

    return { activos, fondoTotal, aprobadoTotal, pendientesRevision };
  }, [viajesVisibles]);

  const viajeDetalle = useMemo(
    () => viajes.find((item) => item.id === viajeDetalleId) ?? null,
    [viajes, viajeDetalleId],
  );

  async function crearViaje(datos) {
    const nuevo = {
      id: Date.now(),
      ...datos,
      estatus: "ACTIVO",
      gastos: [],
    };
    setViajes((actual) => [nuevo, ...actual]);
    setModalCrear(false);
    await mostrarExito("Viaje creado", "El presupuesto quedó asignado.");
  }

  async function actualizarViaje(datos) {
    setViajes((actual) =>
      actual.map((item) =>
        item.id === viajeEdicion.id ? { ...item, ...datos } : item,
      ),
    );
    setViajeEdicion(null);
    await mostrarExito("Viaje actualizado");
  }

  async function eliminarViaje(viaje) {
    const confirmado = await confirmarAccion({
      titulo: "¿Eliminar viaje?",
      texto: `Se eliminará "${viaje.nombre}" y sus gastos de demostración.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });

    if (!confirmado) return;

    setViajes((actual) => actual.filter((item) => item.id !== viaje.id));
    setViajeEdicion(null);
    setViajeDetalleId(null);
    await mostrarExito("Viaje eliminado");
  }

  async function registrarGastos(viajeId, nuevosGastos) {
    setViajes((actual) =>
      actual.map((viaje) =>
        viaje.id === viajeId
          ? { ...viaje, gastos: [...nuevosGastos, ...(viaje.gastos ?? [])] }
          : viaje,
      ),
    );
    await mostrarExito(
      "Comprobantes enviados",
      "Quedaron en estado pendiente para validación del administrador.",
    );
  }

  async function revisarGasto(viajeId, gastoId, estatus, motivoRechazo) {
    setViajes((actual) =>
      actual.map((viaje) =>
        viaje.id === viajeId
          ? {
              ...viaje,
              gastos: (viaje.gastos ?? []).map((gasto) =>
                gasto.id === gastoId
                  ? { ...gasto, estatus, motivoRechazo }
                  : gasto,
              ),
            }
          : viaje,
      ),
    );
  }

  async function eliminarGasto(viajeId, gastoId) {
    const confirmado = await confirmarAccion({
      titulo: "¿Eliminar comprobante?",
      texto: "Este gasto aún no está aprobado y se quitará del viaje.",
      textoConfirmar: "Eliminar",
      peligro: true,
    });

    if (!confirmado) return;

    setViajes((actual) =>
      actual.map((viaje) =>
        viaje.id === viajeId
          ? {
              ...viaje,
              gastos: (viaje.gastos ?? []).filter((g) => g.id !== gastoId),
            }
          : viaje,
      ),
    );
  }

  async function finalizarViaje(viajeId) {
    setViajes((actual) =>
      actual.map((viaje) =>
        viaje.id === viajeId ? { ...viaje, estatus: "FINALIZADO" } : viaje,
      ),
    );
    await mostrarExito(
      "Viaje finalizado",
      "Las cuentas quedaron cerradas y listas para exportar liquidación.",
    );
  }

  async function exportarPdf(viaje) {
    try {
      await exportarLiquidacionViajePdf(viaje);
    } catch (error) {
      await mostrarError("No se pudo generar el PDF", error.message);
    }
  }

  return (
    <div className="mx-auto max-w-[95rem] space-y-6 pb-12">
      <AvisoPrototipo
        modulo="Gestión de Viáticos"
        alRestaurar={() => {
          setViajes(crearViajesDemo(usuario));
          setViajeDetalleId(null);
        }}
      />

      <EncabezadoModulo
        icono={Plane}
        titulo="Viajes y Viáticos"
        descripcion="Control separado de presupuestos por viaje, comprobantes de gastos y validación previa a su integración contable."
        acciones={
          esAdmin && (
            <button
              type="button"
              onClick={() => setModalCrear(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm hover:bg-brand-800"
            >
              <Plus size={17} />
              Nuevo viaje
            </button>
          )
        }
      />

      {/* INDICADORES */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaIndicador
          titulo="Viajes activos"
          valor={indicadores.activos}
          detalle="En comprobación actual"
          icono={Plane}
          tono="azul"
        />
        <TarjetaIndicador
          titulo="Presupuesto asignado"
          valor={formatearMoneda(indicadores.fondoTotal)}
          detalle="Suma de bolsas visibles"
          icono={WalletCards}
          tono="morado"
        />
        <TarjetaIndicador
          titulo="Gastado aprobado"
          valor={formatearMoneda(indicadores.aprobadoTotal)}
          detalle="Validado por administración"
          icono={CheckCircle2}
          tono="verde"
        />
        <TarjetaIndicador
          titulo="Tickets por revisar"
          valor={indicadores.pendientesRevision}
          detalle="Pendientes de aprobación"
          icono={Clock3}
          tono={indicadores.pendientesRevision > 0 ? "ambar" : "azul"}
        />
      </section>

      {/* FILTROS */}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar viaje por nombre o destino..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-700"
          />
        </div>

        <select
          value={filtroEstatus}
          onChange={(e) => setFiltroEstatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-brand-700 sm:w-52"
        >
          <option value="TODOS">Todos los estatus</option>
          <option value="ACTIVO">Activos</option>
          <option value="FINALIZADO">Finalizados</option>
        </select>
      </section>

      {/* TARJETAS DE VIAJES */}
      {viajesVisibles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Plane size={42} className="mx-auto text-slate-300" />
          <p className="mt-3 text-base font-black text-slate-700">
            No hay viajes para mostrar
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {esAdmin
              ? "Crea un viaje nuevo o ajusta los filtros."
              : "Aún no tienes viajes asignados."}
          </p>
        </div>
      ) : (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {viajesVisibles.map((viaje) => (
            <TarjetaViaje
              key={viaje.id}
              viaje={viaje}
              usuarioActual={usuario}
              alAbrir={(v) => setViajeDetalleId(v.id)}
              alEditar={(v) => setViajeEdicion(v)}
              alExportarPdf={exportarPdf}
            />
          ))}
        </section>
      )}

      {modalCrear && (
        <ModalFormularioViaje
          equipo={equipo}
          alCerrar={() => setModalCrear(false)}
          alGuardar={crearViaje}
        />
      )}

      {viajeEdicion && (
        <ModalFormularioViaje
          key={viajeEdicion.id}
          viaje={viajeEdicion}
          equipo={equipo}
          alCerrar={() => setViajeEdicion(null)}
          alGuardar={actualizarViaje}
          alEliminar={eliminarViaje}
        />
      )}

      {viajeDetalle && (
        <ModalDetalleViaje
          key={viajeDetalle.id}
          viaje={viajeDetalle}
          usuarioActual={usuario}
          alCerrar={() => setViajeDetalleId(null)}
          alRegistrarGastos={registrarGastos}
          alRevisarGasto={revisarGasto}
          alEliminarGasto={eliminarGasto}
          alFinalizarViaje={finalizarViaje}
          alExportarPdf={exportarPdf}
        />
      )}
    </div>
  );
}
