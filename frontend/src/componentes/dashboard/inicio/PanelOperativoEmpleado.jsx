"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Calendar,
  CheckCircle2,
  ListTodo,
  MapPin,
  Plane,
  ScanLine,
} from "lucide-react";

import AvisoPrototipo from "@/componentes/comun/AvisoPrototipo";
import TarjetaIndicador from "@/componentes/comun/TarjetaIndicador";
import {
  calcularMetricasReorden,
  crearInventarioDemo,
  crearTareasDemo,
  crearViajesDemo,
} from "@/lib/datosPruebaTT1";

function formatearFecha(fechaIso) {
  if (!fechaIso) return "Sin fecha límite";
  const valor = new Date(fechaIso);
  if (Number.isNaN(valor.getTime())) return "Sin fecha límite";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(valor);
}

export default function PanelOperativoEmpleado({ usuario }) {
  const primerNombre = usuario?.nombre?.trim()?.split(" ")[0] || "Usuario";

  const resumen = useMemo(() => {
    const tareas = crearTareasDemo(usuario).filter(
      (tarea) =>
        tarea.estado !== "COMPLETADA" &&
        (tarea.asignados ?? []).some(
          (p) => String(p.id) === String(usuario?.id),
        ),
    );

    const viajes = crearViajesDemo(usuario).filter(
      (viaje) =>
        viaje.estatus === "ACTIVO" &&
        (viaje.usuarios ?? []).some(
          (p) => String(p.id) === String(usuario?.id),
        ),
    );

    const alertasStock = crearInventarioDemo().filter(
      (item) => calcularMetricasReorden(item).requiereReabastecer,
    ).length;

    return { tareas, viajes, alertasStock };
  }, [usuario]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <AvisoPrototipo
        modulo="Inicio Operativo (Empleado)"
        mensaje="Esta vista muestra únicamente tus tareas, viáticos asignados y alertas de almacén sin exponer montos financieros de la empresa."
      />

      <section className="rounded-3xl bg-brand-700 p-7 text-white shadow-md">
        <p className="text-xs font-black uppercase tracking-widest text-blue-200">
          {usuario.empresa?.nombre || "Microempresa"} · Perfil operativo
        </p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">
          ¡Hola, {primerNombre}!
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-blue-100">
          Desde aquí puedes revisar tus tareas asignadas, subir comprobantes de
          tus viajes activos y consultar existencias mediante códigos QR.
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/inventario"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-black uppercase text-brand-700 hover:bg-blue-50"
          >
            <ScanLine size={15} />
            Ir a Inventario / QR
          </Link>

          <Link
            href="/dashboard/tareas"
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-white/25"
          >
            <ListTodo size={15} />
            Abrir tablero de tareas
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <TarjetaIndicador
          titulo="Mis tareas activas"
          valor={resumen.tareas.length}
          detalle="Pendientes, en progreso o revisión"
          icono={ListTodo}
          tono="azul"
        />

        <TarjetaIndicador
          titulo="Mis viajes activos"
          valor={resumen.viajes.length}
          detalle="Disponibles para subir tickets"
          icono={Plane}
          tono="morado"
        />

        <TarjetaIndicador
          titulo="Artículos en alerta ROP"
          valor={resumen.alertasStock}
          detalle="Stock bajo en almacén"
          icono={AlertTriangle}
          tono={resumen.alertasStock > 0 ? "ambar" : "verde"}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* PROXIMAS TAREAS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <ListTodo size={18} className="text-brand-700" />
              Mis próximas tareas
            </h2>

            <Link
              href="/dashboard/tareas"
              className="inline-flex items-center gap-1 text-xs font-black uppercase text-brand-700 hover:underline"
            >
              Ver todas
              <ArrowRight size={14} />
            </Link>
          </div>

          {resumen.tareas.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center">
              <CheckCircle2 size={34} className="mx-auto text-emerald-500" />
              <p className="mt-2 text-sm font-bold text-slate-600">
                No tienes tareas pendientes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {resumen.tareas.slice(0, 4).map((tarea) => (
                <article
                  key={tarea.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {tarea.modulo}
                    </span>
                    <span className="text-[10px] font-black uppercase text-brand-700">
                      {tarea.estado.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-black text-slate-900">
                    {tarea.titulo}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar size={13} />
                    {formatearFecha(tarea.fechaLimite)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* MIS VIAJES ACTIVOS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <Plane size={18} className="text-brand-700" />
              Mis viajes activos
            </h2>

            <Link
              href="/dashboard/viaticos"
              className="inline-flex items-center gap-1 text-xs font-black uppercase text-brand-700 hover:underline"
            >
              Ir a viáticos
              <ArrowRight size={14} />
            </Link>
          </div>

          {resumen.viajes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center">
              <Boxes size={34} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-500">
                No tienes viajes activos asignados.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {resumen.viajes.map((viaje) => (
                <article
                  key={viaje.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                >
                  <h3 className="text-sm font-black text-slate-900">
                    {viaje.nombre}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <MapPin size={13} />
                    {viaje.destino}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    {viaje.fechaInicio} al {viaje.fechaFin}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
