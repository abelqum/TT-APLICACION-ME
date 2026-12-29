"use client";

export default function EncabezadoModulo({
  icono: Icono,
  titulo,
  descripcion,
  acciones = null,
}) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-black text-slate-900">
          {Icono && <Icono size={26} className="shrink-0 text-brand-700" />}
          <span>{titulo}</span>
        </h1>

        {descripcion && (
          <p className="mt-1 text-sm font-medium text-slate-500">
            {descripcion}
          </p>
        )}
      </div>

      {acciones && (
        <div className="flex flex-wrap items-center gap-2">{acciones}</div>
      )}
    </header>
  );
}
