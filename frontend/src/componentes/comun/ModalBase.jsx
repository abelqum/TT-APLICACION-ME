"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const ANCHOS = {
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  xxl: "max-w-6xl",
};

export default function ModalBase({
  titulo,
  subtitulo = "",
  icono: Icono,
  ancho = "lg",
  alCerrar,
  pie = null,
  bloqueado = false,
  children,
}) {
  useEffect(() => {
    function manejarEscape(evento) {
      if (evento.key === "Escape" && !bloqueado) {
        alCerrar?.();
      }
    }

    window.addEventListener("keydown", manejarEscape);
    return () => window.removeEventListener("keydown", manejarEscape);
  }, [alCerrar, bloqueado]);

  const claseAncho = ANCHOS[ancho] ?? ANCHOS.lg;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !bloqueado) {
          alCerrar?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`flex max-h-[94dvh] w-full ${claseAncho} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            {Icono && (
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                <Icono size={20} />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="truncate text-lg font-black text-slate-900 sm:text-xl">
                {titulo}
              </h2>

              {subtitulo && (
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {subtitulo}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={bloqueado}
            onClick={alCerrar}
            aria-label="Cerrar ventana"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {children}
        </div>

        {pie && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
            {pie}
          </footer>
        )}
      </div>
    </div>
  );
}
