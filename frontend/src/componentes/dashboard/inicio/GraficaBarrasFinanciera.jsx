"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatearMoneda } from "@/lib/datosPruebaTT1";

const SERIES_CONFIG = [
  {
    clave: "ingresos",
    nombre: "Ingresos",
    colorHex: "#10b981",
    claseInterruptor: "bg-emerald-600",
  },
  {
    clave: "egresos",
    nombre: "Egresos",
    colorHex: "#ef4444",
    claseInterruptor: "bg-red-600",
  },
  {
    clave: "utilidad",
    nombre: "Utilidad",
    colorHex: "#2563eb",
    claseInterruptor: "bg-blue-700",
  },
];

function formatearEjeY(valor) {
  const num = Number(valor || 0);
  if (Math.abs(num) >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `$${Math.round(num / 1_000)}k`;
  return `$${num}`;
}

function TooltipMoneda({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl">
      <p className="mb-1.5 text-sm font-black text-slate-900">{label}</p>
      {payload.map((entrada) => (
        <p
          key={entrada.dataKey}
          className="mt-1 text-xs font-bold"
          style={{ color: entrada.color }}
        >
          {entrada.name}: {formatearMoneda(entrada.value)}
        </p>
      ))}
    </div>
  );
}

export default function GraficaBarrasFinanciera({
  titulo,
  descripcion,
  datos = [],
  claveEjeX,
  controles = null,
}) {
  const [seriesActivas, setSeriesActivas] = useState({
    ingresos: true,
    egresos: true,
    utilidad: true,
  });

  const visibles = SERIES_CONFIG.filter((serie) => seriesActivas[serie.clave]);

  function alternarSerie(clave) {
    setSeriesActivas((actual) => ({ ...actual, [clave]: !actual[clave] }));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h2 className="text-base font-black text-slate-900 sm:text-lg">
            {titulo}
          </h2>
          {descripcion && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {descripcion}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {controles}

          {SERIES_CONFIG.map((serie) => {
            const activa = seriesActivas[serie.clave];

            return (
              <button
                key={serie.clave}
                type="button"
                onClick={() => alternarSerie(serie.clave)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <span
                  className={`relative h-5 w-9 rounded-full transition ${
                    activa ? serie.claseInterruptor : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition ${
                      activa ? "left-4" : "left-0.5"
                    }`}
                  />
                </span>
                {serie.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {visibles.length === 0 || datos.length === 0 ? (
        <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-bold text-slate-400">
          Activa al menos una serie para visualizar la gráfica.
        </div>
      ) : (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={datos}
              margin={{ top: 10, right: 12, left: 0, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey={claveEjeX}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#475569", fontWeight: 700 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={formatearEjeY}
                tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
              />
              <Tooltip content={<TooltipMoneda />} />
              <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />

              {visibles.map((serie) => (
                <Bar
                  key={serie.clave}
                  dataKey={serie.clave}
                  name={serie.nombre}
                  fill={serie.colorHex}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
