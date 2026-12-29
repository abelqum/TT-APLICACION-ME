"use client";

const TONOS = {
  azul: {
    contenedor: "border-blue-100 bg-white",
    icono: "bg-blue-50 text-blue-700",
    etiqueta: "text-slate-500",
    valor: "text-slate-900",
  },
  verde: {
    contenedor: "border-emerald-200 bg-emerald-50/70",
    icono: "bg-white text-emerald-700",
    etiqueta: "text-emerald-700",
    valor: "text-emerald-950",
  },
  ambar: {
    contenedor: "border-amber-200 bg-amber-50/70",
    icono: "bg-white text-amber-700",
    etiqueta: "text-amber-700",
    valor: "text-amber-950",
  },
  rojo: {
    contenedor: "border-red-200 bg-red-50/70",
    icono: "bg-white text-red-700",
    etiqueta: "text-red-700",
    valor: "text-red-950",
  },
  morado: {
    contenedor: "border-violet-200 bg-violet-50/70",
    icono: "bg-white text-violet-700",
    etiqueta: "text-violet-700",
    valor: "text-violet-950",
  },
};

export default function TarjetaIndicador({
  titulo,
  valor,
  detalle = "",
  icono: Icono,
  tono = "azul",
}) {
  const estilos = TONOS[tono] ?? TONOS.azul;

  return (
    <article
      className={`rounded-2xl border p-5 shadow-sm ${estilos.contenedor}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${estilos.etiqueta}`}
          >
            {titulo}
          </p>

          <p className={`mt-2 truncate text-2xl font-black ${estilos.valor}`}>
            {valor}
          </p>

          {detalle && (
            <p className="mt-1 text-xs font-medium text-slate-500">{detalle}</p>
          )}
        </div>

        {Icono && (
          <div
            className={`shrink-0 rounded-xl p-2.5 shadow-sm ${estilos.icono}`}
          >
            <Icono size={20} />
          </div>
        )}
      </div>
    </article>
  );
}
